# MATTERX Development Roadmap

## Completed Phases (v1.0 Hardened Release Candidate)

- **Phase 1 — Foundation & Catalog**: Normalized 22-table SQLAlchemy schema + Alembic migrations (`0001_initial_schema`), Docker Compose (`pgvector/pgvector:pg16`, backend, frontend), 11 extensible categories, 35 curated material profiles, full-text/chemical/CAS/alias explorer search, and dark-graphite scientific UI design system.
- **Phase 2 — Pathways, Graphs & Comparison**: Structured multi-tab material dossiers, 28 transformation routes across 24 materials (covering all 6 process categories), 19 products, interactive React Flow pathway graphs with node/edge inspection, 2–4 route side-by-side comparison matrix, traced quantitative LCI on 6 core materials, and 23 verified sources.
- **Phase 3 — Intelligence, Scanner & Workspace**: Native `pgvector(128)` `<=>` similarity queries + HNSW index on PostgreSQL (with SQLite `JSON` fallback) + keyword RAG research assistant, image-upload scanner with epistemic limits, HttpOnly cookie/CSRF + rotating refresh session auth + email verification & password reset endpoints, and persisted dashboard workspace.
- **Phase 4 — Security, Safety, CI & Production Hardening**: Mandatory production `MATTERX_SECRET_KEY` validation, production-disabled demo auth (`MATTERX_ENABLE_DEMO_ACCOUNT` / `NEXT_PUBLIC_ENABLE_DEMO_LOGIN`, zero passwords in client bundles), streaming-capped & decompression-bomb-protected scanner uploads (`413`/`422`), intent-aware scientific safety filter + output enforcement, anti-spoof sliding-window rate limiting (`429`), HTTP security headers across FastAPI & Next.js, GitHub Actions CI (`pgvector/pgvector:pg16` migration job + Ruff + Pytest + TypeScript + ESLint + Next build + Playwright), and full test/build verification.

## Remaining Infrastructure & Future Enhancements (v1.1 / Scaling)

1. **Live Managed PostgreSQL & Docker Runtime Execution**: Alembic `0002_pgvector_and_auth_sessions` DDL is verified via offline SQL (`alembic upgrade head --sql`) and configured in CI, but live container/cloud Postgres execution remains unverified locally until provisioned on a Docker- or PostgreSQL-enabled environment.
2. **SMTP Credentials & Shared Redis Scaling**: Wire `SMTP_*` credentials for live outbound email dispatch; add a Redis store behind `InMemorySlidingWindowLimiter` when scaling beyond single-worker backend deployment.
3. **Additional Quantitative LCA Coverage**: Expand quantitative `EnvironmentalMetric` coverage beyond the current 6 traced materials using authenticated USDA Federal LCA Commons data (`LCA_COMMONS_API_KEY`).
4. **Remaining Unrouted Materials**: Add structured pathways for the remaining 11 specialty/legacy materials only where peer-reviewed technical references exist.
