# MATTERX — Roadmap Completion Audit

**Audit Date:** 2026-12-30  
**Audited Baseline Commit:** `313d0e185c1467ba7468d974a50e3ffb2a49fbb3` (`origin/main`, PR #14 merged)  
**Working Tree:** Clean (no uncommitted changes)  
**Policy:** Strictly free / open-source technologies only (`docs/FREE_TECHNOLOGY_AUDIT.md`).

> **Classification Key**
> - **COMPLETE**: Implemented in code, backed by tests or verified runtime behavior.
> - **PARTIAL**: Core functionality exists, but important roadmap capabilities or UI wiring are missing.
> - **NOT IMPLEMENTED**: Not present in the codebase.
> - **BLOCKED**: Requires unavailable paid infrastructure, external credentials, or explicit user approval.

---

## Summary Table

| Phase | Domain | Status | Notes |
|---|---|---|---|
| **1–3** | Foundation, Catalog, Pathways, UI/UX Redesign, Auth | **COMPLETE** | 35 materials, 28 routes, 25 ORM tables, dark instrument theme + light toggle, Google Sign-In code + migration `0003_google_oauth` (prod flag disabled). |
| **4–5** | Core UX Polish, Global Search (`Ctrl+K`), Glossary, Shareable Compare, Printable Dossiers | **COMPLETE** | Merged in PR #11 (`63896c5`); Playwright E2E covers core flows (`10/10` reported in PR #13). |
| **6** | Scientific Intelligence & Provenance | **PARTIAL** | 7 adapters registered (`pubchem`, `materials_project`, `polyinfo`, `matweb`, `lca_commons`, `open_literature`, `semantic_scholar`), 6-tier `EVIDENCE_CLASSIFICATIONS`, DOI normalization, dedup & validation (`provenance_service.py`). **Gap:** `provenance-summary` API exists but is not yet surfaced in UI; `Materials Project` requires free account key. |
| **7** | Advanced Material Discovery | **PARTIAL** | Search by name/formula/CAS/alias, category/safety/evidence/route filters, table/card toggle, and `GET /api/v1/materials/{ref}/related`. **Gap:** Related materials endpoint is not yet rendered on `/materials/[slug]`. |
| **8** | Transformation Intelligence | **PARTIAL** | 28 routes across 24 materials, 6 process categories, React Flow graph + mobile list view, legend, sort/filter, safety gating. **Gap:** 11 specialty materials lack peer-reviewed routes; no graph SVG/PNG export yet. |
| **9** | Research Intelligence 2.0 | **PARTIAL** | Hybrid `pgvector(128)` / SQLite JSON cosine + keyword retrieval, deterministic fallback, optional Ollama/OpenAI-compat hook, input/output safety filters, external OpenAlex metadata lookup. **Gap:** No claim-level exportable research report (Markdown/JSON), no client-side research-session history, no dedicated knowledge-gap/evidence-tier summary header in UI. |
| **10** | Engineering & Sustainability Intelligence | **PARTIAL** | Side-by-side route comparison (`2–4` routes), `Differs` highlighting, Recharts bars, quantitative vs qualitative `EnvironmentalMetric` separation, shareable `?routes=` URLs. **Gap:** No explicit trade-off summary matrix or system-boundary/assumption disclosure block in Compare UI; limited quantitative LCI coverage (6 traced materials; `LCA_COMMONS_API_KEY` not set). |
| **11** | Research Workspace | **COMPLETE** | Authenticated dashboard with saved materials, saved routes, recent views, search history, and Link Google Account UI. |
| **12** | Advanced Material Scanner | **PARTIAL** | Streaming-capped multipart upload (`413`/`422`), Pillow decompression-bomb guard, drag-and-drop preview, epistemic limitations banner, manual search redirect. **Gap:** No client-side image-quality diagnostics (dimensions/resolution/aspect warning), no recycling resin-code quick lookup (`#1 PET`–`#7 Other`), no local scan history, no local OCR/ML (kept optional to avoid bloating free-tier deployment). |
| **13** | Scientific Visualization & Knowledge Graph | **PARTIAL** | `TransformationGraph.tsx` (`@xyflow/react`), `MaterialCompositionChart.tsx` (`recharts`), Compare bar chart (`recharts`). **Gap:** No downloadable SVG/PNG export on graphs, no interactive related-material neighbor navigation panel on dossiers. |
| **14** | Production Reliability & Performance | **PARTIAL** | `TTLCache` (`backend/app/core/cache.py`), `RedisSlidingWindowLimiter` with in-memory fallback, security headers, JSON logging, `X-Request-ID`, `/health`, `/health/live`, `/health/ready`, GitHub Actions CI, Neon PG18 snapshot `pre-0003-release`. **Gap:** `docs/API.md` missing PR #10/#14 endpoints; no explicit multi-worker cache limitation note in API/architecture docs. |
| **15** | Public Launch & Ecosystem | **PARTIAL** | Legal/safety policies in `docs/`, `FREE_TECHNOLOGY_AUDIT.md`, production deployment live at `https://matterx.vercel.app`. **Gap:** No public `/methodology` route in the frontend explaining scientific evidence tiers, free data sources, epistemic limits, and contribution review policy; docs missing `MASTER_ROADMAP.md`, `SCIENTIFIC_DATA_GOVERNANCE.md`, `DATA_SOURCES.md`, `DEVELOPMENT_STATUS.md`. |

---

## Detailed Evidence by Area

### Backend API & Services
- **Auth & Google OAuth (`COMPLETE` locally, prod flag `BLOCKED` pending approval):**
  - [auth.py](file:///C:/projects/MATTERX/backend/app/api/v1/auth.py) — `/register`, `/login`, `/demo`, `/refresh`, `/logout`, `/logout-all`, `/verify-email`, `/forgot-password`, `/reset-password`, `/me`, `/google`, `/google/link`.
  - [google_auth_service.py](file:///C:/projects/MATTERX/backend/app/services/google_auth_service.py) — `google-auth[requests]` with 10-min bounded cert cache.
  - [0003_google_oauth.py](file:///C:/projects/MATTERX/backend/alembic/versions/0003_google_oauth.py) — nullable `password_hash`, unique indexed `google_sub`.
  - Production `GOOGLE_OAUTH_ENABLED` intentionally remains `false` until approved.
- **Materials & Discovery (`PARTIAL` — API complete, UI wiring pending):**
  - [materials.py](file:///C:/projects/MATTERX/backend/app/api/v1/materials.py) — `/materials`, `/materials/search`, `/materials/{ref}`, `/materials/{ref}/routes`, `/materials/{ref}/pubchem-preview`, **`/materials/{ref}/related`**.
  - Tests: `backend/tests/test_phase7_14_discovery_and_cache.py`.
- **Sources & Provenance (`PARTIAL` — API complete, UI wiring pending):**
  - [sources.py](file:///C:/projects/MATTERX/backend/app/api/v1/sources.py) — `/sources`, **`/sources/provenance-summary`** (180s `TTLCache`), `/sources/adapters`, `/sources/adapters/{name}/search`.
  - [provenance_service.py](file:///C:/projects/MATTERX/backend/app/services/provenance_service.py) — 6-tier `EVIDENCE_CLASSIFICATIONS`, `normalize_doi`, `deduplicate_literature_records`, `validate_property_record`.
  - [adapters/__init__.py](file:///C:/projects/MATTERX/backend/app/services/adapters/__init__.py) — 7 adapters (`pubchem`, `materials_project`, `polyinfo`, `matweb`, `lca_commons`, `open_literature`, `semantic_scholar`).
  - Tests: `backend/tests/test_phase6_adapters_and_provenance.py`, `backend/tests/test_adapters.py`.
- **Research Assistant (`PARTIAL`):**
  - [research_service.py](file:///C:/projects/MATTERX/backend/app/services/research_service.py) — pgvector cosine `<=>` / SQLite JSON cosine fallback, lexical term boost, safety refusal + output enforcement, optional Ollama/OpenAI-compat hook (`LLM_PROVIDER=none` default).
  - [AssistantClient.tsx](file:///C:/projects/MATTERX/frontend/src/components/assistant/AssistantClient.tsx) — suggested questions, formatted markdown, adapter status badges, clear response.
- **Scanner (`PARTIAL`):**
  - [scanner_service.py](file:///C:/projects/MATTERX/backend/app/services/scanner_service.py) — magic-byte/MIME validation, pixel decompression bomb protection, honest `VISION_PROVIDER=none` response.
  - [scanner/page.tsx](file:///C:/projects/MATTERX/frontend/src/app/scanner/page.tsx) — drag-and-drop, preview, remove, manual Explorer redirect.
- **Caching & Rate Limiting (`COMPLETE` for single-worker free tier):**
  - [cache.py](file:///C:/projects/MATTERX/backend/app/core/cache.py) — bounded LRU `TTLCache`.
  - [rate_limit.py](file:///C:/projects/MATTERX/backend/app/core/rate_limit.py) — `RedisSlidingWindowLimiter` with graceful `InMemorySlidingWindowLimiter` fallback.

### Frontend Routes & Visualizations
- `/` ([page.tsx](file:///C:/projects/MATTERX/frontend/src/app/page.tsx)) — Hero search, quick-jump chips, category grid, featured materials.
- `/explorer` — Filters, quick chips, sort, grid/table view.
- `/materials/[slug]` ([page.tsx](file:///C:/projects/MATTERX/frontend/src/app/materials/%5Bslug%5D/page.tsx)) — Sticky summary, copy formula/CAS, scrollable tabs, PubChem preview, Print export.
- `/transformations` — Graph/List toggle, legend, sort, mobile vertical flow.
- `/compare` ([CompareClient.tsx](file:///C:/projects/MATTERX/frontend/src/components/compare/CompareClient.tsx)) — 2–4 route comparison, `Differs` badge, `Highlight differences only`, `?routes=` URL sync, share button.
- `/assistant` — Research Q&A interface.
- `/scanner` — Image validation & manual search.
- `/dashboard` — Saved materials/routes, history, Google account linking.
- **Missing Route:** `/methodology` (public scientific methodology, evidence tiers, data provenance summary, free technology & contribution policy).

---

## Execution Plan (Focused, Free-Only PRs)

1. **PR-A — Phase 7 & 13: Related Materials Panel & Transformation Graph SVG Export**
   - Add `getRelatedMaterials` & `getProvenanceSummary` to `frontend/src/lib/api.ts` and types.
   - Render **Related Materials** discovery cards on `/materials/[slug]` consuming `/api/v1/materials/{ref}/related`.
   - Add native **Download SVG** export button to `TransformationGraph.tsx` (zero new dependencies).
2. **PR-B — Phase 9: Research Intelligence 2.0 (Export & Session History)**
   - Add **Export Report** (Markdown & JSON download) and **Recent Session History** (`localStorage`) in `AssistantClient.tsx`.
   - Add explicit evidence-mode banner (`Deterministic Retrieval` vs `RAG LLM`) and copy-citation helper.
3. **PR-C — Phase 10 & 12: Scanner Diagnostics + Resin Code Helper & Compare Trade-off Summary**
   - Scanner: client-side image dimension/resolution quality check, `#1 PET`–`#7 Other` resin code quick-lookup linking to `/materials/*`, and local scan history.
   - Compare: explicit **System Boundary & Data Assumptions** disclosure panel and missing-metric count summary.
4. **PR-D — Phase 15 & 14: Public `/methodology` Route & Complete Governance Docs**
   - Add `/methodology` page displaying live `GET /api/v1/sources/provenance-summary`, 6-tier evidence table, free-source policy, and navigation link in footer/sidebar.
   - Add/update `docs/API.md`, `docs/MASTER_ROADMAP.md`, `docs/SCIENTIFIC_DATA_GOVERNANCE.md`, `docs/DATA_SOURCES.md`, `docs/DEVELOPMENT_STATUS.md`, and `docs/ROADMAP_COMPLETION_AUDIT.md`.

All PRs strictly adhere to the zero-cost policy, preserve safety gating and scientific honesty, and follow **Implement → Test → Self-review → PR → Autonomous merge → Verify**.
