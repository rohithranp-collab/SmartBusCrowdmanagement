# Project decisions

- **SQLite locally, PostgreSQL for shared use:** This keeps the prototype runnable without Docker or a managed account. The current checked-in SQL file is a one-time PostgreSQL baseline, while startup metadata creation is only a local convenience.
- **Backend-mediated Supabase access:** The browser has no database credentials. FastAPI keeps device and administrator operations behind server-side authorization.
- **Custom administrator JWTs for this prototype:** Admin accounts are stored in the local application database. Each protected call reloads the enabled account and current role. Supabase Auth integration remains future work.
- **Shared device key for the proposed sensor contract:** The single configured key makes local gateway integration testable. Per-gateway credentials, rotation, and rate limiting are needed before public deployment.
- **REST polling instead of realtime:** Passenger occupancy remains available through the public REST API. The bus detail page polls every 15 seconds, while realtime infrastructure is deferred.
- **Rejected anomalous exits:** When an EXIT quantity exceeds the current estimate, the event is preserved as rejected and occupancy is not silently clamped. Administrators can review and reconcile without deleting history.
- **Clearly labelled demo records:** Seed buses/routes/stops are prefixed as demo data. Demo coordinates are illustrative and must not be read as live fleet locations.
