# Database Schema

## Entity-Relationship Overview

```mermaid
erDiagram
    Bus ||--o{ OccupancyEvent : "receives"
    Bus ||--o| OccupancySnapshot : "has"
    Bus ||--o{ BusRouteAssignment : "assigned_to"
    Bus ||--o{ Gateway : "has"
    Bus ||--o{ Alert : "generates"
    Route ||--o{ RouteStop : "contains"
    Route ||--o{ BusRouteAssignment : "assigned_from"
    Stop ||--o{ RouteStop : "part_of"
    Gateway ||--o{ Sensor : "contains"
    
    Bus {
        string id PK
        string registration_number UK
        string fleet_number
        string display_name
        int capacity
        bool is_active
        string vehicle_type
    }
    
    Route {
        string id PK
        string route_number UK
        string name
        string description
        bool is_active
    }
    
    Stop {
        string id PK
        string name
        float latitude
        float longitude
        bool is_active
    }
    
    RouteStop {
        string id PK
        string route_id FK
        string stop_id FK
        int stop_order
    }
    
    BusRouteAssignment {
        string id PK
        string bus_id FK
        string route_id FK
        bool is_active
        datetime assigned_at
    }
    
    Gateway {
        string id PK
        string gateway_identifier UK
        string bus_id FK
        string status
        datetime last_seen_at
    }
    
    Sensor {
        string id PK
        string sensor_identifier UK
        string gateway_id FK
        string sensor_type
        string position
        string status
    }
    
    OccupancyEvent {
        string id PK
        string event_id UK
        string bus_id FK
        string event_type
        int quantity
        datetime event_timestamp
        datetime server_timestamp
        string processing_status
        bool is_simulated
    }
    
    OccupancySnapshot {
        string id PK
        string bus_id FK_UK
        int current_occupancy
        int capacity
        float occupancy_percentage
        string crowd_level
        string data_quality
        bool is_simulated
    }
    
    AdminUser {
        string id PK
        string email UK
        string hashed_password
        string role
        bool is_enabled
    }
    
    Alert {
        string id PK
        string alert_type
        string severity
        string bus_id FK
        string title
        bool is_acknowledged
    }
    
    AuditLog {
        string id PK
        string actor
        string action
        string entity_type
        string entity_id
        datetime timestamp
    }
```

## Key Constraints

- `Bus.capacity` must be > 0
- `OccupancyEvent.quantity` must be > 0
- `OccupancyEvent.event_type` must be 'ENTRY' or 'EXIT'
- `OccupancyEvent.event_id` is unique (idempotency)
- `OccupancySnapshot.bus_id` is unique (one snapshot per bus)
- `OccupancySnapshot.current_occupancy` >= 0
- `RouteStop` has unique constraint on (route_id, stop_order) and (route_id, stop_id)

## Seed Data

Demo data is prefixed with `[DEMO]` or `DEMO-` to clearly distinguish from real data.
Run `python seed.py` to populate the database with:
- 5 demo buses
- 3 demo routes
- 7 demo stops
- Route-stop assignments
- 3 gateways with 4 sensors
- 1 admin user (admin@smartbus.demo)

## Schema creation and Supabase

For local SQLite, the application currently creates missing tables from SQLAlchemy metadata at startup. This is convenient for an isolated prototype database and is not a schema upgrade mechanism.

For a new, empty Supabase PostgreSQL project, apply [`supabase/migrations/20261121000000_initial_schema.sql`](../supabase/migrations/20261121000000_initial_schema.sql) using the Supabase SQL editor or `psql`, then configure the backend `DATABASE_URL`. This is a baseline schema file; it is not yet managed by Alembic and should only be applied once to an empty database. Future changes need reviewed forward migrations.

The browser does not connect directly to Supabase. It calls the FastAPI backend, which owns database access and authorization. Therefore no public Supabase table policies are needed for the current architecture; do not expose the database or service role key in frontend configuration.
