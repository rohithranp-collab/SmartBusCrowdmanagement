"""
Database seed script — creates demo data clearly labelled as DEMO/SIMULATION.
Idempotent: checks for existing records before inserting.
"""

import asyncio
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.session import async_session_factory, init_db
from app.models.models import (
    Bus, Route, Stop, RouteStop, BusRouteAssignment,
    Gateway, Sensor, AdminUser, OccupancySnapshot, new_uuid, utcnow,
)
from app.core.security import hash_password
from sqlalchemy import select


DEMO_BUSES = [
    {"id": "bus-demo-001", "registration_number": "DEMO-KA01-1234", "fleet_number": "FL-001",
     "display_name": "[DEMO] City Express 1", "capacity": 50, "vehicle_type": "Standard"},
    {"id": "bus-demo-002", "registration_number": "DEMO-KA01-5678", "fleet_number": "FL-002",
     "display_name": "[DEMO] City Express 2", "capacity": 40, "vehicle_type": "Mini"},
    {"id": "bus-demo-003", "registration_number": "DEMO-KA01-9012", "fleet_number": "FL-003",
     "display_name": "[DEMO] Metro Link 1", "capacity": 60, "vehicle_type": "Articulated"},
    {"id": "bus-demo-004", "registration_number": "DEMO-KA01-3456", "fleet_number": "FL-004",
     "display_name": "[DEMO] Suburban Shuttle", "capacity": 35, "vehicle_type": "Mini"},
    {"id": "bus-demo-005", "registration_number": "DEMO-KA01-7890", "fleet_number": "FL-005",
     "display_name": "[DEMO] Airport Connect", "capacity": 45, "vehicle_type": "Standard"},
]

DEMO_ROUTES = [
    {"id": "route-demo-001", "route_number": "DEMO-R1", "name": "[DEMO] Central Station - Tech Park",
     "description": "Demo route: Central Station to Tech Park via Main Street"},
    {"id": "route-demo-002", "route_number": "DEMO-R2", "name": "[DEMO] North Terminal - South Terminal",
     "description": "Demo route: North to South cross-city"},
    {"id": "route-demo-003", "route_number": "DEMO-R3", "name": "[DEMO] Airport - City Center",
     "description": "Demo route: Airport shuttle to City Center"},
]

DEMO_STOPS = [
    {"id": "stop-demo-001", "name": "[DEMO] Central Station", "latitude": 12.9716, "longitude": 77.5946},
    {"id": "stop-demo-002", "name": "[DEMO] Main Street", "latitude": 12.9750, "longitude": 77.5900},
    {"id": "stop-demo-003", "name": "[DEMO] Tech Park", "latitude": 12.9800, "longitude": 77.5850},
    {"id": "stop-demo-004", "name": "[DEMO] North Terminal", "latitude": 12.9900, "longitude": 77.5950},
    {"id": "stop-demo-005", "name": "[DEMO] South Terminal", "latitude": 12.9550, "longitude": 77.5940},
    {"id": "stop-demo-006", "name": "[DEMO] Airport", "latitude": 13.1989, "longitude": 77.7068},
    {"id": "stop-demo-007", "name": "[DEMO] City Center", "latitude": 12.9716, "longitude": 77.5946},
]

DEMO_ADMIN = {
    "id": "admin-demo-001",
    "email": "admin@smartbus.demo",
    "password": "Demo@2024!",
    "display_name": "Demo Administrator",
    "role": "superadmin",
}


