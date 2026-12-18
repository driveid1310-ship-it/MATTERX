# MATTERX Development Roadmap

## Completed Phases (v0.1.0 MVP)

- **Phase 1 — Foundation & Catalog**: Normalized 22-table SQLAlchemy schema + Alembic migrations, Docker Compose (`pgvector/pgvector:pg16`, backend, frontend), 11 extensible categories, 35 curated material profiles, full-text/chemical/CAS/alias explorer search, and dark-graphite scientific UI design system.
- **Phase 2 — Pathways, Graphs & Comparison**: Structured multi-tab material dossiers, 19 transformation routes covering all 6 process categories, interactive React Flow pathway graphs with node/edge inspection, 2–4 route side-by-side comparison matrix, and source attribution.
- **Phase 3 — Intelligence, Scanner & Workspace**: Vector + keyword RAG research assistant with transparent deterministic non-LLM fallback, operational safety refusal filter, image-upload scanner with epistemic limits, JWT user auth, and persisted dashboard workspace.
- **Phase 4 — Verification & Documentation**: Backend Pytest suite (21 tests), Ruff lint check, TypeScript typecheck, ESLint check, Next.js production build, Playwright E2E suite (7 tests), and full policy/architecture documentation.

## Recommended Next Development Phase (Phase 5)

1. **Managed PostgreSQL + pgvector Deployment**: Provision PostgreSQL 16 with `pgvector` HNSW indexes on `knowledge_chunks` for sub-10ms million-passage semantic retrieval.
2. **Licensed LCA Commons Ingestion Pipeline**: Connect an `api.data.gov` key to synchronize openLCA JSON-LD unit processes with verified quantitative cradle-to-gate uncertainties.
3. **Analytical Spectroscopy Input (FTIR / XRF)**: Allow researchers to upload or select FTIR/XRF peak profiles alongside visual photos to narrow polymer/alloy identification scientifically.
4. **Expanded Multi-Hop Graph Builder**: Allow researchers to chain custom multi-material industrial symbiosis pathways across facilities.
