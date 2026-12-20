# MATTERX Production Readiness Checklist

Status legend:
- **[IMPLEMENTED]** — Verified in codebase and tests.
- **[INFRA / DEPLOY STEP]** — Must be configured/verified in your target cloud or Docker environment.

---

## 1. Secrets, Authentication & Access Control
- **[IMPLEMENTED]** `MATTERX_ENV=production` fails startup (`ValueError`) if `MATTERX_SECRET_KEY` is missing, `<32` characters, low-entropy, or a dev/example placeholder.
- **[IMPLEMENTED]** Demo researcher seeding and `POST /api/v1/auth/demo` default to disabled in production (`MATTERX_ENABLE_DEMO_ACCOUNT=false`); zero passwords appear in frontend bundles.
- **[IMPLEMENTED]** Passwords hashed with PBKDF2-HMAC-SHA256 (`260,000` iterations, random 16-byte salt); browser auth uses HttpOnly/SameSite/Secure cookies + `X-CSRF-Token`, rotating `UserSession` refresh tokens, `RevokedToken` JTI revocation, and enumeration-safe email verification/password reset tokens.
- **[INFRA / DEPLOY STEP]** Configure `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` to enable live outbound email dispatch for verification & password resets.
- **[INFRA / DEPLOY STEP]** Generate unique `MATTERX_SECRET_KEY` (`openssl rand -hex 32`) and `POSTGRES_PASSWORD` in platform secret manager; never commit `.env`.
- **[INFRA / DEPLOY STEP]** Confirm `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false` at frontend build time.

## 2. Transport, CORS & HTTP Security
- **[IMPLEMENTED]** FastAPI enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, route-scoped `Content-Security-Policy`, and `Strict-Transport-Security` (in production).
- **[IMPLEMENTED]** Next.js sets `poweredByHeader: false` and applies `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and CSP locked to `NEXT_PUBLIC_API_URL`.
- **[IMPLEMENTED]** FastAPI `CORSMiddleware` restricts origins to `MATTERX_CORS_ORIGINS`.
- **[INFRA / DEPLOY STEP]** Serve both frontend and backend strictly over **HTTPS/TLS** via reverse proxy or platform edge (Vercel / Render / Caddy / Cloudflare).
- **[INFRA / DEPLOY STEP]** Lock `MATTERX_CORS_ORIGINS` strictly to your exact production frontend `https://` origin(s).

## 3. Rate Limiting & Proxy Trust
- **[IMPLEMENTED]** Sliding-window rate limiting returns HTTP `429` + `Retry-After` on `/auth/login`, `/auth/demo`, `/auth/register`, `/research/query`, and `/scanner/analyze`.
- **[IMPLEMENTED]** `MATTERX_TRUST_PROXY_HEADERS` defaults to `false`, ignoring spoofed `X-Forwarded-For` headers.
- **[INFRA / DEPLOY STEP]** Keep `--workers 1` for single-container deployment, OR enforce shared edge/Redis rate limiting (Cloudflare / Nginx `limit_req` / Redis) before scaling to multiple workers/replicas.
- **[INFRA / DEPLOY STEP]** Only enable `MATTERX_TRUST_PROXY_HEADERS=true` if your reverse proxy strips spoofed headers and its peer IP is listed in `MATTERX_TRUSTED_PROXIES`.

## 4. Upload & Scientific Safety Guardrails
- **[IMPLEMENTED]** `/api/v1/scanner/analyze` pre-validates MIME type (`422`), streams uploads in 256 KB chunks aborting with `413` above `SCANNER_MAX_UPLOAD_MB`, checks decoded Pillow format matches declared MIME (`422`), and rejects decompression bombs (`SCANNER_MAX_IMAGE_PIXELS=20000000`, `422`).
- **[IMPLEMENTED]** Intent-aware safety filter (`safety_service.py`) blocks hazardous operational requests and guards both deterministic and LLM responses (`enforce_output_safety`).

## 5. Database, Migrations, Backups & Storage
- **[IMPLEMENTED]** `Settings` accepts both `DATABASE_URL` and `MATTERX_DATABASE_URL` and normalizes `postgres://` and `postgresql://` to `postgresql+psycopg://`.
- **[IMPLEMENTED]** Alembic `0001_initial_schema` & `0002_pgvector_and_auth_sessions` (native `VECTOR(128)` + HNSW index + backfill SQL + auth session/revocation tables) compile cleanly for PostgreSQL 16 (verified via `alembic upgrade head --sql`).
- **[IMPLEMENTED]** `.dockerignore` excludes `.venv`, `node_modules`, `*.db`, `.env`, `.next`, and caches from Docker build contexts.
- **[IMPLEMENTED]** Docker Compose uses named persistent volume `matterx_pgdata` and binds Postgres to `127.0.0.1:5432` rather than `0.0.0.0`.
- **[INFRA / DEPLOY STEP]** Verify live Docker Compose build (`docker compose up --build`) and PostgreSQL 16 + `pgvector` startup on a Docker-enabled host.
- **[INFRA / DEPLOY STEP]** Configure automated daily PostgreSQL backups / PITR (Neon branch snapshots, Render Postgres automated backups, or `pg_dump` cron to encrypted object storage) and test restore quarterly.
- **[INFRA / DEPLOY STEP]** On multi-replica deploys, run `alembic upgrade head && python -m app.db.seed_loader` as a single pre-deploy release job rather than concurrently inside every replica container.

## 6. Monitoring, Logging & Health Checks
- **[IMPLEMENTED]** `/api/v1/health` checks `SELECT 1` and returns HTTP `200` when healthy and HTTP `503` when DB connectivity fails.
- **[IMPLEMENTED]** Structured console logging records method, path, HTTP status, and latency (`ms`) while catching unhandled exceptions without leaking stack traces to clients.
- **[INFRA / DEPLOY STEP]** Configure external uptime alerts (e.g., Better Stack / UptimeRobot / Render health checks) targeting `GET /api/v1/health` and alerting on non-200 (`503`) responses.
