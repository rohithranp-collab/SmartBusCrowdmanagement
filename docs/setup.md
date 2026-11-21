# Setup Guide (Windows)

## Prerequisites

1. **Python 3.11+** — Download from [python.org](https://www.python.org/downloads/)
2. **Node.js 18+** — Download from [nodejs.org](https://nodejs.org/)
3. **Git** — Download from [git-scm.com](https://git-scm.com/)

## Backend Setup

### 1. Create Virtual Environment
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 2. Install Dependencies
```powershell
pip install -r requirements.txt
```

If you encounter build errors (missing Rust/C compiler for some packages), try:
```powershell
pip install --only-binary :all: -r requirements.txt
```

### 3. Configure Environment
```powershell
copy .env.example .env
```
The checked-in example defaults to SQLite and works for local development without external services. Replace the placeholder JWT and device keys with random values before use, including local demos.

### 4. Seed Demo Data
```powershell
python seed.py
```

Seeding adds clearly labelled demo buses/routes/stops and the documented demo admin credentials. To create only your own first administrator without adding demo transport records, run:

```powershell
python create_admin.py
```

The command prompts for an email, display name, and password without echoing the password. After creating the first account, sign in at `http://localhost:5173/admin/login`. Existing administrators can create additional administrator accounts from the protected API.

Alternatively, in a local `APP_ENV=development` setup, use **Create the initial admin account** from the admin login page. This one-time signup is disabled outside development/test environments and closes automatically after the first admin is created.

### 5. Run the Server
```powershell
uvicorn app.main:app --reload --port 8000
```

The API is now available at `http://localhost:8000`. Visit `http://localhost:8000/docs` for Swagger UI.

## Frontend Setup

### 1. Install Dependencies
```powershell
cd frontend
npm install
```

### 2. Configure Environment
```powershell
copy .env.example .env
```

### 3. Run Dev Server
```powershell
npm run dev
```

The frontend is available at `http://localhost:5173`.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `pip install` fails with build errors | Use `--only-binary :all:` flag |
| Python version too old | Ensure Python 3.11+ is installed |
| Port 8000 in use | Change `APP_PORT` in `.env` |
| Port 5173 in use | Vite will auto-select next available port |
| CORS errors | Ensure `CORS_ORIGINS` in backend `.env` includes frontend URL |
| "Module not found" in Python | Ensure venv is activated and you're in the `backend/` directory |

## Using Supabase (Optional)

For PostgreSQL instead of SQLite, create a new Supabase project and apply the baseline schema in `supabase/migrations/20261121000000_initial_schema.sql` to its empty database. The baseline is a one-time schema creation script, not a repeatable migration runner.

1. Create a project at [supabase.com](https://supabase.com)
2. Get the connection string from Settings → Database
3. Update `DATABASE_URL` in `backend/.env`:
   ```
   DATABASE_URL=postgresql+asyncpg://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres
   ```
4. Set the backend `DATABASE_URL` to the connection string. The backend will create missing tables at startup; use the checked-in baseline schema for a new Supabase database and reviewed migrations for future schema changes.
