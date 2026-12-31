# MATTERX — Master Project Audit & Completion Roadmap

**Audit Date:** 2026-12-31  
**Audited Commit (`main` / `origin/main`):** `e8c4586` (`feat(stage7): Immersive full-viewport 3D molecular hero centerpiece & 6 material families (#31)`)  
**Repository:** https://github.com/driveid1310-ship-it/MATTERX  
**Production URL:** https://matterx.vercel.app  
**API Base:** `https://matterx.vercel.app/api/v1` (proxied to `https://matterx-api.onrender.com`)

---

## 1. Executive Project Status

MATTERX is a **real, deployed, CI-verified full-stack Material Science & Transformation Intelligence Platform** with an Obsidian Monograph editorial design system, a FastAPI + SQLAlchemy + Alembic + PostgreSQL (`pgvector`) backend, 42 documented REST API endpoints, 25 ORM models, 35 curated materials, 28 transformation routes, 11 categories, and 23 attributed scientific sources.

### Is MATTERX genuinely ready for public launch?

**Ready for public beta / portfolio / educational showcase — NOT yet ready for unrestricted, high-trust industrial/research production.**

- **What works cleanly today:** All 10 frontend routes serve HTTP 200 on production; the full PR #26–#31 redesign and 3D molecular hero centerpiece are merged and live; authentication, CSRF, rate limiting, safety gating, and deterministic grounded retrieval work cleanly; `main` CI (backend pytest + ruff + PostgreSQL/pgvector schema check + frontend typecheck + ESLint + production build + 12 Playwright E2E tests) passes on `e8c4586`.
- **What still limits public production maturity:**
  1. **No LLM, embedding, or vision provider configured in production** (`llm_configured: false`, `embedding_configured: false`, `vision_configured: false`) — `/assistant` runs in honest deterministic retrieval mode, and `/scanner` validates images locally/server-side without automated visual/OCR identification.
  2. **No Redis configured in production** (`redis_status: "not_configured"`) — rate limiting and TTLCache are scoped per single worker process.
  3. **Confirmed live bug:** `MolecularCanvas.tsx` line 68 links the `Composites` hero family to `/explorer?category=composites-laminates`, which does not match the actual backend category slug `composites`.
  4. **Small catalog scale:** 35 materials and 28 transformation routes across 11 categories; 11 verified quantitative LCI metrics and 30 qualitative observations.
  5. **Browser-local-only workflows:** Research Collections (`/dashboard`), scanner history (`/scanner`), and assistant history (`/assistant`) are stored in `localStorage` only (no cross-device DB persistence). Contribution drafts (`/methodology`) generate downloadable JSON / copyable Markdown without a backend moderation queue.
  6. **Minor lint/polish backlog:** 1 Ruff `I001` import-ordering error in `backend/alembic/versions/0003_google_oauth.py` (CI checks `app tests`, so it does not fail CI), plus 4 minor UI polish items from visual QA.

---

## 2. Verified Git & GitHub State

### Branch & Commit Synchronization
- Local `main` was fast-forwarded from `f80c545` to `e8c4586` (26 commits behind → 0 behind).
- `origin/main` is at `e8c4586`.
- Untracked local file preserved safely: `docs/SESSION_HANDOFF.md` (updated by this audit).
- Branch protection on `main`: **Not enabled** (`HTTP 404 — Branch not protected`). Consider enabling required status checks (`backend`, `frontend`, hygiene) once repository plan permits.
- Open PRs remaining after this audit: **0**.

### Merge Status of PRs #26–#31
All six redesign/hero PRs are now **MERGED** into `main` via squash merge with zero conflicts and passing CI:

| PR | Scope | Merge Commit | CI Status |
|---|---|---|---|
| **#26** | Stage 1–2 — Obsidian Monograph design system & editorial shell | `48b13fd` | Merged (CI `success`) |
| **#27** | Stage 3 — Editorial homepage, hairline taxonomy & specimen plates | `eb2f5c5` | Merged (CI `success`) |
| **#28** | Stage 4 — Core scientific routes monograph redesign (`/explorer`, `/materials/[slug]`, `/transformations`, `/compare`) | `cd66701` | Merged during this audit (PR + `main` CI `success`) |
| **#29** | Stage 5 — Editorial redesign of `/assistant` & `/scanner` | `53add66` | Merged during this audit (PR + `main` CI `success`) |
| **#30** | Stage 6 — Editorial redesign of `/dashboard`, `/engineering`, `/methodology` | `3d09e0b` | Merged during this audit (PR + `main` CI `success`) |
| **#31** | Stage 7 — Full-viewport 3D molecular hero centerpiece & 6 material families | `e8c4586` | Merged during this audit (PR + `main` CI `success`) |

