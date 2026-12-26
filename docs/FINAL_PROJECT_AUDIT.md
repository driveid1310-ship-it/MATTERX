# MATTERX — Final Independent Technical Audit & CV Evidence Report

**Audit Date:** December 19, 2026  
**Repository Path:** `C:\projects\MATTERX`  
**GitHub Origin:** `https://github.com/driveid1310-ship-it/MATTERX`  
**Audit Scope:** Post-repair independent inspection of codebase, migrations, scientific dataset, security controls, CI workflow, automated tests, and local Git state.

---

## 1. Project Overview

MATTERX is a full-stack scientific material intelligence and transformation pathway web platform. It enables students, researchers, and process engineers to explore curated material compositions and physicochemical properties, inspect transformation pathways separated strictly across 6 scientific process categories (`dissolution`, `degradation`, `decomposition`, `separation`, `recycling`, `transformation`), compare routes side-by-side, query source-grounded evidence via hybrid RAG / deterministic fallback with operational safety guardrails, and evaluate uploaded material photos with strict epistemic boundaries.

- **Differentiators:** Composition completeness flags (`well_defined`, `partially_known`, `complex_mixture`, `variable_waste_stream`, `unknown`), explicit separation of `illustrative_pathway` vs `industrially_practiced` / `experimentally_documented` routes, qualitative vs verified quantitative LCI distinction (`is_verified_quantitative`), intent-aware hazardous process blocking, and zero fabricated chemical/yield numbers.
- **Development Stage:** v1.0 repaired and locally hardened release candidate (unhosted publicly; live Docker/PostgreSQL container runtime and SMTP relay unprovisioned on this workstation).

---

## 2. Technical Architecture

- **Frontend (`frontend/`):** Next.js 15 (`App Router`), React 19, TypeScript 5, Tailwind CSS, React Flow (`@xyflow/react`), Recharts, Lucide icons. Same-origin Next.js rewrites (`/api/v1/:path*` -> `BACKEND_INTERNAL_URL`, default `http://127.0.0.1:8000`) allow `HttpOnly` cookie session exchange and eliminate browser `localStorage` JWT exposure.
- **Backend (`backend/app/`):** FastAPI, Pydantic Settings, SQLAlchemy 2.0, Alembic migrations, Pillow image validation, custom sliding-window rate limiter, intent-aware safety classifier, deterministic + OpenAI-compatible/Ollama LLM adapters, and policy-compliant external scientific connectors.
- **Database (`PostgreSQL 16 + pgvector` / local `SQLite`):** `25` normalized ORM tables managed across `0001_initial_schema` and `0002_pgvector_and_auth_sessions`. `KnowledgeChunk.embedding` uses `pgvector.sqlalchemy.Vector(128)` with PostgreSQL HNSW cosine index (`m=16`, `ef_construction=64`) and transparent SQLite `JSON` variant fallback.

---

## 3. Technology Stack

| Layer | Implemented Technologies | Optional / External / Planned |
|---|---|---|
| **Frontend** | Next.js `15.5.31`, React `19`, TypeScript `5`, Tailwind CSS, `@xyflow/react`, `recharts`, Playwright E2E | Production hosting on Vercel |
| **Backend** | Python `3.12.10`, FastAPI, SQLAlchemy `2.0`, Alembic, Pydantic v2, Pillow, Uvicorn, Ruff, Pytest | Redis multi-worker rate limiter (planned for horizontal scale) |
| **Database & Search** | SQLite (verified runtime & tests), PostgreSQL 16 + `pgvector` `VECTOR(128)` HNSW ORM/DDL (`alembic upgrade head --sql` verified) | Live managed PostgreSQL (Neon / Docker `pgvector/pgvector:pg16` not running locally) |
| **Auth & Security** | PBKDF2-HMAC-SHA256 (`260,000` iterations), HS256 JWT + `jti` blocklist (`RevokedToken`), rotating `UserSession` refresh tokens, `AuthActionToken`, `HttpOnly; SameSite=Lax` cookies + `X-CSRF-Token`, timing-safe anti-enumeration | Outbound email dispatch via `SMTP_*` (code tested via mocks; SMTP server credentials not provisioned) |
| **AI / Connectors** | Deterministic L2-normalized `128`-dim embedding + keyword RAG fallback; NCBI PubChem PUG REST adapter; Crossref & OpenAlex adapters; policy-blocked NIMS PoLyInfo / MatWeb scrapers | External `LLM_PROVIDER`, `EMBEDDING_PROVIDER`, `VISION_PROVIDER`, `LCA_COMMONS_API_KEY` |