async def seed():
    """Seed the database with demo data."""
    await init_db()

    async with async_session_factory() as db:
        # --- Admin User ---
        existing_admin = await db.execute(
            select(AdminUser).where(AdminUser.email == DEMO_ADMIN["email"])
        )
        if not existing_admin.scalar_one_or_none():
            admin = AdminUser(
                id=DEMO_ADMIN["id"],
                email=DEMO_ADMIN["email"],
                hashed_password=hash_password(DEMO_ADMIN["password"]),
                display_name=DEMO_ADMIN["display_name"],
                role=DEMO_ADMIN["role"],
            )
            db.add(admin)
            print(f"  ✓ Created admin: {DEMO_ADMIN['email']} (password: {DEMO_ADMIN['password']})")
        else:
            print(f"  → Admin already exists: {DEMO_ADMIN['email']}")

        # --- Buses ---
        for bus_data in DEMO_BUSES:
            existing = await db.execute(
                select(Bus).where(Bus.id == bus_data["id"])
            )
            if not existing.scalar_one_or_none():
                db.add(Bus(**bus_data))
                print(f"  ✓ Created bus: {bus_data['display_name']}")
            else:
                print(f"  → Bus already exists: {bus_data['display_name']}")

        # --- Routes ---
        for route_data in DEMO_ROUTES:
            existing = await db.execute(
                select(Route).where(Route.id == route_data["id"])
            )
            if not existing.scalar_one_or_none():
                db.add(Route(**route_data))
                print(f"  ✓ Created route: {route_data['name']}")

        # --- Stops ---
        for stop_data in DEMO_STOPS:
            existing = await db.execute(
                select(Stop).where(Stop.id == stop_data["id"])
            )
            if not existing.scalar_one_or_none():
                db.add(Stop(**stop_data))
                print(f"  ✓ Created stop: {stop_data['name']}")

        await db.commit()

        # --- Route-Stop mappings ---
        route_stops_map = {
            "route-demo-001": ["stop-demo-001", "stop-demo-002", "stop-demo-003"],
            "route-demo-002": ["stop-demo-004", "stop-demo-001", "stop-demo-005"],
            "route-demo-003": ["stop-demo-006", "stop-demo-002", "stop-demo-007"],
        }
        for route_id, stop_ids in route_stops_map.items():
            for order, stop_id in enumerate(stop_ids, 1):
                existing = await db.execute(
                    select(RouteStop).where(
                        RouteStop.route_id == route_id,
                        RouteStop.stop_id == stop_id,
                    )
                )
                if not existing.scalar_one_or_none():
                    db.add(RouteStop(id=new_uuid(), route_id=route_id, stop_id=stop_id, stop_order=order))

        # --- Bus-Route Assignments ---
        assignments = [
            ("bus-demo-001", "route-demo-001"),
            ("bus-demo-002", "route-demo-001"),
            ("bus-demo-003", "route-demo-002"),
            ("bus-demo-004", "route-demo-002"),
            ("bus-demo-005", "route-demo-003"),
        ]
        for bus_id, route_id in assignments:
            existing = await db.execute(
                select(BusRouteAssignment).where(
                    BusRouteAssignment.bus_id == bus_id,
                    BusRouteAssignment.route_id == route_id,
                    BusRouteAssignment.is_active == True,
                )
            )
            if not existing.scalar_one_or_none():
                db.add(BusRouteAssignment(id=new_uuid(), bus_id=bus_id, route_id=route_id))

        # --- Gateways ---
        gw_data = [
            {"id": "gw-demo-001", "gateway_identifier": "DEMO-GW-001", "bus_id": "bus-demo-001", "status": "online"},
            {"id": "gw-demo-002", "gateway_identifier": "DEMO-GW-002", "bus_id": "bus-demo-002", "status": "online"},
            {"id": "gw-demo-003", "gateway_identifier": "DEMO-GW-003", "bus_id": "bus-demo-003", "status": "offline"},
        ]
        for gw in gw_data:
            existing = await db.execute(select(Gateway).where(Gateway.id == gw["id"]))
            if not existing.scalar_one_or_none():
                db.add(Gateway(**gw))

        await db.commit()

        # --- Sensors ---
        sensor_data = [
            {"id": "sensor-demo-001", "sensor_identifier": "DEMO-S-001-ENTRY", "gateway_id": "gw-demo-001",
             "sensor_type": "IR_BEAM", "position": "entry", "status": "online"},
            {"id": "sensor-demo-002", "sensor_identifier": "DEMO-S-001-EXIT", "gateway_id": "gw-demo-001",
             "sensor_type": "IR_BEAM", "position": "exit", "status": "online"},
            {"id": "sensor-demo-003", "sensor_identifier": "DEMO-S-002-ENTRY", "gateway_id": "gw-demo-002",
             "sensor_type": "TOF", "position": "entry", "status": "online"},
            {"id": "sensor-demo-004", "sensor_identifier": "DEMO-S-002-EXIT", "gateway_id": "gw-demo-002",
             "sensor_type": "TOF", "position": "exit", "status": "online"},
        ]
        for s in sensor_data:
            existing = await db.execute(select(Sensor).where(Sensor.id == s["id"]))
            if not existing.scalar_one_or_none():
                db.add(Sensor(**s))

        # --- Initial Snapshots ---
        for bus_data in DEMO_BUSES:
            existing = await db.execute(
                select(OccupancySnapshot).where(OccupancySnapshot.bus_id == bus_data["id"])
            )
            if not existing.scalar_one_or_none():
                db.add(OccupancySnapshot(
                    id=new_uuid(),
                    bus_id=bus_data["id"],
                    current_occupancy=0,
                    capacity=bus_data["capacity"],
                    occupancy_percentage=0.0,
                    crowd_level="LOW",
                    data_quality="UNAVAILABLE",
                    is_simulated=True,
                ))

        await db.commit()
        print("\n✅ Demo seed data applied successfully.")
        print("   Login: admin@smartbus.demo / Demo@2024!")
        print("   NOTE: All demo data is labelled with [DEMO] prefix.")


if __name__ == "__main__":
    asyncio.run(seed())
