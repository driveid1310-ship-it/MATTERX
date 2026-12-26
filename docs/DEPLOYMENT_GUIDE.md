# MATTERX Production Deployment Guide

## 1. Hosting Architecture Comparison

| Component | Recommended Option | Alternative 1 (All-in-One PaaS) | Alternative 2 (Single VPS + Docker Compose) |
| :--- | :--- | :--- | :--- |
| **Frontend (Next.js 15)** | **Vercel** (Hobby `$0` non-commercial portfolio; Pro `$20/mo/seat` commercial) | **Railway** (container via `frontend.Dockerfile`) | **Docker Compose** on Ubuntu VPS behind Caddy / Nginx TLS |
| **Backend (FastAPI)** | **Render Web Service** (Free `$0` sleeps after 15 min idle; Starter `$7/mo` always-on, 512 MB RAM, 0.5 CPU) | **Railway** (Hobby `$5/mo` credit + metered usage; typically `$10–$30/mo` with DB) | **Docker Compose** (`backend.Dockerfile`) |
| **Database (PostgreSQL 16 + pgvector)** | **Neon Serverless Postgres** (Free `$0` w/ 1 GB & compute caps; Launch pay-as-you-go `~$0.106/CU-hr` + `$0.35/GB-mo`) | **Railway Managed Postgres** | **Docker `pgvector/pgvector:pg16`** with persistent volume `matterx_pgdata` |
| **HTTPS & Custom Domains** | Automatic TLS on both Vercel and Render custom domains | Automatic TLS via Railway edge | Automated Let's Encrypt TLS via Caddy or Nginx + Certbot |

### Recommended Architecture: Vercel (Frontend) + Render (FastAPI Backend) + Neon (PostgreSQL 16 + pgvector)

**Why this fits MATTERX:**
1. **Zero-ops TLS & CDN**: Vercel provides global edge caching, automatic HTTPS, and custom domains for the Next.js frontend.
2. **PostgreSQL 16 + `pgvector` Ready**: Neon supports `pgvector` natively, scales compute to zero on low-traffic portfolios, and stays `$0` on Free tier (with compute/storage caps) or low pay-as-you-go on Launch (`$0.35/GB-month` + active compute).
3. **Predictable Always-On Python API**: Render builds [backend.Dockerfile](../infrastructure/backend.Dockerfile) directly with `psycopg3` and Pillow; choosing Render Starter (`$7/month`) avoids the 15-minute cold-start sleep of Render Free (`$0/month`).
4. **Honest Trade-Offs**:
   - **Free-tier portfolio cost**: **`$0/month`** (Vercel Hobby + Render Free + Neon Free), with Render spinning down after 15 minutes of inactivity (~30–50s cold start) and Vercel Hobby restricted to non-commercial use.
   - **Always-on production-grade hobby cost**: **`~$7–$15/month`** (Render Starter `$7/mo` + Vercel Hobby `$0` non-commercial + Neon Free/low Launch), or **`~$27+/month`** for commercial projects (adding Vercel Pro `$20/mo`).
   - *Note*: Pricing verified from public vendor documentation; confirm current limits before provisioning.

---

## 2. Environment Variables Matrix