---

## 4. Implemented Features

1. **Home (`/`):** Security-header-hardened landing page loading categories, featured materials, and instant search routing.
2. **Material Explorer (`/explorer`):** Full-text, formula, CAS number, resin code, category filter, sort, and paginated exploration.
3. **Material Details (`/materials/[slug]`):** Multi-tab scientific dossier displaying composition completeness, properties with units/uncertainties, qualitative vs traced quantitative LCI metrics (`value_numeric`, `unit`, `scope`, `geographic_scope`, `uncertainty_note`), hazards, safety controls, sources, and contextual links to Transformation Explorer (hiding graph CTA cleanly for unrouted materials like `mild-steel`).
4. **Transformation Explorer (`/transformations`):** Interactive React Flow (`@xyflow/react`) pathway graphs with node/edge inspection, feedstock purity rules, products, safety banners, and route switching (`key={route.id}`).
5. **Compare (`/compare`):** Side-by-side 2–4 route comparison matrix comparing process category, maturity, scale, energy notes, environmental observations (traced quantitative vs qualitative), and safety controls.
6. **Research Assistant (`/assistant`):** RAG Q&A powered by `KnowledgeChunk` vector/keyword retrieval and intent-aware hazardous-process blocking (`safety_service.py`) that refuses DIY battery acid leaching, PVC burning, or toxic gas synthesis before invoking any LLM.
7. **Material Scanner (`/scanner`):** Streaming byte-capped (`413` above `8 MB`), Pillow-decoded MIME/format verification (`422` on mismatch/corruption), decompression-bomb pixel limit (`20,000,000` px), and honest vision-unavailable banner when `VISION_PROVIDER=none`.
8. **Dashboard & Auth (`/dashboard`, `AuthProvider`):** Same-origin HttpOnly cookie login/register/logout, silent `401` refresh rotation, sign-out all sessions, email verification status & `?verify_token=` handler, forgot-password / `?reset_token=` flow, saved materials/routes, recent views, and search history.

---

## 5. Verified Integrations

- **Internal Full-Stack Flow:** Next.js -> `/api/v1` proxy rewrite -> FastAPI -> SQLite verified live via 7 Playwright E2E scenarios (`7 passed`).
- **PostgreSQL `pgvector` Dialect Compilation & Migration DDL:** Verified via SQLAlchemy `postgresql+psycopg` SQL compilation test (`vector <=> ...`) and `alembic upgrade head --sql` offline DDL generation (`CREATE EXTENSION IF NOT EXISTS vector`, `VECTOR(128)`, backfill SQL, HNSW index).
- **SMTP Email & External LLM/Vision/LCA Keys:** Code paths tested cleanly via mocks/offline assertions; **live external SMTP, PostgreSQL container, OpenAI/Ollama, and Federal LCA Commons calls remain unverified** without credentials/Docker on this workstation.

---

## 6. Database Architecture & Actual Record Counts

Queried directly from `backend/matterx.db` (migrated at `0002_pgvector_and_auth_sessions (head)`, `25` ORM tables):

