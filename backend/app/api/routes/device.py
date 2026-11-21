"""
Device API routes — for sensor gateways to submit occupancy events.
Authenticated with device API key.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.core.security import verify_device_api_key
from app.schemas.schemas import OccupancyEventCreate, OccupancyEventResponse, OccupancySnapshotResponse
from app.services.occupancy_service import process_occupancy_event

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


@router.post("/heartbeat", status_code=status.HTTP_200_OK)
async def device_heartbeat(
    gateway_id: str = None,
    _auth: bool = Depends(verify_device_key),
):
    """Optional device heartbeat endpoint."""
    return {"status": "ok", "gateway_id": gateway_id}
