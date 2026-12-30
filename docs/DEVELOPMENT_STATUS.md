# MATTERX — Development Status

**Date:** 2026-12-30  
**Latest Verified `origin/main` before PR-D:** `1f01dc6`

## Merged PR Summary (This Cycle)
- **PR #10 (`43b597c`)** — Phases 1–3 UI/UX upgrade + Google Sign-In code + Alembic migration `0003_google_oauth` (prod flag disabled).
- **PR #11 (`63896c5`)** — Phase 4 core UX polish & Phase 5 (`Ctrl+K` Global Search, Glossary Tooltips, Shareable Compare URLs, Print-friendly Dossiers).
- **PR #12 (`364c386`)** — Phase 6 adapters (`materials_project`, `semantic_scholar`) & 6-tier `provenance_service.py`.
- **PR #13 (`fce7486`)** — `GlossaryTooltip` accessibility fix + 10-test Playwright E2E suite.
- **PR #14 (`313d0e1`)** — Bounded LRU `TTLCache`, `GET /api/v1/materials/{ref}/related`, `GET /api/v1/sources/provenance-summary`, `docs/FREE_TECHNOLOGY_AUDIT.md`.
- **PR #15 (`ea7e31f`)** — `docs/ROADMAP_COMPLETION_AUDIT.md`, Related Materials discovery panel on `/materials/[slug]`, standalone SVG export on `TransformationGraph.tsx`.
- **PR #16 (`a78eef8`)** — Phase 9 Research Assistant Markdown/JSON export, local session history (`localStorage`), one-click formatted citation copy.
- **PR #17 (`1f01dc6`)** — Phase 12 Scanner ASTM D7611 resin-code quick lookup (`#1`–`#7`), low-res check (`<400px`), local scan history; Phase 10 Compare System Boundaries & Missing-Data Disclosure.
- **PR #18 (in progress)** — Public `/methodology` route with live provenance summary, sidebar link, and updated governance docs (`API.md`, `SCIENTIFIC_DATA_GOVERNANCE.md`, `DATA_SOURCES.md`, `MASTER_ROADMAP.md`, `DEVELOPMENT_STATUS.md`).

## Known Limitations & Free-Tier Guardrails
- Google OAuth remains intentionally **disabled in production** (`google_auth_enabled: false`) pending explicit approval.
- Render Free Web Service sleeps after ~15 min idle (30–50s cold start).
- `TTLCache` is per-worker in-memory (appropriate for single-worker free deployments; Redis optional for multi-worker rate limiting).
- No paid AI/vision/OCR APIs enabled; deterministic retrieval and manual/resin-code lookup operate cleanly offline.