| Table / Metric | Observed Count | Notes |
|---|---:|---|
| `material_categories` | `11` | Extensible category taxonomy |
| `materials` | `35` | Core material profiles |
| `material_aliases` | `90` | IUPAC, synonyms, trade names, resin codes |
| `material_compositions` | `70` | Known components + explicit unknown uncertainties |
| `material_properties` | `60` | Physical, thermal, chemical properties |
| `processes` | `13` | Covering all `6` process categories |
| `transformation_routes` | `28` | Up from 19; spans `24` routed materials (`11` unrouted preserved) |
| `route_inputs` / `route_outputs` | `31` / `37` | Feedstocks and secondary/chemical outputs |
| `products` / `route_products` | `19` / `23` | Downstream products & route mappings |
| `hazards` / `safety_controls` | `46` / `37` | Hazard classifications & engineering controls |
| `environmental_metrics` | `41` total (`11` quantitative, `30` qualitative) | Traced quantitative LCI records (`pet`, `hdpe`, `pp`, `aluminium`, `mild-steel`, `soda-lime-glass` + 2 PP/stainless route metrics) vs explicit qualitative notes |
| `sources` / `evidence_links` | `23` / `124` | Peer-reviewed, agency, and LCA attributions |
| `knowledge_chunks` | `63` | Chunk passages + `128`-dim L2-normalized embeddings (`embedding` + `embedding_json`) |
| `users` | `1` seeded baseline (+ E2E registrations during test runs) | Demo seeding disabled in production by default |
| `user_sessions` / `revoked_tokens` / `auth_action_tokens` | `0` baseline (populated dynamically on auth/reset flows) | Stateful refresh families, JTI revocation, timed verification/reset tokens |

---

## 7. API Endpoint Counts

Inspected directly from `app.routes` under `/api/v1`:
- **`35` registered route handlers** (`34` REST API operations across Auth/Session/Reset (`11`), Dashboard (`6`), Materials (`5`), Routes & Compare (`3`), Sources & Adapters (`3`), Categories (`1`), Processes (`1`), Research (`1`), Scanner (`1`), Health (`1`), plus OpenAPI JSON schema (`/api/v1/openapi.json`) — excluding `/docs`, `/redoc`, and HTTP `HEAD`/`OPTIONS` duplicates).

---

## 8. Security Implementation

