"""
Occupancy business logic service.

Handles event processing, occupancy calculation, crowd classification,
idempotency, and snapshot management.
"""

import logging
from datetime import datetime, timezone
from typing import Optional, Tuple

from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import Bus, Gateway, Sensor, OccupancyEvent, OccupancySnapshot, OccupancyReading, Alert, new_uuid, utcnow
from app.schemas.schemas import OccupancyEventCreate, OccupancyReadingCreate
from app.core.config import settings

logger = logging.getLogger("smart_bus.occupancy")


# ─── Crowd Classification ────────────────────────────────────

CROWD_BANDS = {
    "LOW": (0.0, 40.0),
    "MODERATE": (40.0, 70.0),
    "HIGH": (70.0, 90.0),
    "VERY_HIGH": (90.0, 100.0),
    "OVER_CAPACITY": (100.0, float("inf")),
}


def classify_crowd(occupancy: int, capacity: int) -> str:
    """
    Classify crowd level based on occupancy percentage.
    Returns one of: LOW, MODERATE, HIGH, VERY_HIGH, OVER_CAPACITY, UNKNOWN.
    """
    if capacity <= 0:
        return "UNKNOWN"
    if occupancy < 0:
        return "UNKNOWN"

    percentage = (occupancy / capacity) * 100.0

    if percentage <= 40:
        return "LOW"
    if percentage <= 70:
        return "MODERATE"
    if percentage <= 90:
        return "HIGH"
    if percentage <= 100:
        return "VERY_HIGH"
    return "OVER_CAPACITY"


async def record_absolute_occupancy(db: AsyncSession, reading: OccupancyReadingCreate):
    """Persist one absolute onboard count and refresh the per-bus snapshot.

    Identical consecutive readings refresh freshness but do not grow history.
    """
    gateway, bus = await get_connected_gateway(db, reading.gateway_identifier)

    snapshot = await _get_or_create_snapshot(db, bus)
    if snapshot.current_occupancy != reading.passenger_count or snapshot.last_event_at is None or snapshot.is_simulated:
        db.add(OccupancyReading(
            bus_id=bus.id,
            gateway_id=gateway.id,
            passenger_count=reading.passenger_count,
            source=f"gateway:{gateway.gateway_identifier}",
        ))
    now = utcnow()
    gateway.last_seen_at = now
    gateway.status = "connected"
    gateway.last_error = None
    gateway.last_count = reading.passenger_count
    gateway.last_count_at = now
    snapshot.current_occupancy = reading.passenger_count
    snapshot.capacity = bus.capacity
    snapshot.occupancy_percentage = round(reading.passenger_count / bus.capacity * 100, 1)
    snapshot.crowd_level = classify_crowd(reading.passenger_count, bus.capacity)
    snapshot.last_event_at = now
    snapshot.data_quality = calculate_freshness(now)
    snapshot.is_simulated = False
    snapshot.updated_at = now
    await db.commit()
    await db.refresh(snapshot)
    return snapshot


async def get_connected_gateway(db: AsyncSession, gateway_identifier: str):
    """Resolve a configured gateway and its bus; never trust a device-supplied bus ID."""
    result = await db.execute(
        select(Gateway).where(Gateway.gateway_identifier == gateway_identifier)
    )
    gateway = result.scalar_one_or_none()
    if not gateway:
        raise ValueError("Unknown sensor gateway")
    if not gateway.bus_id:
        raise PermissionError("Sensor gateway is not assigned to a bus")
    sensor_result = await db.execute(select(Sensor.id).where(Sensor.gateway_id == gateway.id).limit(1))
    if sensor_result.scalar_one_or_none() is None:
        raise PermissionError("No sensor is configured for this gateway")
    if gateway.status != "connected" or not gateway.last_seen_at:
        raise PermissionError("Sensor gateway is not connected")
    last_seen = gateway.last_seen_at
    if last_seen.tzinfo is None:
        last_seen = last_seen.replace(tzinfo=timezone.utc)
    if (utcnow() - last_seen).total_seconds() > settings.GATEWAY_HEARTBEAT_TIMEOUT_SECONDS:
        gateway.status = "offline"
        await db.commit()
        raise PermissionError("Sensor gateway connection has expired")
    bus = await db.get(Bus, gateway.bus_id)
    if not bus or not bus.is_active:
        raise ValueError("Associated bus not found or inactive")
    return gateway, bus

    return "UNKNOWN"