### Backend Runtime Variables
| Variable | Required in Prod | Value / Guidance |
| :--- | :--- | :--- |
| `MATTERX_ENV` | **Yes** | `production` |
| `MATTERX_SECRET_KEY` | **Yes** | Unique random secret `>= 32` chars (`openssl rand -hex 32`); startup fails if missing/placeholder |
| `DATABASE_URL` or `MATTERX_DATABASE_URL` | **Yes** | PostgreSQL connection string (`postgres://` and `postgresql://` auto-normalize to `postgresql+psycopg://`) |
| `MATTERX_CORS_ORIGINS` | **Yes** | Exact frontend origin(s), e.g. `https://matterx.example.com` (never `*`) |
| `MATTERX_ENABLE_DEMO_ACCOUNT` | Recommended | `false` (disabled by default in production) |
| `MATTERX_TRUST_PROXY_HEADERS` | Platform-dependent | `true` behind Render/Vercel/Nginx reverse proxy if `MATTERX_TRUSTED_PROXIES` matches proxy IPs; otherwise `false` |
| `MATTERX_TRUSTED_PROXIES` | If proxy enabled | Comma-separated proxy IPs (`127.0.0.1,::1` default) |
| `MATTERX_RATE_LIMIT_ENABLED` | Recommended | `true` (`LOGIN_MAX=10`, `REGISTER_MAX=5`, `RESEARCH_MAX=20`, `SCANNER_MAX=10` per `60s`) |
| `SCANNER_MAX_UPLOAD_MB` | Optional | `8` (default, HTTP `413` above cap) |
| `SCANNER_MAX_IMAGE_PIXELS` | Optional | `20000000` (decompression-bomb guard, HTTP `422` above cap) |
| `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL` | Optional | `none` (deterministic fallback) or `openai_compatible` / `ollama` |
| `EMBEDDING_PROVIDER`, `EMBEDDING_API_KEY`, `EMBEDDING_MODEL` | Optional | `none` (deterministic `lexical_hash_v1`) or external endpoint |
| `VISION_PROVIDER`, `VISION_API_KEY`, `VISION_MODEL` | Optional | `none` (unavailable state) or `openai_compatible` |
| `PUBCHEM_ENABLED`, `CROSSREF_MAILTO`, `OPENALEX_API_KEY`, `LCA_COMMONS_API_KEY` | Optional | External adapter configuration |

### Frontend Build-Time Variables (Evaluated During `npm run build` / Docker `ARG`)
| Variable | Required in Prod | Value / Guidance |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | **Yes** | Public HTTPS backend origin (e.g. `https://api.matterx.example.com`) baked into browser bundle & CSP `connect-src` |
| `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` | **Yes** | `false` in production (hides demo sign-in UI completely) |

### Docker Compose Database Variables (Self-Hosted PostgreSQL)
| Variable | Required in Prod | Value / Guidance |
| :--- | :--- | :--- |
| `POSTGRES_USER` | **Yes** | Non-default DB username |
| `POSTGRES_PASSWORD` | **Yes** | Strong unique password (replace `matterx` default!) |
| `POSTGRES_DB` | **Yes** | `matterx` |

---

## 3. Exact Production Deployment Sequence (Vercel + Render + Neon)

1. **Provision PostgreSQL 16 + `pgvector` (Neon / Managed Postgres)**:
   - Create a PostgreSQL 16 database and copy the pooled/direct TLS connection string (`sslmode=require`).
   - Alembic migration `0002_pgvector_and_auth_sessions` runs `CREATE EXTENSION IF NOT EXISTS vector`, adds `knowledge_chunks.embedding` (`VECTOR(128)`), creates the HNSW cosine index `ix_knowledge_chunks_embedding_hnsw`, and backfills existing chunk embeddings automatically.
2. **Deploy Backend (Render Web Service using [backend.Dockerfile](../infrastructure/backend.Dockerfile))**:
   - Set **Root Directory** to repo root (or Docker context `.` with Dockerfile path `infrastructure/backend.Dockerfile`).
   - Configure all Backend Runtime environment variables above (`MATTERX_ENV=production`, strong `MATTERX_SECRET_KEY`, `DATABASE_URL`, `MATTERX_CORS_ORIGINS=https://<your-frontend-domain>`, `MATTERX_ENABLE_DEMO_ACCOUNT=false`).
   - Keep `--workers 1` initially while using the built-in in-memory rate limiter (or enforce rate limits at Cloudflare/Render/Redis before raising worker count).
   - Configure Health Check Path: `/api/v1/health` (returns `200` when Postgres is up, `503` if disconnected).
   - On startup, [backend.Dockerfile](../infrastructure/backend.Dockerfile) runs `alembic upgrade head`, `python -m app.db.seed_loader` (idempotent), and `uvicorn app.main:app --host 0.0.0.0 --port 8000 --no-server-header`.
   - *Multi-instance note*: If deploying multiple backend replicas, move `alembic upgrade head && python -m app.db.seed_loader` to a single Pre-Deploy / Release Command so replicas do not race on initial seed insertion.
