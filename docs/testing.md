# Testing and verification

## Backend

From `backend/`, run:

```powershell
.\venv\Scripts\python.exe -m pytest tests -q -p no:cacheprovider
```

The suite covers crowd band boundaries, freshness, public/admin APIs, admin login/authorization, device-key enforcement, event validation, idempotent delivery, negative EXIT rejection, and an ENTRY/EXIT-to-public-occupancy flow. It uses the configured local database engine; the verified run in this environment passed **36 tests**.

## Frontend

From `frontend/`, run:

```powershell
npm.cmd run build
```

The verified production build succeeded. Vite reports that the main JavaScript chunk exceeds 500 kB; route-level code splitting is a future optimization. There are no dedicated browser interaction or automated responsive-layout tests in this repository.

## Not verified

- Supabase connectivity and applying the baseline migration were not tested because no external database credentials were configured for this work.
- No physical sensor or gateway is connected.
- There is no WebSocket/realtime path; the public bus detail view polls REST occupancy.
- Concurrency safety relies on PostgreSQL row locking and has not been load-tested against PostgreSQL. SQLite ignores `FOR UPDATE`.
- No end-to-end browser automation or mobile-device check was run.