def calculate_freshness(last_event_at: Optional[datetime]) -> str:
    """
    Determine data freshness status based on time since last event.
    Returns: LIVE, DELAYED, STALE, or UNAVAILABLE.
    """
    if last_event_at is None:
        return "UNAVAILABLE"

    now = datetime.now(timezone.utc)
    # Ensure last_event_at is timezone-aware
    if last_event_at.tzinfo is None:
        last_event_at = last_event_at.replace(tzinfo=timezone.utc)

    elapsed = (now - last_event_at).total_seconds()

    if elapsed <= settings.OCCUPANCY_FRESHNESS_LIVE_SECONDS:
        return "LIVE"
    elif elapsed <= settings.OCCUPANCY_FRESHNESS_DELAYED_SECONDS:
        return "DELAYED"
    elif elapsed <= settings.OCCUPANCY_FRESHNESS_STALE_SECONDS:
        return "STALE"
    else:
        return "UNAVAILABLE"


# ─── Event Processing ────────────────────────────────────────

async def process_occupancy_event(
    db: AsyncSession,
    event_data: OccupancyEventCreate,
) -> Tuple[OccupancyEvent, OccupancySnapshot]:
    """
    Process an incoming occupancy event.

    Steps:
    1. Validate the bus exists and is active.
    2. Check for duplicate events (idempotency).
    3. Record the event.
    4. Update the occupancy snapshot atomically.
    5. Create alerts if necessary.

    Returns the event and updated snapshot.
    Raises ValueError for validation failures.
    """
    if not event_data.is_simulated:
        if not event_data.gateway_id:
            raise ValueError("gateway_id is required for real sensor events")
        gateway, associated_bus = await get_connected_gateway(db, event_data.gateway_id)
        if associated_bus.id != event_data.bus_id:
            raise PermissionError("Sensor gateway is not assigned to the requested bus")
        if not event_data.sensor_id:
            raise ValueError("sensor_id is required for real sensor events")
        sensor = (await db.execute(select(Sensor).where(
            Sensor.gateway_id == gateway.id,
            or_(Sensor.id == event_data.sensor_id, Sensor.sensor_identifier == event_data.sensor_id),
        ))).scalar_one_or_none()
        if not sensor:
            raise PermissionError("Sensor is not assigned to this gateway")
        gateway.last_seen_at = utcnow()

    # 1. Validate bus
    # PostgreSQL serializes updates for a bus. SQLite ignores FOR UPDATE, but
    # remains useful for local development and single-process tests.
    bus_result = await db.execute(
        select(Bus).where(Bus.id == event_data.bus_id).with_for_update()
    )
    bus = bus_result.scalar_one_or_none()
    if bus is None:
        raise ValueError(f"Bus not found: {event_data.bus_id}")
    if not bus.is_active:
        raise ValueError(f"Bus is inactive: {event_data.bus_id}")
    if bus.capacity <= 0:
        raise ValueError(f"Bus has invalid capacity: {bus.capacity}")

    # 2. Check for duplicate event (idempotency)
    existing = await db.execute(
        select(OccupancyEvent).where(OccupancyEvent.event_id == event_data.event_id)
    )
    if existing.scalar_one_or_none() is not None:
        # Record as duplicate but don't process
        dup_event = OccupancyEvent(
            id=new_uuid(),
            event_id=event_data.event_id + "_DUP_" + new_uuid()[:8],
            bus_id=event_data.bus_id,
            sensor_id=event_data.sensor_id,
            gateway_id=event_data.gateway_id,
            event_type=event_data.event_type,
            quantity=event_data.quantity,
            event_timestamp=event_data.event_timestamp,
            server_timestamp=utcnow(),
            sequence_number=event_data.sequence_number,
            processing_status="duplicate",
            rejection_reason="Duplicate event_id",
            is_simulated=event_data.is_simulated,
        )
        db.add(dup_event)
        await db.flush()

        # Return existing snapshot
        snapshot = await _get_or_create_snapshot(db, bus)
        await db.commit()
        logger.info(f"Duplicate event rejected: {event_data.event_id}")
        return dup_event, snapshot

    # 3. Record the event
    event = OccupancyEvent(
        id=new_uuid(),
        event_id=event_data.event_id,
        bus_id=event_data.bus_id,
        sensor_id=event_data.sensor_id,
        gateway_id=event_data.gateway_id,
        event_type=event_data.event_type,
        quantity=event_data.quantity,
        event_timestamp=event_data.event_timestamp,
        server_timestamp=utcnow(),
        sequence_number=event_data.sequence_number,
        processing_status="processed",
        is_simulated=event_data.is_simulated,
    )
    db.add(event)
    await db.flush()

    # 4. Update snapshot atomically
    snapshot = await _get_or_create_snapshot(db, bus)
    old_occupancy = snapshot.current_occupancy

    if event_data.event_type == "ENTRY":
        snapshot.current_occupancy = old_occupancy + event_data.quantity
    elif event_data.event_type == "EXIT":
        new_val = old_occupancy - event_data.quantity
        if new_val < 0:
            # Preserve the event for investigation but do not silently change
            # the authoritative snapshot to hide sensor drift.
            event.processing_status = "rejected"
            event.rejection_reason = (
                f"EXIT quantity {event_data.quantity} exceeds current occupancy "
                f"{old_occupancy}"
            )
            await db.commit()
            await db.refresh(event)
            return event, snapshot
        snapshot.current_occupancy = new_val

    # Update derived fields
    snapshot.capacity = bus.capacity
    snapshot.occupancy_percentage = round(
        (snapshot.current_occupancy / bus.capacity) * 100.0, 1
    )
    snapshot.crowd_level = classify_crowd(snapshot.current_occupancy, bus.capacity)
    snapshot.last_event_at = event.server_timestamp
    snapshot.data_quality = calculate_freshness(event.server_timestamp)
    snapshot.is_simulated = event_data.is_simulated
    snapshot.updated_at = utcnow()

    await db.flush()

    # 5. Generate alerts if needed
    if snapshot.occupancy_percentage > 100.0:
        alert = Alert(
            id=new_uuid(),
            alert_type="OVER_CAPACITY",
            severity="high",
            bus_id=bus.id,
            title=f"Bus {bus.registration_number} is over capacity",
            details=f"Current occupancy: {snapshot.current_occupancy}/{bus.capacity} ({snapshot.occupancy_percentage}%)",
        )
        db.add(alert)

    elif snapshot.occupancy_percentage > 90.0:
        alert = Alert(
            id=new_uuid(),
            alert_type="VERY_HIGH_OCCUPANCY",
            severity="medium",
            bus_id=bus.id,
            title=f"Bus {bus.registration_number} has very high occupancy",
            details=f"Current occupancy: {snapshot.current_occupancy}/{bus.capacity} ({snapshot.occupancy_percentage}%)",
        )
        db.add(alert)

    await db.commit()
    await db.refresh(snapshot)

    logger.info(
        f"Event processed: bus={bus.id}, type={event_data.event_type}, "
        f"qty={event_data.quantity}, occupancy={snapshot.current_occupancy}/{bus.capacity}"
    )

    return event, snapshot


