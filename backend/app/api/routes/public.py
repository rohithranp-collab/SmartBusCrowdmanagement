"""
Public API routes — accessible without authentication.
Exposes bus, route, stop, and occupancy data for passengers.
"""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_db
from app.models.models import Bus, Route, Stop, RouteStop, OccupancySnapshot, BusRouteAssignment
from app.schemas.schemas import (
    BusPublicResponse, RouteResponse, StopResponse, OccupancyPublicResponse,
    RouteStopResponse, PaginatedResponse,
)
from app.services.occupancy_service import calculate_freshness

router = APIRouter(prefix="/api/v1/public", tags=["Public"])


# ─── Buses ────────────────────────────────────────────────────

@router.get("/buses", response_model=PaginatedResponse)
async def list_buses(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    is_active: Optional[bool] = True,
    db: AsyncSession = Depends(get_db),
):
    """List active buses with optional search filtering."""
    query = select(Bus)
    count_query = select(func.count(Bus.id))

    if is_active is not None:
        query = query.where(Bus.is_active == is_active)
        count_query = count_query.where(Bus.is_active == is_active)

    if search:
        search_filter = f"%{search}%"
        query = query.where(
            (Bus.registration_number.ilike(search_filter))
            | (Bus.display_name.ilike(search_filter))
            | (Bus.fleet_number.ilike(search_filter))
        )
        count_query = count_query.where(
            (Bus.registration_number.ilike(search_filter))
            | (Bus.display_name.ilike(search_filter))
            | (Bus.fleet_number.ilike(search_filter))
        )

    # Count
    total_result = await db.execute(count_query)
    total = total_result.scalar()

    # Paginate
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size).order_by(Bus.registration_number)
    result = await db.execute(query)
    buses = result.scalars().all()

    return PaginatedResponse(
        items=[BusPublicResponse.model_validate(b) for b in buses],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size if total > 0 else 0,
    )


@router.get("/buses/{bus_id}", response_model=BusPublicResponse)
async def get_bus(bus_id: str, db: AsyncSession = Depends(get_db)):
    """Get a single bus by ID."""
    bus = await db.get(Bus, bus_id)
    if not bus or not bus.is_active:
        raise HTTPException(status_code=404, detail="Bus not found")
    return BusPublicResponse.model_validate(bus)


# ─── Routes ───────────────────────────────────────────────────

@router.get("/routes", response_model=PaginatedResponse)
async def list_routes(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List active routes."""
    count_result = await db.execute(
        select(func.count(Route.id)).where(Route.is_active == True)
    )
    total = count_result.scalar()

    offset = (page - 1) * page_size
    result = await db.execute(
        select(Route)
        .where(Route.is_active == True)
        .offset(offset).limit(page_size)
        .order_by(Route.route_number)
    )
    routes = result.scalars().all()

    return PaginatedResponse(
        items=[RouteResponse.model_validate(r) for r in routes],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size if total > 0 else 0,
    )


@router.get("/routes/{route_id}")
async def get_route(route_id: str, db: AsyncSession = Depends(get_db)):
    """Get a route with its stops."""
    result = await db.execute(
        select(Route)
        .options(selectinload(Route.route_stops).selectinload(RouteStop.stop))
        .where(Route.id == route_id, Route.is_active == True)
    )
    route = result.scalar_one_or_none()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    stops = [
        {
            "stop_order": rs.stop_order,
            "stop": StopResponse.model_validate(rs.stop).model_dump() if rs.stop else None,
        }
        for rs in sorted(route.route_stops, key=lambda x: x.stop_order)
    ]

    return {
        **RouteResponse.model_validate(route).model_dump(),
        "stops": stops,
    }


# ─── Stops ────────────────────────────────────────────────────

@router.get("/stops", response_model=PaginatedResponse)
async def list_stops(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """List active stops."""
    query = select(Stop).where(Stop.is_active == True)
    count_query = select(func.count(Stop.id)).where(Stop.is_active == True)

    if search:
        search_filter = f"%{search}%"
        query = query.where(Stop.name.ilike(search_filter))
        count_query = count_query.where(Stop.name.ilike(search_filter))

    total_result = await db.execute(count_query)
    total = total_result.scalar()

    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size).order_by(Stop.name))
    stops = result.scalars().all()

    return PaginatedResponse(
        items=[StopResponse.model_validate(s) for s in stops],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size if total > 0 else 0,
    )


@router.get("/stops/{stop_id}", response_model=StopResponse)
async def get_stop(stop_id: str, db: AsyncSession = Depends(get_db)):
    """Get a single stop."""
    stop = await db.get(Stop, stop_id)
    if not stop or not stop.is_active:
        raise HTTPException(status_code=404, detail="Stop not found")
    return StopResponse.model_validate(stop)


# ─── Occupancy ────────────────────────────────────────────────

@router.get("/occupancy", response_model=list[OccupancyPublicResponse])
async def list_occupancy(
    db: AsyncSession = Depends(get_db),
):
    """Get current occupancy for all active buses."""
    result = await db.execute(
        select(OccupancySnapshot, Bus)
        .join(Bus, OccupancySnapshot.bus_id == Bus.id)
        .where(Bus.is_active == True)
    )
    rows = result.all()

    response = []
    for snapshot, bus in rows:
        freshness = calculate_freshness(snapshot.last_event_at)
        response.append(OccupancyPublicResponse(
            bus_id=bus.id,
            bus_registration=bus.registration_number,
            bus_display_name=bus.display_name or bus.fleet_number or bus.registration_number,
            current_occupancy=snapshot.current_occupancy,
            capacity=snapshot.capacity,
            occupancy_percentage=snapshot.occupancy_percentage,
            crowd_level=snapshot.crowd_level,
            data_quality=freshness,
            last_event_at=snapshot.last_event_at,
            is_simulated=snapshot.is_simulated,
            updated_at=snapshot.updated_at,
        ))

    return response


@router.get("/occupancy/{bus_id}", response_model=OccupancyPublicResponse)
async def get_bus_occupancy(bus_id: str, db: AsyncSession = Depends(get_db)):
    """Get occupancy for a specific bus."""
    result = await db.execute(
        select(OccupancySnapshot, Bus)
        .join(Bus, OccupancySnapshot.bus_id == Bus.id)
        .where(Bus.id == bus_id, Bus.is_active == True)
    )
    row = result.one_or_none()

    if not row:
        # Check if bus exists but has no data
        bus = await db.get(Bus, bus_id)
        if not bus or not bus.is_active:
            raise HTTPException(status_code=404, detail="Bus not found")
        return OccupancyPublicResponse(
            bus_id=bus.id,
            bus_registration=bus.registration_number,
            bus_display_name=bus.display_name or bus.fleet_number or bus.registration_number,
            current_occupancy=0,
            capacity=bus.capacity,
            occupancy_percentage=0.0,
            crowd_level="LOW",
            data_quality="UNAVAILABLE",
            last_event_at=None,
            is_simulated=False,
            updated_at=bus.updated_at,
        )

    snapshot, bus = row
    freshness = calculate_freshness(snapshot.last_event_at)

    return OccupancyPublicResponse(
        bus_id=bus.id,
        bus_registration=bus.registration_number,
        bus_display_name=bus.display_name or bus.fleet_number or bus.registration_number,
        current_occupancy=snapshot.current_occupancy,
        capacity=snapshot.capacity,
        occupancy_percentage=snapshot.occupancy_percentage,
        crowd_level=snapshot.crowd_level,
        data_quality=freshness,
        last_event_at=snapshot.last_event_at,
        is_simulated=snapshot.is_simulated,
        updated_at=snapshot.updated_at,
    )
