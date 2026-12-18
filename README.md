# MATTERX — Material Science & Transformation Intelligence Platform

**Understand every material. Discover what it can become.**

MATTERX is a full-stack scientific material intelligence platform built with **Next.js (App Router, TypeScript, Tailwind CSS, React Flow, Recharts)** and **FastAPI (Python, SQLAlchemy, Alembic, PostgreSQL / pgvector)**. It models material composition, physicochemical properties, scientific uncertainty, process taxonomy (`dissolution`, `degradation`, `decomposition`, `separation`, `recycling`, `transformation`), interactive pathway graphs, source attribution, safety classifications, deterministic/RAG research assistance, and image-upload scanner safeguards.

---

## Prerequisites

- **Node.js**: v20+ (verified on v22.17.0) and **npm** v10+
- **Python**: 3.12+
- **PostgreSQL 16 + pgvector** (recommended via Docker Compose), OR **SQLite** (built into Python 3.12 for local host development when PostgreSQL/Docker is not installed)
- **Docker & Docker Compose** (optional for containerized deployment)

---

## Project Structure

```text
MATTERX/
├── backend/                  # FastAPI REST API, SQLAlchemy models, Alembic migrations, seeds, RAG & tests
├── frontend/                 # Next.js App Router UI, design system, React Flow graphs, Playwright E2E
├── docs/                     # Architecture, DB schema, API, scientific data policy, safety policy, roadmap
├── infrastructure/           # Dockerfiles and PostgreSQL pgvector initialization scripts
├── docker-compose.yml        # Multi-service PostgreSQL + pgvector, backend, and frontend orchestration
├── .env.example              # Environment variable template (never commit real .env secrets)
└── README.md
```

---

## Environment Configuration

Copy `.env.example` to `.env` in the repository root and configure values as needed:

```powershell
Copy-Item .env.example .env
```

Key environment variables:
- `DATABASE_URL`: PostgreSQL URL (`postgresql+psycopg://matterx:matterx@localhost:5432/matterx`) or SQLite local fallback (`sqlite+pysqlite:///./matterx.db`).
- `MATTERX_SECRET_KEY`: Signing secret for JWT access tokens.
- `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`: Optional provider-independent LLM integration (`none` by default, enabling deterministic source-backed retrieval).
- `EMBEDDING_PROVIDER`, `EMBEDDING_MODEL`: Optional external embedding endpoint (`none` uses deterministic local vector hashing).
- `VISION_PROVIDER`, `VISION_API_KEY`, `VISION_MODEL`: Optional vision model for `/scanner` (`none` keeps visual screening disabled with clear unavailable UI + manual fallback).
- `LCA_COMMONS_API_KEY`, `CROSSREF_MAILTO`, `OPENALEX_API_KEY`: Optional external scientific metadata keys.
- `NEXT_PUBLIC_API_URL`: Backend URL consumed by Next.js (default `http://localhost:8000`).

---

## Local Setup & Launch Commands

### 1. Backend Setup (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

# Run Alembic database migrations (uses DATABASE_URL or local SQLite fallback backend/matterx.db)
.\.venv\Scripts\alembic.exe upgrade head

# Seed 11 categories, 35 curated materials, 19 transformation routes, and verified sources
.\.venv\Scripts\python.exe -m app.db.seed_loader

# Start FastAPI server (OpenAPI docs available at http://localhost:8000/docs)
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend Setup (New Terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 3. Docker Compose Setup (PostgreSQL + pgvector + Backend + Frontend)

```bash
cp .env.example .env
docker compose up --build
```

---

## Running Tests & Quality Checks

### Backend Tests & Linting

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
.\.venv\Scripts\ruff.exe check app tests
```

### Frontend Checks & Playwright E2E

```powershell
cd frontend
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

---

## Demo Researcher Account

A non-privileged demo researcher account is seeded for testing authenticated dashboard features (`/dashboard`, saving materials, saving routes, search history):
- **Email**: `researcher@matterx.science`
- **Password**: `MatterxDemo2026!`

You may also register any new account at `/dashboard` or via `POST /api/v1/auth/register`.

---

## Troubleshooting

- **PostgreSQL not installed locally**: Ensure `DATABASE_URL` is commented out or set to `sqlite+pysqlite:///./matterx.db` in `.env` so SQLAlchemy and Alembic use local SQLite cleanly.
- **Port 3000 or 8000 already in use**: Stop conflicting local servers or adjust `--port` and `NEXT_PUBLIC_API_URL` accordingly.
- **Research Assistant shows "Deterministic Retrieval"**: This is expected whenever `LLM_PROVIDER=none`. MATTERX never fakes LLM output and transparently returns retrieved database evidence and citations.
- **Material Scanner shows "Vision Provider Unavailable"**: Expected whenever `VISION_PROVIDER=none`. Image upload validation and preview still run; use manual lookup to explore materials.