async def _get_or_create_snapshot(db: AsyncSession, bus: Bus) -> OccupancySnapshot:
    """Get existing snapshot for a bus, or create a new one."""
    result = await db.execute(
        select(OccupancySnapshot).where(OccupancySnapshot.bus_id == bus.id)
    )
    snapshot = result.scalar_one_or_none()

    if snapshot is None:
        snapshot = OccupancySnapshot(
            id=new_uuid(),
            bus_id=bus.id,
            current_occupancy=0,
            capacity=bus.capacity,
            occupancy_percentage=0.0,
            crowd_level="LOW",
            data_quality="UNAVAILABLE",
        )
        db.add(snapshot)
        await db.flush()

    return snapshot


async def reset_bus_occupancy(
    db: AsyncSession, bus_id: str, actor: str, reason: str = "Manual reset"
) -> OccupancySnapshot:
    """
    Admin reconciliation: reset occupancy to zero with audit trail.
    Does NOT delete historical events.
    """
    bus = await db.get(Bus, bus_id)
    if bus is None:
        raise ValueError(f"Bus not found: {bus_id}")

    snapshot = await _get_or_create_snapshot(db, bus)
    old_occupancy = snapshot.current_occupancy

    snapshot.current_occupancy = 0
    snapshot.occupancy_percentage = 0.0
    snapshot.crowd_level = "LOW"
    snapshot.updated_at = utcnow()

    # Audit log entry
    from app.models.models import AuditLog
    audit = AuditLog(
        id=new_uuid(),
        actor=actor,
        action="OCCUPANCY_RESET",
        entity_type="bus",
        entity_id=bus_id,
        details=f"Reset from {old_occupancy} to 0. Reason: {reason}",
    )
    db.add(audit)

    await db.commit()
    await db.refresh(snapshot)

    logger.info(f"Occupancy reset for bus {bus_id} by {actor}: {old_occupancy} -> 0")
    return snapshot


async def get_all_snapshots_with_freshness(db: AsyncSession) -> list:
    """Get all snapshots with freshness recalculated."""
    result = await db.execute(
        select(OccupancySnapshot).join(Bus).where(Bus.is_active == True)
    )
    snapshots = result.scalars().all()

    for s in snapshots:
        s.data_quality = calculate_freshness(s.last_event_at)

    return snapshots