3. **Deploy Frontend (Vercel)**:
   - Import the GitHub repository and set **Root Directory** to `frontend`.
   - Set Build-Time Environment Variables:
     - `NEXT_PUBLIC_API_URL=https://<your-backend-domain>`
     - `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false`
   - Deploy and copy the resulting `https://<your-frontend-domain>` URL.
4. **Lock CORS & Verify**:
   - Ensure backend `MATTERX_CORS_ORIGINS` matches the exact `https://` frontend origin (plus custom domain if configured) with no trailing slash.
   - Verify `/api/v1/health` returns `200`, `database_dialect: "postgresql"`, `demo_login_enabled: false`, and test search, graphs, comparison, safety filter, scanner, and registration end-to-end.

---

## 4. Docker-Enabled Production-Like Verification Commands

Because Docker is not installed on the current development host, run these exact commands on a Docker-enabled machine before production rollout:

```bash
# 1. Create production-like .env
cp .env.example .env
# Edit .env:
#   MATTERX_ENV=production
#   MATTERX_SECRET_KEY=$(openssl rand -hex 32)
#   POSTGRES_PASSWORD=<strong-random-password>
#   MATTERX_ENABLE_DEMO_ACCOUNT=false
#   NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false
#   MATTERX_CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
#   NEXT_PUBLIC_API_URL=http://localhost:8000

# 2. Build and start PostgreSQL 16 + pgvector, Backend, and Frontend
docker compose up --build -d

# 3. Inspect container health and startup logs
docker compose ps
docker compose logs -f postgres backend frontend

# 4. Verify PostgreSQL extensions & Alembic head inside containers
docker compose exec postgres psql -U matterx -d matterx -c "\dx"
docker compose exec backend alembic current

# 5. Verify live health endpoint (expect database_dialect="postgresql", status="ok", demo_login_enabled=false)
curl -i http://localhost:8000/api/v1/health

# 6. Run backend tests against Postgres container or run Playwright E2E against http://127.0.0.1:3000
cd frontend && npx playwright test --reporter=list
```

---

## 5. Multi-Worker Scaling, Monitoring & Backups

- **Distributed Rate Limiting (`REDIS_URL`)**: Set `REDIS_URL=redis://...` (or `rediss://...`) in production to enable `RedisSlidingWindowLimiter` across multiple Uvicorn/Gunicorn workers. If Redis is temporarily unreachable, MATTERX logs a warning and falls back to `InMemorySlidingWindowLimiter`.
- **Health & Readiness Probes**:
  - `GET /api/v1/health/live` — lightweight process liveness probe (`200` without DB query).
  - `GET /api/v1/health/ready` — readiness probe verifying PostgreSQL connectivity and optional Redis `PING` (`200` when ready, `503` when DB is down).
- **Structured Logging & Request Tracing**: Set `MATTERX_LOG_FORMAT=json` in production (`render.yaml` sets this by default). Every response includes `X-Request-ID` for log correlation.
- **PostgreSQL Backups & Restore**:
  - Run `DATABASE_URL=postgresql://... ./infrastructure/scripts/backup_postgres.sh` to create a custom-format `pg_dump` archive under `./backups/`.
  - Restore with `DATABASE_URL=postgresql://... ./infrastructure/scripts/restore_postgres.sh ./backups/<file>.dump`.
- **Deployment Manifests Included**:
  - `render.yaml`: Render Docker blueprint for `matterx-api` (`/api/v1/health/ready`, `MATTERX_LOG_FORMAT=json`, `MATTERX_ENABLE_DEMO_ACCOUNT=false`).
  - `frontend/vercel.json`: Vercel build configuration (set `BACKEND_INTERNAL_URL` and `NEXT_PUBLIC_API_URL` to your Render backend URL so `/api/v1/*` same-origin rewrites work seamlessly for `HttpOnly` cookies).
