# MATTERX — Development Status

**Date:** 2026-12-30  
**Latest Verified `origin/main` before PR #25:** `c8cd2db`

## Merged PRs Across This Roadmap Cycle (PR #10–#24)
- **PR #10 (`43b597c`)** — Phases 1–3 UI/UX upgrade + Google Sign-In code + Alembic migration `0003_google_oauth` (prod flag disabled).
- **PR #11 (`63896c5`)** — Phase 4 UX polish & Phase 5 (`Ctrl+K` Global Search, Glossary Tooltips, Shareable Compare, Print-friendly Dossiers).
- **PR #12 (`364c386`)** — Phase 6 adapters (`materials_project`, `semantic_scholar`) & 6-tier `provenance_service.py`.
- **PR #13 (`fce7486`)** — `GlossaryTooltip` accessibility fix + 10-test Playwright E2E suite.
- **PR #14 (`313d0e1`)** — Bounded LRU `TTLCache`, `GET /api/v1/materials/{ref}/related`, `GET /api/v1/sources/provenance-summary`, `FREE_TECHNOLOGY_AUDIT.md`.
- **PR #15 (`ea7e31f`)** — `ROADMAP_COMPLETION_AUDIT.md`, Related Materials panel on dossiers, standalone SVG export on `TransformationGraph.tsx`.
- **PR #16 (`a78eef8`)** — Phase 9 Research Assistant MD/JSON export, local session history, copy-citation button.
- **PR #17 (`1f01dc6`)** — Phase 12 Scanner ASTM D7611 resin codes (`#1`–`#7`), low-res check, local scan history; Compare LCI boundary disclosure.
- **PR #18 (`5ed94d3`)** — Public `/methodology` route, sidebar link, governance & API docs.
- **PR #19 (`a293214`)** — Phase 10 Engineering Intelligence (`/api/v1/engineering/{screen,substitute,compare}`, 4 tests, 3-tab `/engineering` UI).
- **PR #20 (`541c823`)** — Phase 10B shareable `/engineering` URLs + expanded **12-test** Playwright E2E suite.
- **PR #21 (`2fa4b60`)** — Phase 11 Research Workspace (`ResearchCollectionsPanel`: local collections, notes, JSON export, shareable compare links).
- **PR #22 (`c63bd07`)** — Phase 12 Scanner mobile camera capture (`capture="environment"`) & client-side canvas image quality diagnostics.
- **PR #23 (`bc6bfbb`)** — Phase 13 2× HiDPI PNG pathway export & interactive radial `MaterialRelationshipGraph` SVG on dossiers.
- **PR #24 (`c8cd2db`)** — Phase 14 `TTLCache` hit/miss metrics, `GET /api/v1/health/metrics`, `ROLLBACK_RUNBOOK.md`, and 3 new reliability tests (**99 backend tests**).
- **PR #25 (in progress)** — Phase 15 review-gated Scientific Correction & Source Draft Builder on `/methodology` + final status docs.

## Policy & Guardrails
- **100% Free-Only Stack:** Zero paid APIs, subscriptions, or new dependencies added across PRs #15–#25.
- **Production Google OAuth:** Intentionally remains **disabled** (`google_auth_enabled: false`) until explicitly approved.
- **Database Snapshot:** Neon PG18 manual snapshot `pre-0003-release` remains untouched.
