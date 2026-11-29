"""Preview or remove only rows with the exact IDs created by the retired seed.py.

Default is read-only. Pass --apply to delete matching seed rows. Unrecognized
records are never selected, even if their display names look similar.
"""

import argparse
import asyncio

from sqlalchemy import select, func, delete

from app.db.session import async_session_factory
from app.models.models import (
    AdminUser, Alert, Bus, BusRouteAssignment, Gateway, OccupancyEvent,
    OccupancyReading, OccupancySnapshot, Route, RouteStop, Sensor, Stop,
)

BUS_IDS = [f"bus-demo-{n:03d}" for n in range(1, 6)]
ROUTE_IDS = [f"route-demo-{n:03d}" for n in range(1, 4)]
STOP_IDS = [f"stop-demo-{n:03d}" for n in range(1, 8)]
GATEWAY_IDS = [f"gw-demo-{n:03d}" for n in range(1, 4)]
SENSOR_IDS = [f"sensor-demo-{n:03d}" for n in range(1, 5)]
DEMO_ADMIN_ID = "admin-demo-001"


async def cleanup(apply: bool = False) -> None:
    async with async_session_factory() as db:
        checks = [
            ("seed buses", select(func.count(Bus.id)).where(Bus.id.in_(BUS_IDS))),
            ("seed routes", select(func.count(Route.id)).where(Route.id.in_(ROUTE_IDS))),
            ("seed stops", select(func.count(Stop.id)).where(Stop.id.in_(STOP_IDS))),
            ("seed gateways", select(func.count(Gateway.id)).where(Gateway.id.in_(GATEWAY_IDS))),
            ("seed sensors", select(func.count(Sensor.id)).where(Sensor.id.in_(SENSOR_IDS))),
            ("seed administrator", select(func.count(AdminUser.id)).where(
                AdminUser.id == DEMO_ADMIN_ID, AdminUser.email == "admin@smartbus.demo",
                AdminUser.display_name == "Demo Administrator")),
        ]
        for label, query in checks:
            print(f"{label}: {(await db.execute(query)).scalar_one()}")
        if not apply:
            print("Read-only preview. Rerun with --apply to remove only these exact seed IDs.")
            return

        demo_admin = await db.execute(select(AdminUser.id).where(
            AdminUser.id == DEMO_ADMIN_ID, AdminUser.email == "admin@smartbus.demo",
            AdminUser.display_name == "Demo Administrator"))
        admin_id = demo_admin.scalar_one_or_none()
        await db.execute(delete(OccupancyEvent).where(OccupancyEvent.bus_id.in_(BUS_IDS)))
        await db.execute(delete(OccupancyReading).where(OccupancyReading.bus_id.in_(BUS_IDS)))
        await db.execute(delete(OccupancySnapshot).where(OccupancySnapshot.bus_id.in_(BUS_IDS)))
        await db.execute(delete(Alert).where(Alert.bus_id.in_(BUS_IDS)))
        await db.execute(delete(BusRouteAssignment).where(
            (BusRouteAssignment.bus_id.in_(BUS_IDS)) | (BusRouteAssignment.route_id.in_(ROUTE_IDS))))
        await db.execute(delete(RouteStop).where(
            (RouteStop.route_id.in_(ROUTE_IDS)) | (RouteStop.stop_id.in_(STOP_IDS))))
        await db.execute(delete(Sensor).where(
            Sensor.id.in_(SENSOR_IDS) | Sensor.gateway_id.in_(GATEWAY_IDS)))
        await db.execute(delete(Gateway).where(Gateway.id.in_(GATEWAY_IDS)))
        await db.execute(delete(Bus).where(Bus.id.in_(BUS_IDS)))
        await db.execute(delete(Route).where(Route.id.in_(ROUTE_IDS)))
        await db.execute(delete(Stop).where(Stop.id.in_(STOP_IDS)))
        if admin_id:
            await db.execute(delete(AdminUser).where(AdminUser.id == admin_id))
        await db.commit()
        print("Removed exact legacy seed records. Other buses, users, and history were not selected.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="delete exact legacy seed records")
    asyncio.run(cleanup(parser.parse_args().apply))
