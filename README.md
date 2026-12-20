# MATTERX — Material Science & Transformation Intelligence Platform

**Understand every material. Discover what it can become.**

[![Next.js](https://img.shields.io/badge/Next.js-15%20(App%20Router)-000000.svg)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6.svg)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688.svg)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB.svg)](https://www.python.org/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0%20%2B%20Alembic-D71F00.svg)](https://www.sqlalchemy.org/)
[![Database](https://img.shields.io/badge/Database-SQLite%20%7C%20PostgreSQL%20%2B%20pgvector-336791.svg)](https://github.com/pgvector/pgvector)
[![License Indicator](https://img.shields.io/badge/License-Unpublished%20%2F%20Private%20Repo-lightgrey.svg)](#contributing--license)

MATTERX is a full-stack **Material Science & Transformation Intelligence Platform** built with **Next.js 15 (React 19, TypeScript, Tailwind CSS, React Flow, Recharts)** and **Python / FastAPI (SQLAlchemy 2.0, Alembic, SQLite runtime, PostgreSQL 16 + `pgvector` schema)**. It helps researchers, students, and process engineers explore material compositions, physicochemical properties, scientific uncertainty, multi-pathway transformations, source-attributed life-cycle evidence, and safety boundaries without fabricated yields or misleading recycling claims.

---

## Why MATTERX? (Real-World Problem & Approach)

Materials-recovery and sustainability tooling often suffers from three technical flaws:
1. **Conflated Process Terminology:** Physical sorting, polymer dissolution, environmental degradation, chemical decomposition, and closed-loop recycling are frequently mixed together despite radically different chemistry and industrial requirements.
2. **Fabricated Quantitative Claims:** Many datasets invent recovery yields or carbon savings without citing experimental scope, feedstock purity, or uncertainty.
3. **Uncontrolled Chemical Guidance:** Generic AI assistants can output hazardous instructions for acid leaching of batteries/e-waste, PVC open burning, or incompatible reagent mixtures.

MATTERX addresses this through a **normalized relational + vector data model** (`25` ORM tables), **strict process taxonomy** (`6` categories), **explicit epistemic and quantitative boundaries** (`is_verified_quantitative`, `composition_completeness`, `evidence_basis`), and **intent-aware safety filtering** across deterministic and LLM-backed paths.

---

## Core Features Overview

| Module | Route / Surface | Implemented Capabilities |
|---|---|---|
| **Material Explorer** | `/explorer` | Paginated search, filtering, and sorting across **11 categories**, **35 curated materials**, and **90 aliases** (name, formula, CAS number, IUPAC/trade names, resin codes) |
| **Material Scientific Dossiers** | `/materials/[slug]` | Multi-tab dossiers showing composition completeness, **60 properties** with uncertainty bounds, **46 hazards**, **37 safety controls**, qualitative vs. **11 verified quantitative LCI metrics** (`6` core materials), and **23 cited sources** (`124` evidence links) |
| **Transformation Pathway Graphs** | `/transformations` | Interactive **React Flow (`@xyflow/react`)** graphs for **28 transformation routes** across **24 routed materials** and **19 downstream products** (`11` specialty materials such as `mild-steel` remain intentionally unrouted), separated strictly across `dissolution`, `degradation`, `decomposition`, `separation`, `recycling`, and `transformation` |
| **Side-by-Side Route Comparison** | `/compare` | Compare **2–4** transformation pathways across process category, maturity (`illustrative_pathway` vs. `experimentally_documented` / `industrially_practiced`), scale suitability, energy notes, LCI observations, and engineering controls |
| **Research Assistant & Safety Gate** | `/assistant` | Source-grounded Q&A over **63 `KnowledgeChunk` passages** (`128`-dim L2-normalized vectors) with intent-aware hazardous-process blocking (`safety_service.py`) and output enforcement (`enforce_output_safety()`); falls back transparently to `"Deterministic Retrieval"` when no LLM key is configured |
| **Material Scanner** | `/scanner` | Streaming **`8 MB`** size limit (`413`), early MIME pre-check & Pillow header verification (`422`), **`20,000,000`-pixel** decompression-bomb guard (`422`), and explicit epistemic warning that photos cannot determine polymer additives or alloy composition; reports unavailable cleanly when `VISION_PROVIDER=none` |
| **Researcher Workspace & Auth** | `/dashboard` | Same-origin Next.js `/api/v1/*` proxy rewrite, `HttpOnly` + `SameSite=Lax` cookies, `X-CSRF-Token`, rotating `UserSession` refresh tokens with reuse-family revocation, `RevokedToken` `jti` blocklisting, saved materials/routes, and search history |

---

## System Architecture & Technology Stack

```mermaid
flowchart TD
    subgraph Frontend["Next.js 15 App Router UI (React 19 + TypeScript)"]
        Pages["Pages: Home, Explorer, Dossiers, Transformations, Compare, Assistant, Scanner, Dashboard"]
        Viz["React Flow (@xyflow/react) & Recharts"]
        SecurityHeaders["CSP, X-Frame-Options: DENY, Same-Origin /api/v1/* Rewrite"]
        Pages --> Viz
        Pages --> SecurityHeaders
    end

    subgraph Backend["Python / FastAPI Backend (35 Route Handlers under /api/v1)"]
        AuthSec["Cookie + CSRF Auth, Rotating Sessions, JTI Blocklist, Rate Limiter"]
        Domain["Material, Route, Comparison & Dashboard Services"]
        Safety["Intent-Aware Safety Classifier & Output Enforcement"]
        RAG["Hybrid Vector + Keyword RAG (128-dim L2 Embeddings)"]
        Scanner["Streaming Upload & Pillow Decompression-Bomb Guard"]
    end

    subgraph DataLayer["SQLAlchemy 2.0 + Alembic (25 ORM Tables)"]
        SQLite[("SQLite Runtime (Local Dev, Pytest & Playwright E2E)")]
        PG[("PostgreSQL 16 + pgvector (VECTOR(128) HNSW Schema & CI)")]
    end

    subgraph OptionalExternal["Optional / Policy-Gated External Integrations"]
        PubChem["NCBI PubChem PUG REST (Rate-limited, Keyless)"]
        Literature["Crossref / OpenAlex (Optional Metadata)"]
        OptAI["LLM / Embedding / Vision Providers (default: none)"]
        OptSMTP["SMTP Relay (default: unconfigured)"]
    end

    Frontend -->|Same-Origin HttpOnly Cookies + X-CSRF-Token| AuthSec
    AuthSec --> Domain
    Domain --> Safety
    Domain --> RAG
    AuthSec --> Scanner
    Domain --> DataLayer
    RAG --> DataLayer
    Domain -.-> PubChem
    Domain -.-> Literature
    RAG -.-> OptAI
    Scanner -.-> OptAI
    AuthSec -.-> OptSMTP
```

### Technology Stack

- **Frontend:** Next.js `15` (`App Router`), React `19`, TypeScript `5.8`, Tailwind CSS `3.4`, React Flow (`@xyflow/react`), Recharts, Lucide React, Playwright (`@playwright/test`).
- **Backend:** Python `3.12+`, FastAPI `0.115`, Pydantic Settings `2.9`, SQLAlchemy `2.0`, Alembic `1.15`, Pillow `11.2`, PyJWT `2.10`, `psycopg[binary]` `3.2`, `pgvector` `0.4`, Uvicorn `0.34`, Ruff `0.11`, Pytest `8.3`.
- **Database & Vector Strategy (SQLite Runtime vs. PostgreSQL/pgvector Schema):**
  - **SQLite (Verified Local Runtime & Test Execution):** Zero-dependency local database (`backend/matterx.db`) using `JSON` variant storage (`Vector(128).with_variant(JSON(), "sqlite")`) so full API, Alembic migrations, RAG retrieval, and Playwright E2E run out of the box.
  - **PostgreSQL 16 + `pgvector` (Offline-Verified Schema + CI Pipeline):** Migration `0002_pgvector_and_auth_sessions` provisions `CREATE EXTENSION IF NOT EXISTS vector`, native `VECTOR(128)` embeddings, JSON-to-vector backfill SQL, and an HNSW cosine index (`ix_knowledge_chunks_embedding_hnsw`, `m=16`, `ef_construction=64`). **Verified locally offline** via SQLAlchemy PostgreSQL dialect compilation tests (`vector <=> ...`) and `alembic upgrade head --sql`, and configured in `docker-compose.yml` + `.github/workflows/ci.yml` (`pgvector/pgvector:pg16`); live Docker/PostgreSQL container runtime was not executed locally where Docker/Postgres is absent.

---

## Repository Structure & Documentation

```text
MATTERX/
├── .github/workflows/ci.yml   # GitHub Actions CI: Ruff, Pytest, pgvector migration job, TS, ESLint, Build, Playwright E2E, Hygiene
├── .dockerignore              # Excludes .venv, node_modules, local DBs, .env, and build caches from Docker contexts
├── .env.example               # Placeholder environment variable template (never commit real .env secrets)
├── .gitattributes             # Cross-platform LF/CRLF line-ending normalization
├── backend/
│   ├── alembic/versions/      # 0001_initial_schema.py & 0002_pgvector_and_auth_sessions.py
│   ├── app/
│   │   ├── api/v1/            # 10 REST router modules (health, auth, materials, categories, processes, routes, research, scanner, sources, dashboard)
│   │   ├── core/              # Settings validation, SQLAlchemy DB setup, PBKDF2/JWT/CSRF security, sliding-window rate limiter
│   │   ├── db/                # Idempotent seed_loader.py + 35 materials & 28 routes datasets
│   │   ├── models/            # 25 normalized SQLAlchemy 2.0 ORM tables
│   │   ├── schemas/           # Pydantic v2 request/response contracts
│   │   └── services/          # Material, transformation, safety gate, embedding/RAG, scanner, email & external adapters
│   ├── tests/                 # 9 Pytest suites (71 tests covering models, APIs, safety, pgvector DDL, auth sessions & hardening)
│   ├── pyproject.toml         # Pytest & Ruff configuration
│   └── requirements.txt       # Pinned Python dependencies
├── frontend/
│   ├── public/                # Static web assets (favicon.svg)
│   ├── src/                   # Next.js App Router pages, React Flow graphs, Recharts, AuthProvider, design system
│   ├── tests/e2e/             # Playwright end-to-end suite (7 scenarios across desktop & mobile viewports)
│   ├── next.config.ts         # Same-origin /api/v1/* rewrites & strict security headers (CSP, DENY, nosniff)
│   └── package.json           # Frontend scripts (dev, build, start, lint, typecheck, test:e2e)
├── docs/                      # Architecture, API, schema, security, safety, scientific data policy, deployment & audit docs
├── infrastructure/            # backend.Dockerfile, frontend.Dockerfile, postgres/init.sql
├── docker-compose.yml         # Multi-service PostgreSQL 16 + pgvector, backend, and frontend orchestration
└── README.md
```

### Technical Documentation Index
- [Architecture Overview](docs/ARCHITECTURE.md)
- [REST API Reference (`/api/v1`)](docs/API.md)
- [Database Schema (25 Tables & `pgvector`)](docs/DATABASE_SCHEMA.md)
- [Safety & Reliability Policy](docs/SAFETY_POLICY.md)
- [Scientific Data Policy & Adapter Licensing](docs/SCIENTIFIC_DATA_POLICY.md)
- [Security & Hardening Guide](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Production Readiness Checklist](docs/PRODUCTION_CHECKLIST.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Independent Technical Audit & CV Evidence](docs/FINAL_PROJECT_AUDIT.md)

---

## Prerequisites

- **Node.js:** `v20+` (verified on `v22.17.0`) and **npm** `v10+`
- **Python:** `3.12+` (verified on `3.12.10`)
- **Database:** Local **SQLite** (built into Python 3.12 for zero-setup local dev & testing), OR **PostgreSQL 16 + `pgvector`** (via Docker Compose or managed Postgres)
- **Docker & Docker Compose:** Optional, for containerized PostgreSQL + backend + frontend runs

---

## Environment Configuration (Placeholders Only)

Copy `.env.example` to `.env` before customizing configuration (never commit real `.env` files):

```powershell
Copy-Item .env.example .env
```

| Variable Group | Variables | Default / Placeholder | Behavior & Notes |
|---|---|---|---|
| **Runtime & CORS** | `MATTERX_ENV`, `MATTERX_LOG_LEVEL`, `MATTERX_CORS_ORIGINS` | `development`, `INFO`, `http://localhost:3000,http://127.0.0.1:3000` | In `production`, CORS origins must be explicit `https://` origins |
| **Auth & Secrets** | `MATTERX_SECRET_KEY`, `MATTERX_ACCESS_TOKEN_EXPIRE_MINUTES`, `MATTERX_REFRESH_TOKEN_EXPIRE_DAYS`, `MATTERX_COOKIE_SAMESITE`, `MATTERX_APP_BASE_URL` | `<generate-64-char-random-hex-secret>`, `30`, `14`, `lax`, `http://localhost:3000` | **Mandatory in production** (`>= 32` chars, high entropy); startup aborts on placeholders |
| **Demo Account** | `MATTERX_ENABLE_DEMO_ACCOUNT`, `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` | `true` (dev), **`false` (prod)** | Disabled automatically in `production`; no password is ever embedded in JS bundles |
| **Database** | `DATABASE_URL` / `MATTERX_DATABASE_URL` | `sqlite+pysqlite:///./matterx.db` or `postgresql+psycopg://<user>:<password>@localhost:5432/matterx` | Automatically normalizes `postgres://` and `postgresql://` to `postgresql+psycopg://` |
| **Rate Limiting & Proxy** | `MATTERX_RATE_LIMIT_*`, `MATTERX_TRUST_PROXY_HEADERS`, `MATTERX_TRUSTED_PROXIES`, `REDIS_URL` | `true`, `false`, `127.0.0.1,::1`, empty | Sliding-window limits on auth, `research`, `scanner`. In-memory per worker; `REDIS_URL` reserved for future multi-worker scaling |
| **Scanner Upload Guards** | `SCANNER_MAX_UPLOAD_MB`, `SCANNER_MAX_IMAGE_PIXELS` | `8`, `20000000` | Enforces `413` byte cap and `422` pixel-bomb protection |
| **Optional AI / Vision** | `LLM_PROVIDER`, `LLM_API_KEY`, `EMBEDDING_PROVIDER`, `EMBEDDING_API_KEY`, `VISION_PROVIDER`, `VISION_API_KEY` | `none` / empty | **Unconfigured by default.** App runs deterministic RAG & explicitly displays vision-unavailable state |
| **Optional SMTP Email** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_USE_TLS` | empty / `<smtp-user>` / `<smtp-password>` | **Unconfigured by default.** Tokens are created & testable internally; outbound mail requires SMTP |
| **Optional Scientific APIs** | `PUBCHEM_ENABLED`, `CROSSREF_MAILTO`, `OPENALEX_API_KEY`, `LCA_COMMONS_API_KEY` | `true` / empty | PubChem is keyless (rate-limited); Federal LCA Commons requires `api.data.gov` key; NIMS PoLyInfo & MatWeb scraping remain policy-disabled |
| **Frontend Proxy** | `NEXT_PUBLIC_API_URL`, `BACKEND_INTERNAL_URL`, `NEXT_PUBLIC_USE_DIRECT_API` | `http://localhost:8000`, `http://127.0.0.1:8000`, `false` | Next.js rewrites `/api/v1/*` to `BACKEND_INTERNAL_URL` for same-origin `HttpOnly` cookies |

See [docs/SECURITY.md](docs/SECURITY.md) for complete security architecture details.

---

## Installation & Running Instructions

### 1. Backend Setup (Local SQLite Runtime — Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

# Run Alembic migrations (defaults to local SQLite backend/matterx.db unless DATABASE_URL is set)
.\.venv\Scripts\alembic.exe upgrade head

# Seed 11 categories, 35 materials, 28 routes (24 routed materials), 19 products, 23 sources, and 63 knowledge chunks
.\.venv\Scripts\python.exe -m app.db.seed_loader

# Start FastAPI server (OpenAPI docs at http://localhost:8000/docs)
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend Setup (New Terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 3. Docker Compose Setup (PostgreSQL 16 + `pgvector` + Backend + Frontend)

For environments with Docker installed:

```bash
cp .env.example .env
# Edit .env: set strong MATTERX_SECRET_KEY, POSTGRES_PASSWORD, MATTERX_ENV=production,
# MATTERX_CORS_ORIGINS, NEXT_PUBLIC_API_URL, and set demo account flags to false.
docker compose up --build
```

---

## Testing & Quality Verification Commands

### Backend Lint, Tests & Offline PostgreSQL Migration Check

```powershell
cd backend

# Lint backend source and tests
.\.venv\Scripts\ruff.exe check app tests

# Run Pytest suite (71 tests using isolated SQLite test DBs + SQLAlchemy pgvector compilation & Alembic backfill)
.\.venv\Scripts\pytest.exe -v

# Verify PostgreSQL 16 + pgvector DDL generation offline (no running Postgres instance required)
$env:DATABASE_URL="postgresql+psycopg://user:pass@localhost:5432/matterx"
.\.venv\Scripts\alembic.exe upgrade head --sql
```

### Frontend TypeScript, ESLint, Build & Playwright E2E

```powershell
cd frontend
npm run typecheck
npm run lint
npm run build

# Requires backend running on :8000 and frontend running on 127.0.0.1:3000
npm run test:e2e
```

### Continuous Integration (`.github/workflows/ci.yml`)
GitHub Actions defines three automated jobs triggered on `main`:
1. **`backend`:** Provisions a live `pgvector/pgvector:pg16` service container, runs `ruff check`, runs `pytest -v`, runs `alembic upgrade head`, seeds the catalog, and verifies non-null `pgvector` embeddings in PostgreSQL.
2. **`frontend-and-e2e`:** Runs `npm run typecheck`, `npm run lint`, `npm run build`, installs Playwright Chromium, boots Uvicorn + `next start`, and runs `npx playwright test`.
3. **`repository-hygiene`:** Verifies `.env`, local `.db` files, and private keys are not tracked and scans source trees for leaked key patterns.

---

## Visual Preview Note

- No static UI screenshots are committed to this repository at present (static assets currently include `frontend/public/favicon.svg`); none have been simulated. Live UI flows across desktop and `390x844` mobile viewports are covered by [frontend/tests/e2e/matterx.spec.ts](frontend/tests/e2e/matterx.spec.ts) and local runtime verification.

---

## AI-Assisted Development Disclosure

AI coding agents, primarily Antigravity, generated much of the implementation. My contributions included product planning, requirements, technical specifications, architectural direction, development coordination, testing, debugging, code review and functionality verification.

All claims, test results, migrations, and security controls documented in this repository were verified directly against the local codebase and test suite.

---

## Current Development Status & Known Limitations

MATTERX is a **locally verified, feature-complete engineering baseline (pre-deployment)**, not yet hosted in public production:

- **Verified Locally:** Ruff (`0` issues), Pytest (`71` passed on SQLite + offline PostgreSQL dialect/Alembic checks), `alembic upgrade head --sql` (`CREATE EXTENSION vector`, `VECTOR(128)`, HNSW index), TypeScript (`0` errors), ESLint (`0` errors/warnings), Next.js production build, and Playwright E2E (`7` passed against live local Uvicorn + Next.js servers).
- **Unconfigured / Unverified Integrations (Explicitly Not Claimed Operational):**
  - **External AI / Vision (`LLM_PROVIDER=none`, `EMBEDDING_PROVIDER=none`, `VISION_PROVIDER=none`):** Deterministic retrieval and honest vision-unavailable states are active until external provider keys are supplied.
  - **Outbound Email (`SMTP_*`):** Verification and password-reset token creation/consumption are implemented and tested; outbound mail delivery requires configured SMTP credentials.
  - **Live Docker / Managed PostgreSQL Runtime:** `pgvector` HNSW SQL compilation and DDL generation are verified offline and configured in CI, while live container execution was not run locally because Docker/PostgreSQL is not installed on this workstation.
  - **Multi-Worker Rate Limiting:** Built-in `InMemorySlidingWindowLimiter` is single-process (`--workers 1`); multi-worker deployments require Redis or reverse-proxy rate limiting.
  - **External Dataset Licensing & Coverage:** `11` of `35` curated materials intentionally remain unrouted and non-core records retain qualitative observations where verified LCI figures are unavailable; automated scraping of NIMS PoLyInfo and MatWeb remains policy-disabled.

---

## Contributing & License

- **Contributions:** Keep scientific honesty rules intact (no fabricated yields, no unverified quantitative claims, explicit process boundaries), run `ruff`, `pytest`, `tsc --noEmit`, `eslint`, and `next build` before opening a PR, and never commit `.env` files or local `.db` files.
- **License:** No universal open-source `LICENSE` file has been published at the repository root yet (`frontend/package.json` is marked `"private": true`). All rights remain reserved by the author unless an explicit license is added.
