# Testing and verification

## Backend

From `backend/`, run:

```powershell
$env:DATABASE_URL = 'sqlite+aiosqlite:///:memory:'
.\venv\Scripts\python.exe -m pytest tests -q -p no:cacheprovider
```

The suite covers crowd band boundaries, freshness, public/admin APIs, admin login/authorization, device-key enforcement, event validation, idempotent delivery, negative EXIT rejection, bus creation, gateway association, heartbeat status, reassignment, disconnection, gateway-scoped occupancy history, and serial parser/backend failure behavior. The verified run used isolated in-memory SQLite and passed **51 tests**.

## Frontend

From `frontend/`, run:

```powershell
npm.cmd run build
```

The verified production build succeeded. Vite reports that the main JavaScript chunk exceeds 500 kB; route-level code splitting is a future optimization. There are no dedicated browser interaction or automated responsive-layout tests in this repository.

## Not verified

- A remote PostgreSQL GTFS import attempt stopped with a disk-space error during shape insertion. A subsequent read-only catalog query through the current backend connection did not find GTFS tables, so remote migration/import state and target remain unverified. Do not retry until the target and available storage are confirmed.
- The GTFS frontend production build could not be completed in this environment: Vite/esbuild was denied access to the project ancestor while loading `vite.config.js`. Backend Python files passed `py_compile`, and the new metadata tables were created in an in-memory SQLite schema check.
- No physical sensor, USB serial port, or local receiver was tested with real hardware. Serial and HTTP behavior in automated tests is mocked.
- The local SQLite database contains the imported, attributed GTFS feed. Bus, sensor, occupancy, and administrator tables remain empty. The exact-ID legacy cleanup tool was not run.
- There is no WebSocket/realtime path; the public bus detail view polls REST occupancy.
- Concurrency safety relies on PostgreSQL row locking and has not been load-tested against PostgreSQL. SQLite ignores `FOR UPDATE`.
- No end-to-end browser automation or mobile-device check was run.
