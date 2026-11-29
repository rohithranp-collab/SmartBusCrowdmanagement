"""
Device API routes — for sensor gateways to submit occupancy events.
Authenticated with device API key.
"""

import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.models import Gateway, Bus, Sensor, utcnow
from app.core.security import verify_device_api_key
from app.schemas.schemas import OccupancyEventCreate, OccupancyEventResponse, OccupancySnapshotResponse, OccupancyReadingCreate, DeviceHeartbeatRequest
from app.services.occupancy_service import process_occupancy_event, record_absolute_occupancy

logger = logging.getLogger("smart_bus.device")

router = APIRouter(prefix="/api/v1/device", tags=["Device"])


async def verify_device_key(x_api_key: str = Header(..., alias="X-API-Key")):
    """Dependency: validate the device API key from request header."""
    if not verify_device_api_key(x_api_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid device API key",
        )
    return True


@router.post(
    "/events",
    response_model=dict,
    status_code=status.HTTP_201_CREATED,
)
async def submit_event(
    event: OccupancyEventCreate,
    db: AsyncSession = Depends(get_db),
    _auth: bool = Depends(verify_device_key),
):
    """
    Submit an occupancy event from a sensor/gateway.

    Requires X-API-Key header for device authentication.
    Events are processed idempotently — resubmitting the same event_id will not
    double-count.
    """
    try:
        recorded_event, snapshot = await process_occupancy_event(db, event)
    except PermissionError as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        logger.error(f"Event processing error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal error processing event",
        )

    return {
        "status": "accepted" if recorded_event.processing_status == "processed" else recorded_event.processing_status,
        "event": OccupancyEventResponse.model_validate(recorded_event).model_dump(),
        "snapshot": OccupancySnapshotResponse.model_validate(snapshot).model_dump(),
    }


@router.post("/occupancy", status_code=status.HTTP_200_OK)
async def submit_absolute_occupancy(
    reading: OccupancyReadingCreate,
    db: AsyncSession = Depends(get_db),
    _auth: bool = Depends(verify_device_key),
):
    """Submit an absolute onboard count (not cumulative beam detections)."""
    try:
        snapshot = await record_absolute_occupancy(db, reading)
    except PermissionError as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        logger.error("Absolute occupancy update failed: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Internal error processing occupancy")
    return OccupancySnapshotResponse.model_validate(snapshot).model_dump(mode="json")


@router.get("/config/{gateway_identifier}", status_code=status.HTTP_200_OK)
async def get_device_config(
    gateway_identifier: str,
    db: AsyncSession = Depends(get_db),
    _auth: bool = Depends(verify_device_key),
):
    """Return persisted serial settings and assigned bus for this configured bridge."""
    result = await db.execute(select(Gateway).where(Gateway.gateway_identifier == gateway_identifier))
    gateway = result.scalar_one_or_none()
    bus = await db.get(Bus, gateway.bus_id) if gateway and gateway.bus_id else None
    if not gateway or not bus or not bus.is_active:
        raise HTTPException(status_code=404, detail="Configured gateway and active bus association not found")
    sensor = await db.execute(select(Sensor.id).where(Sensor.gateway_id == gateway.id).limit(1))
    if sensor.scalar_one_or_none() is None:
        raise HTTPException(status_code=409, detail="No sensor is configured for this gateway")
    if not gateway.serial_port or not gateway.baud_rate:
        raise HTTPException(status_code=409, detail="Serial configuration is incomplete")
    return {
        "gateway_identifier": gateway.gateway_identifier,
        "bus_id": bus.id,
        "serial_port": gateway.serial_port,
        "baud_rate": gateway.baud_rate,
    }


@router.post("/heartbeat", status_code=status.HTTP_200_OK)
async def device_heartbeat(
    heartbeat: DeviceHeartbeatRequest,
    db: AsyncSession = Depends(get_db),
    _auth: bool = Depends(verify_device_key),
):
    """Record a connection state reported by the local serial bridge."""
    result = await db.execute(select(Gateway).where(Gateway.gateway_identifier == heartbeat.gateway_identifier))
    gateway = result.scalar_one_or_none()
    bus = await db.get(Bus, gateway.bus_id) if gateway and gateway.bus_id else None
    if not gateway or not bus or not bus.is_active:
        raise HTTPException(status_code=409, detail="Gateway is not assigned to an active bus")
    sensor = await db.execute(select(Sensor.id).where(Sensor.gateway_id == gateway.id).limit(1))
    if sensor.scalar_one_or_none() is None:
        raise HTTPException(status_code=409, detail="No sensor is configured for this gateway")
    gateway.status = heartbeat.status
    gateway.last_seen_at = utcnow()
    gateway.last_error = heartbeat.error_message if heartbeat.status == "error" else None
    gateway.updated_at = utcnow()
    await db.commit()
    return {"status": heartbeat.status, "gateway_identifier": gateway.gateway_identifier,
            "last_seen_at": datetime.now(timezone.utc).isoformat()}
