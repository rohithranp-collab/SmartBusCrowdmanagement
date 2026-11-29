"""Apply additive model changes to the configured local SQLite database."""

import asyncio

from sqlalchemy import inspect, text

from app.core.config import settings
from app.db.base import Base
from app.db.session import engine
from app.models import models  # noqa: F401 - register ORM metadata before create_all


async def migrate() -> None:
    if not settings.is_sqlite:
        raise SystemExit("This helper is for SQLite only. Apply the new Supabase SQL migrations for PostgreSQL.")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
        columns = await connection.run_sync(lambda conn: {
            column["name"] for column in inspect(conn).get_columns("gateways")
        })
        additions = {
            "serial_port": "VARCHAR(100)",
            "baud_rate": "INTEGER",
            "last_error": "TEXT",
            "last_count": "INTEGER",
            "last_count_at": "TIMESTAMP",
        }
        for name, sql_type in additions.items():
            if name not in columns:
                await connection.execute(text(f"ALTER TABLE gateways ADD COLUMN {name} {sql_type}"))
    print("Local SQLite schema is ready for persisted sensor associations.")


if __name__ == "__main__":
    asyncio.run(migrate())
