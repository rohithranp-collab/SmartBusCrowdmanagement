"""
SQLAlchemy ORM models for the Smart Bus Crowd Management system.

Entities: Bus, Route, Stop, RouteStop, BusRouteAssignment, Gateway, Sensor,
OccupancyEvent, OccupancySnapshot, AdminUser, Alert, AuditLog.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text, ForeignKey,
    UniqueConstraint, Index, CheckConstraint, Enum as SAEnum,
)
from sqlalchemy.orm import relationship
from app.db.base import Base


def utcnow():
    return datetime.now(timezone.utc)


def new_uuid():
    return str(uuid.uuid4())


# ─── Bus ───────────────────────────────────────────────────────

class Bus(Base):
    __tablename__ = "buses"

    id = Column(String(50), primary_key=True, default=new_uuid)
    registration_number = Column(String(50), unique=True, nullable=False, index=True)
    fleet_number = Column(String(50), nullable=True)
    display_name = Column(String(100), nullable=True)
    capacity = Column(Integer, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    vehicle_type = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint("capacity > 0", name="ck_bus_capacity_positive"),
    )

    # Relationships
    assignments = relationship("BusRouteAssignment", back_populates="bus", cascade="all, delete-orphan")
    gateways = relationship("Gateway", back_populates="bus", cascade="all, delete-orphan")
    occupancy_events = relationship("OccupancyEvent", back_populates="bus")
    occupancy_snapshot = relationship("OccupancySnapshot", back_populates="bus", uselist=False)
    alerts = relationship("Alert", back_populates="bus")


# ─── Route ─────────────────────────────────────────────────────

class Route(Base):
    __tablename__ = "routes"

    id = Column(String(50), primary_key=True, default=new_uuid)
    route_number = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    # Relationships
    route_stops = relationship("RouteStop", back_populates="route", cascade="all, delete-orphan",
                               order_by="RouteStop.stop_order")
    assignments = relationship("BusRouteAssignment", back_populates="route")


# ─── Stop ──────────────────────────────────────────────────────

class Stop(Base):
    __tablename__ = "stops"

    id = Column(String(50), primary_key=True, default=new_uuid)
    name = Column(String(150), nullable=False, index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    # Relationships
    route_stops = relationship("RouteStop", back_populates="stop")


# ─── RouteStop ─────────────────────────────────────────────────

class RouteStop(Base):
    __tablename__ = "route_stops"

    id = Column(String(50), primary_key=True, default=new_uuid)
    route_id = Column(String(50), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False)
    stop_id = Column(String(50), ForeignKey("stops.id", ondelete="CASCADE"), nullable=False)
    stop_order = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("route_id", "stop_order", name="uq_route_stop_order"),
        UniqueConstraint("route_id", "stop_id", name="uq_route_stop_pair"),
    )

    route = relationship("Route", back_populates="route_stops")
    stop = relationship("Stop", back_populates="route_stops")


# ─── BusRouteAssignment ───────────────────────────────────────

class BusRouteAssignment(Base):
    __tablename__ = "bus_route_assignments"

    id = Column(String(50), primary_key=True, default=new_uuid)
    bus_id = Column(String(50), ForeignKey("buses.id", ondelete="CASCADE"), nullable=False)
    route_id = Column(String(50), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    assigned_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    unassigned_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    bus = relationship("Bus", back_populates="assignments")
    route = relationship("Route", back_populates="assignments")


# ─── Gateway ──────────────────────────────────────────────────

class Gateway(Base):
    __tablename__ = "gateways"

    id = Column(String(50), primary_key=True, default=new_uuid)
    gateway_identifier = Column(String(100), unique=True, nullable=False, index=True)
    bus_id = Column(String(50), ForeignKey("buses.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(20), default="offline", nullable=False)  # online, offline, error
    last_seen_at = Column(DateTime(timezone=True), nullable=True)
    firmware_version = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    bus = relationship("Bus", back_populates="gateways")
    sensors = relationship("Sensor", back_populates="gateway", cascade="all, delete-orphan")


# ─── Sensor ───────────────────────────────────────────────────

class Sensor(Base):
    __tablename__ = "sensors"

    id = Column(String(50), primary_key=True, default=new_uuid)
    sensor_identifier = Column(String(100), unique=True, nullable=False, index=True)
    gateway_id = Column(String(50), ForeignKey("gateways.id", ondelete="CASCADE"), nullable=False)
    sensor_type = Column(String(50), nullable=False)  # e.g., "IR_BEAM", "TOF", "ULTRASONIC"
    position = Column(String(20), nullable=False)  # "entry" or "exit"
    status = Column(String(20), default="offline", nullable=False)
    last_seen_at = Column(DateTime(timezone=True), nullable=True)
    config_metadata = Column(Text, nullable=True)  # JSON string
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    gateway = relationship("Gateway", back_populates="sensors")


# ─── OccupancyEvent ───────────────────────────────────────────

class OccupancyEvent(Base):
    __tablename__ = "occupancy_events"

    id = Column(String(50), primary_key=True, default=new_uuid)
    event_id = Column(String(100), unique=True, nullable=False, index=True)  # Device-supplied or generated
    bus_id = Column(String(50), ForeignKey("buses.id"), nullable=False)
    sensor_id = Column(String(100), nullable=True)
    gateway_id = Column(String(100), nullable=True)
    event_type = Column(String(10), nullable=False)  # "ENTRY" or "EXIT"
    quantity = Column(Integer, nullable=False, default=1)
    event_timestamp = Column(DateTime(timezone=True), nullable=False)  # Device-reported time
    server_timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)  # Server receipt time
    sequence_number = Column(Integer, nullable=True)
    processing_status = Column(String(20), default="processed", nullable=False)  # processed, rejected, duplicate
    rejection_reason = Column(Text, nullable=True)
    is_simulated = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_event_quantity_positive"),
        CheckConstraint("event_type IN ('ENTRY', 'EXIT')", name="ck_event_type_valid"),
        Index("ix_occupancy_events_bus_time", "bus_id", "server_timestamp"),
    )

    bus = relationship("Bus", back_populates="occupancy_events")


# ─── OccupancySnapshot ───────────────────────────────────────

class OccupancySnapshot(Base):
    __tablename__ = "occupancy_snapshots"

    id = Column(String(50), primary_key=True, default=new_uuid)
    bus_id = Column(String(50), ForeignKey("buses.id", ondelete="CASCADE"), unique=True, nullable=False)
    current_occupancy = Column(Integer, default=0, nullable=False)
    capacity = Column(Integer, nullable=False)
    occupancy_percentage = Column(Float, default=0.0, nullable=False)
    crowd_level = Column(String(20), default="LOW", nullable=False)
    last_event_at = Column(DateTime(timezone=True), nullable=True)
    data_quality = Column(String(20), default="UNAVAILABLE", nullable=False)  # LIVE, DELAYED, STALE, UNAVAILABLE
    is_simulated = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint("current_occupancy >= 0", name="ck_snapshot_occupancy_nonneg"),
        CheckConstraint("capacity > 0", name="ck_snapshot_capacity_positive"),
    )

    bus = relationship("Bus", back_populates="occupancy_snapshot")


# ─── AdminUser ────────────────────────────────────────────────

class AdminUser(Base):
    __tablename__ = "admin_users"

    id = Column(String(50), primary_key=True, default=new_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    display_name = Column(String(100), nullable=False)
    role = Column(String(20), default="admin", nullable=False)  # admin, superadmin
    is_enabled = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


# ─── Alert ────────────────────────────────────────────────────

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String(50), primary_key=True, default=new_uuid)
    alert_type = Column(String(50), nullable=False)  # e.g., OVER_CAPACITY, SENSOR_OFFLINE, STALE_DATA
    severity = Column(String(20), nullable=False)  # low, medium, high, critical
    bus_id = Column(String(50), ForeignKey("buses.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(200), nullable=False)
    details = Column(Text, nullable=True)
    is_acknowledged = Column(Boolean, default=False, nullable=False)
    acknowledged_by = Column(String(50), nullable=True)
    acknowledged_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    bus = relationship("Bus", back_populates="alerts")


# ─── AuditLog ─────────────────────────────────────────────────

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(50), primary_key=True, default=new_uuid)
    actor = Column(String(100), nullable=False)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=True)
    entity_id = Column(String(50), nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)
