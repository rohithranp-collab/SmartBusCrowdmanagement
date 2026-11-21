"""
Integration tests for the API endpoints.
Tests against an in-memory SQLite database.
"""

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import init_db, engine
from app.db.base import Base
from app.core.config import settings


@pytest_asyncio.fixture(autouse=True)
async def setup_database():
    """Create fresh tables for each test."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def client():
    """Async HTTP test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest_asyncio.fixture
async def admin_token(client: AsyncClient):
    """Create a test admin and return a token."""
    from app.db.session import async_session_factory
    from app.models.models import AdminUser, new_uuid
    from app.core.security import hash_password

    async with async_session_factory() as db:
        admin = AdminUser(
            id=new_uuid(),
            email="test@admin.com",
            hashed_password=hash_password("TestPass123!"),
            display_name="Test Admin",
            role="admin",
        )
        db.add(admin)
        await db.commit()

    response = await client.post("/api/v1/auth/login", json={
        "email": "test@admin.com",
        "password": "TestPass123!",
    })
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.mark.asyncio
async def test_health(client: AsyncClient):
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.asyncio
async def test_public_buses_empty(client: AsyncClient):
    response = await client.get("/api/v1/public/buses")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 0
    assert data["items"] == []


@pytest.mark.asyncio
async def test_admin_create_bus(client: AsyncClient, admin_token: str):
    response = await client.post(
        "/api/v1/admin/buses",
        json={
            "registration_number": "TEST-001",
            "capacity": 50,
            "display_name": "Test Bus",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["registration_number"] == "TEST-001"
    assert data["capacity"] == 50


@pytest.mark.asyncio
async def test_admin_requires_auth(client: AsyncClient):
    response = await client.get("/api/v1/admin/buses")
    assert response.status_code == 403 or response.status_code == 401


@pytest.mark.asyncio
async def test_disabled_admin_token_is_revoked(client: AsyncClient):
    """An issued token must stop working after its account is disabled."""
    from app.db.session import async_session_factory
    from app.models.models import AdminUser, new_uuid
    from app.core.security import hash_password

    admin_id = new_uuid()
    async with async_session_factory() as db:
        db.add(AdminUser(
            id=admin_id,
            email="disabled@admin.com",
            hashed_password=hash_password("TestPass123!"),
            display_name="Disabled Admin",
            role="admin",
        ))
        await db.commit()

    login = await client.post("/api/v1/auth/login", json={
        "email": "disabled@admin.com",
        "password": "TestPass123!",
    })
    token = login.json()["access_token"]
    async with async_session_factory() as db:
        admin = await db.get(AdminUser, admin_id)
        admin.is_enabled = False
        await db.commit()

    response = await client.get("/api/v1/admin/buses", headers={
        "Authorization": f"Bearer {token}",
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_device_event_requires_api_key(client: AsyncClient):
    response = await client.post("/api/v1/device/events", json={
        "event_id": "test-1",
        "bus_id": "bus-1",
        "event_type": "ENTRY",
        "quantity": 1,
        "event_timestamp": "2024-01-01T00:00:00Z",
    })
    assert response.status_code == 422 or response.status_code == 401


@pytest.mark.asyncio
async def test_device_event_invalid_key(client: AsyncClient):
    response = await client.post(
        "/api/v1/device/events",
        json={
            "event_id": "test-1",
            "bus_id": "bus-1",
            "event_type": "ENTRY",
            "quantity": 1,
            "event_timestamp": "2024-01-01T00:00:00Z",
        },
        headers={"X-API-Key": "wrong-key"},
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_full_occupancy_flow(client: AsyncClient, admin_token: str):
    """End-to-end: create bus, send ENTRY event, check occupancy."""
    # Create bus
    bus_resp = await client.post(
        "/api/v1/admin/buses",
        json={"registration_number": "FLOW-001", "capacity": 40, "display_name": "Flow Test"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert bus_resp.status_code == 201
    bus_id = bus_resp.json()["id"]

    # Send ENTRY event
    event_resp = await client.post(
        "/api/v1/device/events",
        json={
            "event_id": "flow-event-001",
            "bus_id": bus_id,
            "event_type": "ENTRY",
            "quantity": 5,
            "event_timestamp": "2024-06-01T12:00:00Z",
            "is_simulated": True,
        },
        headers={"X-API-Key": settings.DEVICE_API_KEY},
    )
    assert event_resp.status_code == 201
    event_data = event_resp.json()
    assert event_data["status"] == "accepted"
    assert event_data["snapshot"]["current_occupancy"] == 5

    # Send EXIT event
    exit_resp = await client.post(
        "/api/v1/device/events",
        json={
            "event_id": "flow-event-002",
            "bus_id": bus_id,
            "event_type": "EXIT",
            "quantity": 2,
            "event_timestamp": "2024-06-01T12:01:00Z",
            "is_simulated": True,
        },
        headers={"X-API-Key": settings.DEVICE_API_KEY},
    )
    assert exit_resp.status_code == 201
    assert exit_resp.json()["snapshot"]["current_occupancy"] == 3

    # Check public occupancy
    occ_resp = await client.get(f"/api/v1/public/occupancy/{bus_id}")
    assert occ_resp.status_code == 200
    occ = occ_resp.json()
    assert occ["current_occupancy"] == 3
    assert occ["capacity"] == 40

    # Test idempotency: resend same event
    dup_resp = await client.post(
        "/api/v1/device/events",
        json={
            "event_id": "flow-event-001",
            "bus_id": bus_id,
            "event_type": "ENTRY",
            "quantity": 5,
            "event_timestamp": "2024-06-01T12:00:00Z",
            "is_simulated": True,
        },
        headers={"X-API-Key": settings.DEVICE_API_KEY},
    )
    assert dup_resp.status_code == 201
    # Occupancy should not have changed
    assert dup_resp.json()["snapshot"]["current_occupancy"] == 3


@pytest.mark.asyncio
async def test_occupancy_cannot_go_negative(client: AsyncClient, admin_token: str):
    """EXIT more than current occupancy is recorded as rejected, without a clamp."""
    bus_resp = await client.post(
        "/api/v1/admin/buses",
        json={"registration_number": "NEG-001", "capacity": 30},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    bus_id = bus_resp.json()["id"]

    # EXIT without any ENTRY
    exit_resp = await client.post(
        "/api/v1/device/events",
        json={
            "event_id": "neg-event-001",
            "bus_id": bus_id,
            "event_type": "EXIT",
            "quantity": 5,
            "event_timestamp": "2024-06-01T12:00:00Z",
            "is_simulated": True,
        },
        headers={"X-API-Key": settings.DEVICE_API_KEY},
    )
    assert exit_resp.status_code == 201
    assert exit_resp.json()["status"] == "rejected"
    assert exit_resp.json()["event"]["processing_status"] == "rejected"
    assert exit_resp.json()["snapshot"]["current_occupancy"] == 0


@pytest.mark.asyncio
async def test_invalid_event_type(client: AsyncClient):
    """Invalid event_type should be rejected by validation."""
    response = await client.post(
        "/api/v1/device/events",
        json={
            "event_id": "bad-type-001",
            "bus_id": "some-bus",
            "event_type": "INVALID",
            "quantity": 1,
            "event_timestamp": "2024-06-01T12:00:00Z",
        },
        headers={"X-API-Key": settings.DEVICE_API_KEY},
    )
    assert response.status_code == 422  # Pydantic validation error


@pytest.mark.asyncio
async def test_invalid_quantity(client: AsyncClient):
    """Quantity must be positive."""
    response = await client.post(
        "/api/v1/device/events",
        json={
            "event_id": "bad-qty-001",
            "bus_id": "some-bus",
            "event_type": "ENTRY",
            "quantity": 0,
            "event_timestamp": "2024-06-01T12:00:00Z",
        },
        headers={"X-API-Key": settings.DEVICE_API_KEY},
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_public_routes_empty(client: AsyncClient):
    response = await client.get("/api/v1/public/routes")
    assert response.status_code == 200
    assert response.json()["total"] == 0


@pytest.mark.asyncio
async def test_public_stops_empty(client: AsyncClient):
    response = await client.get("/api/v1/public/stops")
    assert response.status_code == 200
    assert response.json()["total"] == 0


@pytest.mark.asyncio
async def test_admin_login_wrong_password(client: AsyncClient):
    # First create an admin
    from app.db.session import async_session_factory
    from app.models.models import AdminUser, new_uuid
    from app.core.security import hash_password

    async with async_session_factory() as db:
        admin = AdminUser(
            id=new_uuid(),
            email="wrong@admin.com",
            hashed_password=hash_password("CorrectPass1!"),
            display_name="Wrong Test",
            role="admin",
        )
        db.add(admin)
        await db.commit()

    response = await client.post("/api/v1/auth/login", json={
        "email": "wrong@admin.com",
        "password": "WrongPassword!",
    })
    assert response.status_code == 401
