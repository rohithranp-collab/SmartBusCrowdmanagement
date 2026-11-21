"""Create the first administrator without inserting demo transport records."""

import asyncio
import getpass
import re
import sys

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import async_session_factory, init_db
from app.models.models import AdminUser, new_uuid


def prompt_value(prompt: str) -> str:
    return input(prompt).strip()


async def create_admin(email: str, display_name: str, password: str) -> None:
    await init_db()
    async with async_session_factory() as db:
        existing = await db.execute(select(AdminUser.id).where(AdminUser.email == email))
        if existing.scalar_one_or_none():
            raise ValueError("An administrator with that email already exists.")

        db.add(AdminUser(
            id=new_uuid(),
            email=email,
            hashed_password=hash_password(password),
            display_name=display_name,
            role="admin",
            is_enabled=True,
        ))
        await db.commit()


def main() -> int:
    email = prompt_value("Administrator email: ").lower()
    display_name = prompt_value("Display name: ")
    password = getpass.getpass("Password (at least 8 characters): ")
    confirmation = getpass.getpass("Confirm password: ")

    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        print("Enter a valid email address.", file=sys.stderr)
        return 1
    if not display_name:
        print("Display name cannot be empty.", file=sys.stderr)
        return 1
    if len(password) < 8:
        print("Password must contain at least 8 characters.", file=sys.stderr)
        return 1
    if len(password.encode("utf-8")) > 72:
        print("Password must be at most 72 UTF-8 bytes.", file=sys.stderr)
        return 1
    if password != confirmation:
        print("Passwords do not match.", file=sys.stderr)
        return 1

    try:
        asyncio.run(create_admin(email, display_name, password))
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 1
    print(f"Administrator created: {email}")
    print("No buses, routes, stops, or other demo records were created.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