*(Note: All four open PRs #28–#31 had already cleared GitHub-hosted Ubuntu runners by `2026-12-30T23:19Z` with all 5 checks passing: Backend Tests/Ruff/PostgreSQL, Frontend Typecheck/ESLint/Build/Playwright, Git Hygiene/Secrets, Vercel, and Vercel Preview Comments. Their file sets were completely disjoint.)*

### Post-Merge `main` GitHub Actions Runs
| Commit | Workflow Run ID | Conclusion | Completed At (UTC) |
|---|---|---|---|
| `cd66701` (PR #28) | `52903800397` | `success` | `2026-12-31T04:48:47Z` |
| `53add66` (PR #29) | `52903810758` | `success` | `2026-12-31T04:48:46Z` |
| `3d09e0b` (PR #30) | `52903822638` | `success` | `2026-12-31T04:48:49Z` |
| `e8c4586` (PR #31) | `52903835096` | `success` | `2026-12-31T04:49:23Z` |

---

## 3. Complete Frontend Audit

All 10 routes exist under `frontend/src/app/` and return **HTTP 200** on `https://matterx.vercel.app`:

| Route | Key Components | State | Verified Findings |
|---|---|---|---|
| `/` | `MatterxEntryExperience`, `MolecularCanvas` | Live (PR #31) | Full-viewport procedural 3D canvas with 6 family tabs (`Polymers`, `Metals`, `Ceramics`, `Glass`, `Natural`, `Composites`), pause/play toggle, `prefers-reduced-motion` support, illustrative disclosure. **Bug:** `Composites` links to `?category=composites-laminates` instead of `?category=composites`. |
| `/explorer` | `ExplorerClient`, `MaterialCard`, `MaterialSpecimenVisual` | Live (PR #28) | Filter/search/table-or-card toggle backed by `/api/v1/materials`. Minor `<select>` caret/vertical alignment polish item. |
| `/materials/[slug]` | Dossier page, `MaterialCompositionChart`, `MaterialRelationshipGraph`, `ScientificMetricCard` | Live (PR #28) | Tabs, provenance/evidence badges, SVG relationship graph, related materials, print/copy actions, PubChem preview. Minor orphan wrap on long IUPAC names (`Poly(oxyethyleneoxyterephthaloyl)`). |
| `/transformations` | `TransformationsClient`, `TransformationGraph` | Live (PR #28) | React Flow graph + mobile list view + standalone SVG & HiDPI PNG export with non-operational disclaimer. |
| `/compare` | `CompareClient` | Live (PR #28) | 2–4 route comparison matrix, presets, diff toggle, shareable URL params, explicit LCI boundary disclosures. |
| `/assistant` | `AssistantClient` | Live (PR #29) | Grounded query UI, deterministic fallback transparency, safety refusal rendering, Markdown/JSON export, local session history, copy citation. Minor badge wrapping on adapter status pills. |
| `/scanner` | `scanner/page.tsx` | Live (PR #29) | Drag/drop & `<input type="file" capture="environment">` mobile camera picker, client-side canvas image quality diagnostics (resolution, megapixels, aspect ratio, mean luminance, exposure/low-res warnings), ASTM D7611 resin codes 1–7 quick lookup, local scan history, explicit epistemic limitation banner. Automated OCR/vision recognition is unavailable when `VISION_PROVIDER=none`. |
| `/dashboard` | `dashboard/page.tsx`, `ResearchCollectionsPanel` | Live (PR #30) | Auth-gated saved materials, saved routes, recent views, search history via backend `/api/v1/dashboard`. Research collections & notes are `localStorage`-only (`matterx_research_collections_v1`). |
| `/engineering` | `engineering/page.tsx` | Live (PR #30) | Property range screening, substitution trade-offs, partial cradle-to-gate LCI matrix, shareable URLs, honest "not an ISO 14040/14044 LCA" disclosure. Minor `<select>` caret polish item. |
| `/methodology` | `methodology/page.tsx`, `ContributionDraftCard` | Live (PR #30) | Live provenance counts from `/api/v1/sources/provenance-summary`, evidence tier explanation, governance docs, client-side review-gated correction/source draft builder (copy MD / download JSON). |

### Theme, Navigation, Accessibility & CSP
- Obsidian Monograph dark theme and Archival Paper light theme implemented via `ThemeProvider` + CSS custom properties (`globals.css`).
- Global search modal (`Ctrl+K`) in `AppShell`.
- `prefers-reduced-motion` honored in `globals.css` and `MatterxEntryExperience.tsx`.
- Next.js emits `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, and a strict CSP (`script-src 'self' 'unsafe-inline' https://accounts.google.com`).
  - *Note:* `Permissions-Policy: camera=()` does **not** block `<input type="file" accept="image/*" capture="environment">`, though it would block a future live `getUserMedia()` camera stream.

---

## 4. Complete Backend Audit

### Architecture & Routers (`backend/app/api/v1/`)
11 routers registered under `/api/v1`, producing **42 verified OpenAPI paths** in production:
- `health`: `/health`, `/health/live`, `/health/ready`, `/health/metrics`
- `auth`: register, login, logout, logout-all, refresh, me, demo, forgot-password, reset-password, verify-email, verify-email/resend, google, google/link
- `materials`: list, search, detail, routes, related, pubchem-preview
- `categories`: `/categories` (11 categories)
- `processes`: `/processes`
- `routes`: list, detail, compare
- `research`: `/research/query`
- `scanner`: `/scanner/analyze`
- `sources`: list, `/sources/adapters`, `/sources/adapters/{adapter_name}/search`, `/sources/provenance-summary`
- `dashboard`: `/dashboard`, saved-materials, saved-routes, recent-views, search-history
- `engineering`: `/engineering/screen`, `/engineering/substitute/{material_ref}`, `/engineering/compare`

### External Research Adapters (Verified via Production `/api/v1/sources/adapters`)
| Adapter | Status | Notes |
|---|---|---|
| `pubchem` | `available` (`configured: true`) | Public domain NCBI PUG REST (5 req/s policy). |
| `open_literature` | `available` (`configured: true`) | Crossref & OpenAlex (polite pool email / key not configured). |
| `semantic_scholar` | `available` (`configured: true`) | Public unauthenticated tier (strictly rate-limited; API key not configured). |
| `materials_project` | `requires_api_key` (`configured: false`) | Needs `MATERIALS_PROJECT_API_KEY`. |
| `lca_commons` | `requires_api_key` (`configured: false`) | Needs `LCA_COMMONS_API_KEY`. |
| `polyinfo` | `restricted_terms_no_scraping` | Scraping intentionally disabled per NIMS MatNavi Terms. |
| `matweb` | `restricted_terms_no_scraping` | Scraping intentionally disabled per MatWeb Terms. |

### Middleware, Error Handling & Caching
- `security_and_logging_middleware` attaches `X-Request-ID`, logs request latency, sets security headers (`Strict-Transport-Security` in production, route-scoped CSP).
- Global exception handlers normalize `HTTPException`, `RequestValidationError`, and unhandled exceptions into consistent `{ "error": { "code", "message", "details" } }` JSON envelopes.
- `TTLCache` (`app/core/cache.py`, 64 max entries, 300s TTL) is explicitly scoped per worker process and exposed on `/health/metrics`.
- `rate_limit.py` supports Redis sliding-window limiting, falling back cleanly to in-memory when `REDIS_URL` is unset (currently `not_configured` on Render).

---

## 5. Scientific Capability Audit

### Material Intelligence
- **Verified DB counts (production):** 35 materials, 28 transformation routes, 11 categories:
  - `plastics-polymers` (9), `rubber-elastomers` (4), `metals-alloys` (4), `glass-ceramics` (3), `textiles` (3), `paper-cardboard` (2), `wood-natural-fibres` (2), `composites` (2), `organic-food-waste` (2), `batteries-ewaste` (2), `chemicals-industrial` (2).
- **Provenance (production `/sources/provenance-summary`):** 23 total sources (`14` `peer_reviewed_experimental`, `7` `secondary_reference`, `2` `technical_documentation`).
- Related materials endpoint (`/api/v1/materials/{ref}/related`) works and returns HTTP 200.

### Research Assistant (`research_service.py`)
- Uses `pgvector` cosine distance (`<=>`) on PostgreSQL with SQLite/in-memory cosine fallback, plus keyword and target-material boosts.
- Safety assessment (`assess_safety_request`) blocks hazardous operational/DIY prompts *before* calling any external LLM, and output safety (`enforce_output_safety`) post-filters responses.
- Because `llm_configured: false` and `embedding_configured: false` in production, queries execute honestly in **`deterministic_retrieval`** mode citing curated `KnowledgeChunk` and `EvidenceLink` records without generative hallucination.
- Uncertainty and missing-information lists are returned explicitly.

### Transformation Engine
- 28 documented transformation routes across 6 process categories (dissolution, degradation, decomposition, separation, recycling, transformation).
- Graph export supports both standalone SVG and HiDPI PNG with explicit non-operational disclaimers.

### Environmental Intelligence & LCA (`engineering_service.py`)
- Operates strictly on real `MaterialProperty` and `EnvironmentalMetric` rows; missing values are explicitly flagged as unavailable rather than interpolated.
- Verified production counts: **11 quantitative LCI metrics** and **30 qualitative observations**.
- Explicit disclosure displayed in API and UI: partial cradle-to-gate LCI entries do **not** constitute an ISO 14040/14044 life-cycle assessment.

### Scanner (`scanner_service.py` & `scanner/page.tsx`)
- Hardened image validation: MIME allowlist (`JPEG`, `PNG`, `WEBP`, `GIF`), actual PIL format cross-check, 8 MB size cap, `Image.MAX_IMAGE_PIXELS` decompression-bomb protection, filename sanitization.
- Explicit epistemic limitation message states photographs cannot establish composition, polymer grade, additives, flame retardants, or alloy stoichiometry.
- Client-side canvas diagnostics inspect dimensions, megapixels, aspect ratio, and mean luminance.
- **Not implemented / unavailable:** automated OCR reading of embossed recycling triangles or polymer stamps, and live vision inference (`VISION_PROVIDER=none` in production).

### Scientific Visualization
- Procedural 3D molecular canvas (`MolecularCanvas.tsx`) explicitly labeled **illustrative** (distinct from verified experimental structures) with pause/play and `prefers-reduced-motion`.
- Interactive material relationship SVG graph (`MaterialRelationshipGraph.tsx`) and React Flow transformation graph (`TransformationGraph.tsx`) with SVG/PNG export.

---

## 6. Database Audit

- **Production dialect:** PostgreSQL (Neon), connected (`database_connected: true`).
- **ORM Models:** 25 SQLAlchemy models across 7 files (`user.py`, `material.py`, `process.py`, `transformation.py`, `safety.py`, `source.py`, `workspace.py`) plus 7 enums in `enums.py`.
- **Alembic Migrations:**
  1. `0001_initial_schema.py`
  2. `0002_pgvector_and_auth_sessions.py` (pgvector HNSW + session/revocation tables)
  3. `0003_google_oauth.py` (nullable `password_hash`, unique `google_sub`)
- **CI Verification:** PostgreSQL 16 (`pgvector/pgvector:pg16`) upgrade test verifying `0002 -> 0003` preserves existing user rows and enforces `google_sub` uniqueness passes on `main`.

---

## 7. Security & Reliability Audit

- **Auth defaults:** `demo_login_enabled: false` and `google_auth_enabled: false` in production (matches policy). Unauthenticated `/api/v1/auth/me` and `/api/v1/dashboard` both return **HTTP 401**. Nonexistent material returns **HTTP 404**.
- **Headers:** `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`, route-scoped CSP.
- **Scanner hardening:** MIME/magic-format match, pixel bomb protection, sanitized filenames.
- **AI safety:** Pre-LLM refusal gating + post-generation output filter; blocked queries never invoke external LLMs.
- **Reliability gaps:** No Redis (`not_configured`) means distributed rate limiting and shared caching are inactive in multi-worker scenarios; free-tier Render cold starts apply.

---

## 8. Production Verification Results

| Check | Target | Result |
|---|---|---|
| `GET /api/v1/health` | `https://matterx.vercel.app/api/v1/health` | **PASS** — HTTP 200, `database_connected: true`, `postgresql`, 35 materials, 28 routes |
| `GET /api/v1/health/metrics` | `https://matterx.vercel.app/api/v1/health/metrics` | **PASS** — HTTP 200, TTLCache stats exposed |
| `GET /api/v1/categories` | Production API | **PASS** — 11 categories returned |
| `GET /api/v1/sources/adapters` | Production API | **PASS** — 7 adapters reported (3 available, 2 require key, 2 restricted) |
| `GET /api/v1/sources/provenance-summary` | Production API | **PASS** — 23 sources, 11 quantitative LCI, 30 qualitative |
| `GET /api/v1/auth/me` (unauth) | Production API | **PASS** — HTTP 401 |
| `GET /api/v1/dashboard` (unauth) | Production API | **PASS** — HTTP 401 |
| `GET /api/v1/materials/pet` | Production API | **PASS** — HTTP 200 |
| `GET /api/v1/materials/pet/related` | Production API | **PASS** — HTTP 200 |
| `GET /api/v1/materials/nonexistent-xyz` | Production API | **PASS** — HTTP 404 |
| `GET /api/v1/openapi.json` | Production API | **PASS** — 42 paths |
| All 10 frontend routes | `https://matterx.vercel.app/*` | **PASS** — All HTTP 200 |
| Live PR #31 marker check | `https://matterx.vercel.app/` | **PASS** — Contains `Polymers`, `Composites`, `Helical Chain Motif`, `Illustrative`, `Materials Index` |

### Test Suite Execution Summary
| Suite | Executed Where | Result |
|---|---|---|
| Backend `pytest` | Local (`backend\.venv\Scripts\python.exe -m pytest backend\tests -q`) | **PASS** — `99 passed, 1 warning in 13.48s` |
| Backend `ruff check app tests` | GitHub Actions CI run `52903835096` (`e8c4586`) | **PASS** |
| Backend `ruff check backend` | Local (includes `alembic/`) | **1 minor error** — `I001` import sorting in `backend/alembic/versions/0003_google_oauth.py:8:1` |
| PostgreSQL 16 + `pgvector` migration check | GitHub Actions CI run `52903835096` (`e8c4586`) | **PASS** |
| Frontend typecheck, ESLint, Next.js build, 12 Playwright E2E tests | GitHub Actions CI run `52903835096` (`e8c4586`) | **PASS** |
| Local `npm run typecheck && npm run lint` | Local shell (`frontend/`) | **PASS** — `tsc --noEmit` & `eslint .` exited 0 (zero errors/warnings) |

---

## 9. Feature Completeness Matrix

| Feature | Existing implementation | Verification evidence | Status | Remaining work | Priority |
|---|---|---|---|---|---|
| Global design system (Obsidian Monograph / Archival Paper) | PR #26 merged (`48b13fd`) | CI pass + live HTTP 200 | COMPLETE | None | — |
| Homepage & 3D molecular hero centerpiece | PR #27 & #31 merged (`e8c4586`) | Live HTML + CI pass | NEEDS IMPROVEMENT | Fix `composites-laminates` → `composites` link; minor desktop scale/mobile scrim polish | P0 |
| Material Explorer (`/explorer`) | `ExplorerClient.tsx` + `/api/v1/materials` | Live HTTP 200 + E2E | NEEDS IMPROVEMENT | Align `<select>` caret/vertical centering | P2 |
| Material Dossier (`/materials/[slug]`) | Detail page, composition chart, relationship graph | Live HTTP 200 + E2E | NEEDS IMPROVEMENT | Fix long IUPAC name orphan wrap | P2 |
| Transformations & Graph Export (`/transformations`) | React Flow + SVG/PNG export | CI E2E + code inspection | COMPLETE | None critical | — |
| Route Compare (`/compare`) | 2–4 route matrix, diff toggle, share URL, LCI notes | CI E2E + live HTTP 200 | COMPLETE | None critical | — |
| Research Assistant (`/assistant`) | `research_service.py` + `AssistantClient.tsx` | Live API + pytest + E2E | PARTIAL | Configure free-tier LLM/embeddings if desired; add claim-level citation inline markers; fix badge wrap | P1 |
| Material Scanner (`/scanner`) | Upload validation, camera picker, canvas quality checks, ASTM D7611 lookup | Live HTTP 200 + pytest + E2E | PARTIAL | Automated OCR/resin-symbol recognition; optional live vision provider | P2 |
| Auth & Session Management | Email/password, refresh rotation, revocation, CSRF, Google OAuth code (disabled) | Production 401 checks + pytest + PG CI | COMPLETE | Google OAuth remains disabled per policy | — |
| Dashboard & Collections (`/dashboard`) | DB-backed saved/recent/history + `localStorage` collections | Live HTTP 200 + E2E | PARTIAL | Persist research collections in PostgreSQL for cross-device sync | P2 |
| Engineering & LCI Screening (`/engineering`) | Property ranges, substitution, partial LCI matrix, share URL | Live HTTP 200 + pytest + E2E | NEEDS IMPROVEMENT | Align `<select>` caret; expand quantitative LCI dataset beyond 11 metrics | P1 |
| Methodology & Governance (`/methodology`) | Live provenance summary, evidence tiers, client-side draft builder | Live API + E2E | PARTIAL | Add backend review queue for scientific correction submissions | P3 |
| External Adapters | 7 adapters (3 available, 2 require keys, 2 policy-restricted) | Live `/sources/adapters` | PARTIAL | Configure optional free keys (`MATERIALS_PROJECT_API_KEY`, `LCA_COMMONS_API_KEY`, Crossref polite email) | P2 |
| Distributed Rate Limit & Cache | Redis sliding-window + in-memory `TTLCache` | `/health/metrics` + pytest | PARTIAL | Configure free-tier Redis (e.g., Upstash) if scaling beyond 1 worker | P2 |
| CI/CD & PostgreSQL Schema Testing | GitHub Actions (`pgvector:pg16`, pytest, ruff, build, 12 E2E) | Run `52903835096` `success` | NEEDS IMPROVEMENT | Fix Ruff `I001` in `0003_google_oauth.py`; consider enabling branch protection | P1 |

---

## 10. Confirmed Outstanding Bugs

*(Phase A resolved both functional/lint bugs and the visual QA polish items via PR #32 `875ec7b` and PR #33 `b49fd75`; CI runs `52905307825` & `52906306733` both `success`.)*

1. ~~**P0 — Broken category filter link (`MolecularCanvas.tsx:68`)**~~ — **FIXED in PR #32 (`875ec7b`)** and verified live (`/explorer?category=composites` returns 2 composite materials).
2. ~~**P1 — Ruff `I001` import-sort lint failure (`0003_google_oauth.py:8`)**~~ — **FIXED in PR #32 (`875ec7b`)**; `ruff check backend` passes cleanly.
3. ~~**P2 — Visual polish items (IUPAC wrap, Assistant badges, hero Composites framing, mobile scrim)**~~ — **FIXED in PR #32 (`875ec7b`) & PR #33 (`b49fd75`)**. IUPAC wrapping & single-line badges verified PASS live.
4. **Remaining minor UI quirk (P3):** On Chromium WebView (`final_step_86.png`), native `<select>` controls on `/explorer` and `/engineering` still rendered a UA triangle `▼` alongside the custom chevron `⌄` with slightly high text alignment despite `appearance: none`. Replace with a custom accessible listbox component in a future polish pass if needed.

---

## 11. Prioritized Remaining Roadmap

Only **4 focused phases** genuinely remain (no duplicate phases for already-working features):

### Phase A — Quick Bugfix & Polish Pass *(Complexity: Low — 1 small PR)*
- **Objective:** Fix the confirmed broken `composites` link, Ruff `I001` in `0003_google_oauth.py`, and the 4 minor visual QA polish items.
- **Files:** `frontend/src/components/home/MolecularCanvas.tsx`, `frontend/src/components/home/MatterxEntryExperience.tsx`, `backend/alembic/versions/0003_google_oauth.py`, `frontend/src/app/materials/[slug]/page.tsx`, `frontend/src/components/materials/ExplorerClient.tsx`, `frontend/src/app/engineering/page.tsx`, `frontend/src/components/assistant/AssistantClient.tsx`.
- **Acceptance criteria:** Clicking `Composites` on `/` filters `/explorer` to the 2 real composite materials; `ruff check backend` exits 0; visual QA polish verified.

### Phase B — Catalog, Provenance & Adapter Expansion *(Complexity: Medium)*
- **Objective:** Expand scientific coverage beyond 35 materials / 28 routes / 11 quantitative LCI metrics, strictly using attributed public sources.
- **Existing reuse:** `backend/app/db/seed_materials.py`, `seed_routes.py`, `provenance_service.py`, `adapters/`.
- **Changes:** Add peer-reviewed/public-domain entries for priority gaps (e.g., textiles, composites, organics, e-waste), configure optional free keys (`MATERIALS_PROJECT_API_KEY`, `LCA_COMMONS_API_KEY`, Crossref polite-pool `mailto`), and keep every missing value explicitly null.
- **Acceptance criteria:** Zero fabricated DOIs or interpolated values; `/sources/provenance-summary` reflects new attributed entries; pytest + CI green.

### Phase C — Production AI, Redis & Scanner OCR Readiness *(Complexity: Medium–High)*
- **Objective:** Move `/assistant`, `/scanner`, and rate limiting beyond single-worker/deterministic-only defaults using zero-cost/free-tier options where available.
- **Changes:** Optional free-tier Redis (`REDIS_URL`) for shared rate limiting; optional free-tier OpenAI-compatible LLM/embedding provider with strict grounding tests; client-side/lightweight OCR or resin-symbol helper (e.g., WASM Tesseract.js) explicitly preserving uncertainty warnings; if live camera streaming is ever added, update `Permissions-Policy` to `camera=(self)`.
- **Acceptance criteria:** `/health` reflects active Redis/provider status cleanly; safety refusal tests continue to block operational prompts before LLM invocation.

### Phase D — Persistent Research Workspace & Moderation Queue *(Complexity: Medium)*
- **Objective:** Upgrade `localStorage`-only research collections (`/dashboard`) and client-side correction drafts (`/methodology`) to PostgreSQL-backed models with admin review gating.
- **Database:** One Alembic migration (`0004_collections_and_submissions.py`) only when ready to build this phase.
- **Acceptance criteria:** Cross-device persistence for authenticated collections; human-reviewed submission queue never mutates curated scientific records automatically.

---

## 12. Recommended Next Development Phase

Start with **Phase A (Quick Bugfix & Polish Pass)** — it is tiny, low-risk, and fixes the one real functional bug (`composites-laminates` → `composites`) plus the Ruff lint error in `alembic/` and all 4 visual QA notes. Then proceed to **Phase B** (material/LCI data expansion) for the highest scientific value.

---

## 13. CV-Ready Achievements (Evidence-Backed)

- Engineered and deployed **MATTERX** (`matterx.vercel.app`), a full-stack material-science intelligence platform using Next.js/React/TypeScript, FastAPI, SQLAlchemy, Alembic, and Neon PostgreSQL (`pgvector`).
- Designed a normalized scientific schema with **25 ORM models**, **3 Alembic migrations**, **42 REST API endpoints**, **35 curated materials**, **28 transformation pathways**, and **23 attributed sources** (`14` peer-reviewed experimental).
- Built a safety-gated RAG/deterministic research assistant (`pgvector` cosine distance + keyword boost + pre-LLM refusal filtering) that prevents hallucinated citations and blocks hazardous operational prompts.
- Implemented an **Obsidian Monograph** editorial design system, interactive React Flow pathway graphs with SVG/HiDPI PNG export, material relationship networks, and a procedural 3D molecular hero canvas with reduced-motion accessibility.
- Hardened backend/frontend security (session rotation, revocation, CSRF, rate limiting, MIME/decompression-bomb scanner checks, strict CSP) with **99 passing pytest tests** and **12 Playwright E2E tests** verified in GitHub Actions against PostgreSQL 16 (`pgvector`).

---

## 14. Known Limitations & Risks

1. **Non-operational safety boundary:** No DIY recipes, reagent ratios, or process-control instructions for hazardous operations.
2. **Incomplete LCA scope:** 11 quantitative LCI metrics and 30 qualitative observations do **not** represent full ISO 14040/14044 LCAs.
3. **Visual identification limits:** Photographs cannot determine exact polymer grades, additives, flame retardants, or alloy stoichiometry.
4. **Illustrative 3D motifs:** Homepage molecular canvas structures are conceptual geometric motifs, not experimentally verified atomic coordinates.
5. **Free-tier operational limits:** Single-worker in-memory cache/rate-limit fallback (no Redis configured), Render free-tier cold starts, and no external LLM/vision keys configured in production.
6. **Branch protection not enabled:** `main` currently accepts direct pushes without enforced required-check protection rules.


---

## 15. Phase B Completion Addendum (2026-12-31 — PR #34 `da26522`)

Phase B expanded MATTERX's scientific intelligence and curated catalog with **zero Alembic schema migrations**, **zero fabricated DOIs/data**, and **zero paid APIs**.

### Verified Production Counts (`https://matterx.vercel.app`)
| Metric | Pre-Phase B | Post-Phase B (Verified Live) | Delta |
|---|---:|---:|---:|
| Curated Materials | 35 | **45** | +10 |
| Transformation Routes | 28 | **42** | +14 |
| Routed Materials | 24 | **38** | +14 (9/11 original gaps closed) |
| Registered Sources | 23 | **30** | +7 |
| Material Properties | — | **86** | exposed via API |
| Verified Quantitative LCI Metrics | 11 | **14** | +3 |
| Qualitative Environmental Observations | 30 | **45** | +15 |
| Secondary Products | 19 | **22** | +3 |

### Evidence Tier Breakdown (Live `/api/v1/sources/provenance-summary`)
- `peer_reviewed_experimental`: **17**
- `secondary_reference`: **8**
- `technical_documentation`: **3**
- `government_institutional`: **2**

### Newly Added Materials (10)
`pla`, `pmma`, `ptfe`, `peek`, `epoxy-resin`, `silicone-pdms`, `titanium-ti-6al-4v`, `gfrp`, `bamboo`, `graphite-anode`

### Newly Added Transformation Routes (14)
`mild-steel-eaf-remelting`, `natural-rubber-reclaiming-devulcanization`, `sbr-cryogenic-grinding-devulcanization`, `epdm-mechanical-grinding-reclaiming`, `borosilicate-glass-segregated-cullet`, `ceramic-crushed-aggregate-downcycling`, `nylon-textile-depolymerization-caprolactam`, `wood-cascading-chip-remanufacturing`, `hemp-fibre-retting-biocomposite`, `pla-industrial-composting-hydrolysis`, `pmma-thermal-depolymerization-mma`, `gfrp-mechanical-cement-coprocessing`, `titanium-var-remelting-recycling`, `epoxy-thermoset-solvolysis-lab`

### Backend, Adapter & Frontend Upgrades
- `OpenLiteratureAdapter`: deduplicates OpenAlex results using `deduplicate_literature_records()`.
- `GET /api/v1/sources/adapters/{adapter_name}/search`: caches successful lookups in `catalog_cache` (TTL 300s).
- `GET /api/v1/sources/provenance-summary`: adds `routed_materials_count`, `unrouted_materials_count`, and `material_property_count`.
- Dynamic material/route/property counts surfaced on `/`, `/explorer`, `GlobalSearchModal`, and `/methodology`.
- Added `backend/tests/test_phase_b_expansion.py`; updated unrouted-material safety UX contract test to pure reagent `ethylene-glycol`.

### Verification Summary
- Local: `ruff check backend` (**All checks passed!**), `pytest backend/tests` (**103 passed, 1 warning in 8.73s**), `npm run typecheck`, `npm run lint`, `npm run build` (**12/12 pages PASS**).
- PR #34 CI: **5/5 checks PASS** (PostgreSQL 16 `pgvector`, Ruff, pytest, typecheck, ESLint, build, 12 Playwright E2E, hygiene, Vercel).
- Production: Render auto-seeded Neon PostgreSQL (`45` materials, `42` routes, `30` sources, `86` properties, `14` quant LCI, `45` qualitative); sampled new endpoints (`pla`, `pmma`, `titanium-ti-6al-4v`, `gfrp`, `graphite-anode`, `mild-steel-eaf-remelting`, `pmma-thermal-depolymerization-mma`) all **HTTP 200**.
- Phase B does **not** activate Redis, LLM, embedding, vision, Google OAuth, or DB-backed contribution moderation (reserved for Phases C & D).


---

## 16. Phase C Completion Addendum (2026-12-31 — PR #35 `a7e289c`)

Phase C delivered provider-independent, zero-cost AI observability, hybrid semantic search, RAG citation/contradiction verification, offline ASTM D7611/label parsing, optional Redis distributed caching, and AI evaluation tests — with **zero paid APIs** and **zero Alembic migrations**.

### Implemented Stages (C1–C6)
- **C1 — AI Observability (`backend/app/core/ai_metrics.py`, `health.py`):** Bounded, zero-secret `ai_telemetry` tracking requests, errors, fallbacks, latency, and tokens; exposed on `/api/v1/health/metrics`.
- **C2 — Semantic Search & Embedding Status (`backend/app/api/v1/research.py`):** Added `GET /api/v1/research/status` (`vector_dimension: 128`, `indexed_chunks: 87`, `pgvector_hybrid`) and `GET /api/v1/research/semantic-search` with explicit non-proof similarity disclaimer.
- **C3 — Scientific RAG Verification (`backend/app/services/rag_validation.py`, `research_service.py`):** Added `validate_citations`, `sanitize_unverified_dois`, `summarize_evidence_tiers`, `detect_contradictions`, and stopword filtering in `_retrieve_chunks`. Surfaced on `/assistant`.
- **C4 — Offline Printed Label / Resin-Code Parser (`scanner_service.py`, `api/v1/scanner.py`, `scanner/page.tsx`):** Added `POST /api/v1/scanner/parse-label` handling `#1–#7`, `EN 13432`/`ASTM D6400`, `ALU`, `FE`, `PAP`, and engineering polymers with confidence, ambiguity warnings, and `requires_human_confirmation: true`.
- **C5 — Optional Redis Distributed Cache (`backend/app/core/cache.py`):** Upgraded `TTLCache` with bounded Redis write-through (`matterx:cache:`, `max_connections=8`) and automatic in-memory fallback when `REDIS_URL` is unset or unreachable.
- **C6 — AI Evaluation & Safety Suite (`backend/tests/test_phase_c_ai_eval.py`):** 7 tests covering hallucinated-DOI rejection, contradiction detection, semantic search, grounded/unknown/prompt-injection queries, label-parser ambiguity, and unreachable-Redis fallback.

### Verification Summary
- Local: `ruff check backend` (**All checks passed!**), `pytest backend/tests` (**110 passed, 1 warning in 8.54s**), `npm run typecheck`, `npm run lint`, `npm run build` (**12/12 pages PASS**).
- CI: PR #35 (**5/5 checks PASS**) & post-merge `main` run `52909003406` (**`success`**).
- Production (`https://matterx.vercel.app`): **45 OpenAPI paths** (`+3`); live probes verified HTTP 200 on `/research/status`, `/research/semantic-search`, `/scanner/parse-label`, and `/health/metrics`.
- Provider flags remain safely disabled (`llm_configured: false`, `embedding_configured: false`, `vision_configured: false`, `redis_status: "not_configured"`, `google_auth_enabled: false`) until optional free-tier keys are configured by the operator.


---

## 17. Phase D Completion Addendum (2026-12-31 — PR #36 `dcdfddc` & PR #37 `d865faa`)

### Delivered Stages
- **D1–D2 — Canonical Brand Identity & Metadata (`dcdfddc`):** Standardized on the approved 3-facet split isometric cube mark (`#3DD6B5`, `#2A9D8F`, `#1F6F68`); added `frontend/public/brand/{matterx-mark,matterx-lockup-dark,matterx-lockup-light}.svg`, `docs/BRAND_GUIDELINES.md`, and enriched `layout.tsx` metadata (`metadataBase`, `title.template`, `openGraph`, `twitter`, `icons`).
- **D3–D4 — Google Sign-In Status & Setup Guide (`dcdfddc`):** Cryptographic ID-token verification (`google_auth_service.py`), `0003_google_oauth.py`, `/api/v1/auth/google`, `/api/v1/auth/google/link`, and `GoogleSignInButton.tsx` are **implementation-complete & merged**, and **production-activation-blocked** pending manual Google Cloud Console credentials (`google_auth_enabled: false`). Complete configuration instructions in `docs/GOOGLE_OAUTH_SETUP.md`.
- **D5 — Persistent Research Collections (`d865faa`):** Added `ResearchCollection` model (`research_collections` table), reversible Alembic migration `0004_research_collections.py` (4 total migrations), strictly user-scoped `/api/v1/dashboard/collections` (`GET/POST/PATCH/DELETE`), cross-user isolation + upgrade/downgrade tests (`test_phase_d_collections.py`), and cloud/local sync in `ResearchCollectionsPanel.tsx`.
- **D6 — Live Source & Evidence Registry (`d865faa`):** Added searchable `SourceRegistryCard.tsx` on `/methodology` backed by live `GET /api/v1/sources` exposing all 30 registered sources, evidence tiers, DOIs, external links, and license terms.

### Verification Summary
- Local: `ruff check backend` (**All checks passed!**), `pytest backend/tests` (**113 passed, 1 warning in 14.78s**), `npm run typecheck`, `npm run lint`, `npm run build` (**12/12 pages PASS**).
- CI: PR #36 (**5/5 PASS**, post-merge `52910051866` `success`) & PR #37 (**5/5 PASS**, PostgreSQL 16 `pgvector` upgraded through `0004_research_collections`).
- Live Production (`https://matterx.vercel.app`): **47 OpenAPI paths** (`+2`), all 4 brand SVGs HTTP 200, OG metadata verified, unauthenticated `GET /api/v1/dashboard/collections` returns HTTP 401.
- Honest OAuth status: **Do not mark Google Sign-In live until real Google Cloud Console credentials are configured and verified end-to-end.**


---

## 18. Phase E Completion Addendum (2026-12-31 — PR #38 `5a2ecca`)

See [PHASE_E_COMPLETION_REPORT.md](./PHASE_E_COMPLETION_REPORT.md) and [PHASE_E_BASELINE_AUDIT.md](./PHASE_E_BASELINE_AUDIT.md) for full details.
- **Delivered:** E0 baseline audit, E1 OAuth security verification, E3 `GET /api/v1/routes/{route_ref}/feasibility` (real constraints, hazards, controls, non-ISO-LCA disclosure, deduplicated linked sources, alternative routes), and E5 controlled read-only collection sharing (`0005_collection_sharing.py`, `secrets.token_urlsafe(32)`, revocation, expiry, zero owner PII).
- **Verified Live:** **50 OpenAPI paths**, **5 Alembic migrations** (`0001`–`0005`), **116 backend tests**, `commercial` & `lab_scale` feasibility probes HTTP 200, invalid share token HTTP 404.
- **PR #38 CI:** **5/5 checks PASS** (PostgreSQL 16 `pgvector` upgrade through `0005_collection_sharing`, Ruff, pytest, typecheck, ESLint, build, 12 Playwright E2E, hygiene, Vercel).


---

## 19. Logo Correction & E2/E6/E7 Verification Addendum (2026-12-31 — PR #41 `35f9df6`)

- **Approved 4-Fold Woven Knot Logo (`PR #41` → `35f9df6`):** Replaced the incorrect 3-facet split isometric cube logo everywhere with the approved **3rd symbol from the 1st row** of the user-uploaded reference sheet (4 symmetric curved blades rotated at `0°`, `90°`, `180°`, `270°` around `(50, 50)` framing a circular central aperture; canonical path `M6 22 C6 9 16 4.5 28 7.5 C45 12 57.5 25.5 61 41.5 C53.5 34 42 32 30.5 36.5 C25 38.5 20.5 41.5 17 43.2 C10.5 41 6 33 6 22 Z`).
- **Updated Files (8):** `frontend/public/favicon.svg`, `frontend/public/brand/{matterx-mark,matterx-lockup-dark,matterx-lockup-light}.svg`, `frontend/src/components/ui/Logo.tsx` (`MATTERX_BLADE_PATH`), `frontend/src/components/home/MatterxCinematicIntro.tsx`, `frontend/src/app/globals.css`, and `docs/BRAND_GUIDELINES.md`. Zero remaining cube-logo references in `frontend/`.
- **Live Production Verification (`https://matterx.vercel.app`):** All 4 brand SVGs return HTTP 200 with `hasNew=True`, `hasOld=False`. Live browser QA passed across Desktop `1440×900` & Mobile `390×844` in dark & light themes (E8 intro 4-blade assembly, `Skip Intro →`, header/footer logo contrast).
- **E2 / E6 Status (Reused & Verified — No Duplication):** Existing multi-material screening/comparison/substitution APIs (`/api/v1/engineering/{screen,compare,substitute/{ref}}`, `/api/v1/routes/compare`, `/api/v1/routes/{route_ref}/feasibility`) and E6 security/reliability controls (JWT/session rotation, CSRF, rate limiting, MIME/decompression-bomb scanner checks, CSP, strict error envelopes, zero paid infra) remain verified live. Google OAuth remains honestly **implementation-complete & safely disabled** pending manual Google Cloud Console credentials (`docs/GOOGLE_OAUTH_SETUP.md`).
- **E7 All-10-Route Live Sweep (`1440×900`):** `/`, `/explorer`, `/materials/pet`, `/transformations`, `/compare`, `/assistant`, `/scanner`, `/dashboard`, `/engineering`, `/methodology` — **10/10 PASS** (HTTP 200, `h1` rendered, corrected 4-fold logo in header, zero horizontal overflow, zero console JS errors).
- **CI:** PR #41 **5/5 checks PASS** (Run `52914788274`: Backend pytest/Ruff/PG16, Frontend typecheck/ESLint/build/Playwright E2E, Git Hygiene & Secrets, Vercel, Vercel Preview Comments).