- **Authentication & Cookies:** `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies + double-submit `X-CSRF-Token` on cookie-mutating endpoints, alongside Bearer header support for non-browser API clients.
- **Session Rotation & Revocation:** Rotating refresh tokens with reuse-theft family revocation (`UserSession`), access-token JTI revocation blocklist (`RevokedToken`), and global session invalidation (`token_version` bump on `/logout-all` and `/reset-password`).
- **Anti-Enumeration & Secrets:** Constant-time dummy PBKDF2 hashing on unknown login emails; constant messages on `/forgot-password` and `/verify-email/resend`; production boot fails cleanly if `MATTERX_SECRET_KEY` is missing, `<32` chars, low-entropy, or placeholder.
- **Rate Limiting & Proxy Spoof Prevention:** Per-process sliding-window rate limiter on `/login`, `/demo`, `/register`, `/verify-email/resend`, `/forgot-password`, `/reset-password`, `/research/query`, `/scanner/analyze`; ignores `X-Forwarded-For` unless `MATTERX_TRUST_PROXY_HEADERS=true` behind `MATTERX_TRUSTED_PROXIES`.
- **Upload & Scientific Safety:** Streaming `8 MB` cap (`413`), Pillow header verification (`422`), `20,000,000` pixel bomb check (`422`), regex-normalized intent classifier + `enforce_output_safety()` output gate.

---

## 9. Testing Results (Clean Phase 4 Verification Run — Dec 19, 2026)

| Check | Command | Result | Scope / Notes |
|---|---|---|---|
| **Ruff Lint** | `.\.venv\Scripts\ruff.exe check app tests` | **PASS** (`0` issues) | Clean across backend source & tests |
| **Backend Pytest** | `.\.venv\Scripts\pytest.exe -v` | **PASS** (`71 passed, 1 warning` in `5.45s`) | Covers safety (`25+` probes), auth cookies/CSRF/rotation/revocation/enumeration/concurrency, `pgvector` SQL compilation & Alembic `0001->0002` backfill, adapters, scanner `413`/`422`, and API contracts (isolated SQLite test DBs) |
| **Alembic Offline PG DDL** | `$env:DATABASE_URL="postgresql+psycopg://..."; alembic upgrade head --sql` | **PASS** (`exit 0`) | Generates `CREATE EXTENSION vector`, `VECTOR(128)`, backfill SQL, HNSW index |
| **Frontend TypeScript** | `npm run typecheck` | **PASS** (`exit 0`) | Zero type errors |
| **Frontend ESLint** | `npm run lint` | **PASS** (`exit 0`) | Zero errors or warnings |
| **Next.js Prod Build** | `npm run build` | **PASS** (`exit 0`) | Compiled 9 App Router routes + `/_not_found` cleanly |
| **Playwright E2E** | `npx playwright test --reporter=list` | **PASS** (`7 passed` in `8.2s`) | Tested Chromium desktop + mobile `390x844` against live Uvicorn + `next start` (with isolated runtime SQLite DB) |
| **Live Docker / Postgres** | Not installed (`docker`, `psql` absent) | **BLOCKED / UNVERIFIED LOCALLY** | Configured in `docker-compose.yml` & `.github/workflows/ci.yml` (`pgvector/pgvector:pg16`), not executed locally |

---

## 10. Deployment Status

- **Current Hosting:** Local repository only; not deployed to cloud hosting yet.
- **Deployment Readiness:** Application code, Dockerfiles, `docker-compose.yml`, production env validation, security headers, and `.github/workflows/ci.yml` are ready. Genuine production rollout still requires provisioning managed PostgreSQL 16 + `pgvector`, generating production `MATTERX_SECRET_KEY`, wiring `SMTP_*` if outbound email verification/resets are enabled, and verifying Docker Compose / live Postgres execution on a Docker/PostgreSQL host (plus adding Redis rate limiting before scaling past 1 backend worker).

---

## 11. GitHub Status

- **Branch:** `main`
- **Local HEAD / `origin/main`:** `be189a49195387dad61d1abdc3d2d9639bf566a6` (`feat: build MATTERX material intelligence platform`) — local commits match `origin/main` (`0` ahead, `0` behind before pending local changes).
- **Working Tree:** Extensive uncommitted Phase 4/5 + Phase 1 audit-repair changes (`M` modified files + untracked files including `.github/workflows/ci.yml`, `alembic/versions/0002_pgvector_and_auth_sessions.py`, `backend/app/core/rate_limit.py`, `backend/app/services/email_service.py`, tests, and docs), intentionally kept uncommitted awaiting user approval.

---

## 12. Remaining Limitations

1. Live PostgreSQL 16 + `pgvector` HNSW similarity query runtime has not been executed against a running PostgreSQL instance locally (blocked by absence of Docker/Postgres on this machine; verified via ORM dialect compilation + offline SQL DDL).
2. In-memory sliding-window rate limiter is single-process only; scaling to >1 Uvicorn worker requires Redis or ingress WAF limiting.
3. Email verification & password reset outbound mail dispatch requires live `SMTP_*` credentials.
4. `11` of `35` curated materials remain unrouted (`mild-steel`, specialty alloys/ceramics/composites) and non-core materials retain qualitative rather than quantitative LCI metrics to preserve scientific honesty without fabricated numbers.
5. External adapters for NIMS PoLyInfo and MatWeb remain policy-disabled against scraping; optional LLM/Vision/LCA API keys remain unconfigured (`none` by default).

---

## 13. Major Engineering Decisions

- **SQLite + Native `pgvector` Dual-Dialect Mapping:** Defined `KnowledgeChunk.embedding` as `Vector(128).with_variant(JSON(), "sqlite")` rather than separate unrelated tables, enabling SQL `<=>` cosine distance & HNSW indexing in PostgreSQL while keeping zero-dependency local dev & pytest execution fast on SQLite.
- **Same-Origin Next.js Proxy Rewrite + HttpOnly Cookies:** Added `/api/v1/:path*` rewrite in `next.config.ts` paired with `HttpOnly` + `SameSite=Lax` cookies and double-submit `X-CSRF-Token`, removing `localStorage` JWT vulnerability without breaking local HTTP development or Bearer API tooling.
- **Conservative Scientific & Safety Epistemology:** Separated qualitative notes from `is_verified_quantitative=True` LCI benchmarks, explicitly withheld routes from `11` materials rather than fabricating yields, and enforced non-blocking intent-aware safety filtering across deterministic and LLM paths.

---

## 14. Exact Measurable Achievements

- Expanded curated pathways from `19` routes (`16` materials) to **`28` routes (`24` materials)** across `19` products and **`23` traceable sources**.
- Added **`11` quantitative traced LCI benchmarks** across `6` core materials without fabricating numbers on remaining records.
- Added Alembic `0002` migration introducing `VECTOR(128)` + HNSW index + `3` stateful session/token tables (`25` ORM tables total).
- Verified **`71/71` Pytest tests**, **`0` Ruff issues**, **`0` TS/ESLint errors**, clean Next.js production build, and **`7/7` Playwright Chromium E2E tests** passing post-repair.

---

## 15. Incomplete or Unavailable Features

- Live PostgreSQL + `pgvector` runtime container verification (`BLOCKED` locally).
- Outbound SMTP delivery (`UNCONFIGURED`).
- Live external LLM / Vision / Federal LCA Commons integrations (`UNCONFIGURED` / `none` default).
- Multi-worker Redis rate limiting (`PLANNED` for multi-replica scaling).

---

## 16. CV Evidence & Attribution Section

### Technologies Genuinely Used
Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL/pgvector ORM & DDL, SQLite, Pydantic, Pillow, Uvicorn, Pytest, Ruff, Next.js 15, React 19, TypeScript, Tailwind CSS, React Flow (`@xyflow/react`), Recharts, Playwright, Docker Compose, GitHub Actions.

### Attribution Breakdown
- **Implemented by me (developer direction, domain architecture & ownership):** Product specification, 6-category material process taxonomy, scientific honesty rules (no fabricated yields/LCIs), safety boundary policies, dataset selection, full-stack integration direction, environment setup, and manual/CI verification ownership.
- **AI-assisted implementation:** Modular scaffolding and iterative engineering/repair passes across FastAPI endpoints, SQLAlchemy `Vector(128)` / Alembic `0002` migration, HttpOnly/CSRF/session rotation security hardening, Next.js UI/React Flow graph components, automated test suites (`pytest`, Playwright), and technical documentation sync — all locally verified via test suites and compiler checks.
- **Existing library/framework capabilities:** Next.js App Router SSR/rewrites, FastAPI OpenAPI & dependency injection, SQLAlchemy dialect compilation & HNSW DDL syntax, Pillow binary image decoder/pixel guard, Playwright browser automation, Recharts/React Flow rendering.
- **Planned / incomplete work:** Live container/cloud PostgreSQL HNSW query benchmarking, live SMTP relay provisioning, Redis multi-worker rate limiting, and authenticated Federal LCA Commons ingestion.

### Role-Tailored CV Summaries (Evidence-Backed)

- **Software Developer Internship:**
  Built and verified **MATTERX**, a full-stack scientific materials platform (`Next.js 15`, `TypeScript`, `FastAPI`, `SQLAlchemy 2.0`, `PostgreSQL/pgvector`). Designed a `25`-table relational/vector schema, `28` cited transformation pathway graphs (`React Flow`), hardened file-upload screening (`8 MB` stream cap & `20M`-pixel decompression-bomb guard), and achieved **`71/71` backend Pytest** and **`7/7` Playwright E2E** passes.

- **Full-Stack Developer:**
  Architected **MATTERX**, pairing a `Next.js 15` / `React 19` / `TypeScript` App Router frontend with a `35`-handler `FastAPI` REST backend and `25`-table `SQLAlchemy` + `Alembic` (`pgvector(128)` HNSW) schema. Eliminated client-side JWT `localStorage` exposure via same-origin `/api/v1` proxy rewrites, `HttpOnly` cookies, `X-CSRF-Token`, rotating refresh sessions, and JTI revocation; verified with `71` Pytest tests, Ruff, ESLint, `tsc`, Next.js prod build, and `7` Playwright E2E scenarios.

- **Backend Developer:**
  Engineered the `FastAPI` + `SQLAlchemy 2.0` backend for **MATTERX**: authored Alembic migrations up to `pgvector` `VECTOR(128)` HNSW indexing with SQLite development fallback, `UserSession` refresh-token rotation with reuse-theft revocation, `RevokedToken` JTI blocklisting, timing-safe anti-enumeration auth flows, sliding-window rate limiting, streaming upload byte/pixel caps, and intent-aware AI safety filtering (`71 passed` Pytest suite, `0` Ruff issues).

- **Mobile / UI Crossover Summary (React Native Context Note):**
  *(For MATTERX specifically: Web-focused Next.js 15 / React 19 / TypeScript responsive UI verified across desktop and `390x844` mobile Chromium viewports in Playwright — see **SERPENTIS** for dedicated React Native `0.86` Android engineering evidence.)*

---

## 17. UI Polish & Live Website Verification Addendum

- Added spacing (`1.5x` x-scale), high-contrast MiniMap styling (`hidden` on `<640px` viewports to prevent mobile canvas crowding), and crisp edge-label backgrounds in `TransformationGraph.tsx`.
- Normalized comparison-note status labels (`hazardous_restricted` -> `Hazardous / Restricted`, etc.) in `CompareClient.tsx`, formatted quick category chips cleanly in `/scanner`, and added modal mode reset + explicit `<label htmlFor>` input bindings in `AuthProvider.tsx`.
- Live local full-stack deployment verified (`uvicorn` backend on `http://127.0.0.1:8000` + `next start` frontend on `http://127.0.0.1:3000`) via TypeScript, ESLint, Next.js production build, Ruff, Pytest (`71 passed`), and Playwright E2E (`7 passed`).
- **AI-Assisted Development Disclosure:** AI coding agents, primarily Antigravity, generated much of the implementation. My contributions included product planning, requirements, technical specifications, architectural direction, development coordination, testing, debugging, code review and functionality verification.

