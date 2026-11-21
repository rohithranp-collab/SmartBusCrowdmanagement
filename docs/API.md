# API overview

FastAPI publishes interactive OpenAPI documentation at `/docs` while the backend is running. All application routes use the `/api/v1` prefix.

## Health

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Process health and version |
| GET | `/ready` | Public | Database connectivity check |

## Public passenger API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/public/buses` | Paginated active bus list; supports `page`, `page_size`, `search` |
| GET | `/public/buses/{bus_id}` | Public bus details |
| GET | `/public/routes` | Paginated active route list |
| GET | `/public/routes/{route_id}` | Route and ordered stops |
| GET | `/public/stops` | Paginated active stop list; supports `search` |
| GET | `/public/stops/{stop_id}` | Public stop details |
| GET | `/public/occupancy` | Snapshots for active buses that have snapshots |
| GET | `/public/occupancy/{bus_id}` | Snapshot or an unavailable initial state |

Public responses omit administrative bus notes and sensor credentials. Occupancy is an estimate; freshness is calculated from server receipt time.

## Authentication and administration

`POST /auth/login` accepts `{ "email": "...", "password": "..." }` and returns a bearer token. Send it as `Authorization: Bearer <token>`. Protected `/admin/*` routes cover buses, routes, stops, route-stop mappings, bus assignments, gateways, sensors, occupancy history/snapshots, alerts, analytics, reconciliation, and audit logs. `POST /auth/register` requires an existing admin token.

Current credentials are checked against the database on every protected request. Disabled accounts are rejected immediately, and the current database role controls authorization.

## Device event API

`POST /device/events` requires `X-API-Key: <DEVICE_API_KEY>`. The proposed payload and limitations are documented in [sensor integration](sensor-integration.md). The backend validates the payload, records duplicate and anomalous events, and returns the current snapshot. A repeated event ID does not affect occupancy twice. An EXIT that would make the count negative is stored with status `rejected` and leaves the snapshot unchanged.

## Current scope

Responses use FastAPI validation errors for invalid input; list endpoints use `items`, `total`, `page`, `page_size`, and `total_pages`. Device authentication currently uses one configured shared key. There is no realtime/WebSocket endpoint, per-device credential model, or rate limiter.