---

## 18. Desktop-First UI/UX Redesign & Discovery/Safety Hardening (Dec 26, 2026)

- **Desktop-First Scientific Identity (`PR #1`):** Replaced the dark-only glassmorphism/neon-glow layout with a light-first **Mineral Paper & Lab Slate** design system plus an accessible **Dark Laboratory Mode** toggle (`ThemeProvider`), a persistent desktop left navigation rail + top quick-lookup bar (`AppShell`), custom hexagonal lattice SVG mark, a 6-row Scientific Process Distinction specification table on Home (`/`), and a desktop **Specification Table View** (with Card Grid toggle) in Material Explorer (`/explorer`).
- **Material Discovery & Practical Guidance:** Added `has_routes` and `composition_completeness` API/UI filters on `/api/v1/materials` and `/explorer`, rate-limited `/api/v1/materials/{material_ref}/pubchem-preview` (`20/min`), and added explicit **Household & Citizen vs. Industrial & Controlled Lab Scope** guidance on material dossiers (`/materials/[slug]`).
- **Verified Post-Redesign Checks:** **`73/73` Pytest tests**, **`0` Ruff issues**, **`0` TS/ESLint errors**, clean Next.js production build (`10/10` routes), **`8/8` Playwright Chromium E2E tests** (desktop `1280x800` + mobile `390x844`), and GitHub Actions CI green (including live PostgreSQL 16 + `pgvector` HNSW migration check).
