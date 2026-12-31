# MATTERX — Phase E Baseline Audit (E0)

**Audit Timestamp:** 2026-12-31T11:17:00+05:30 (`2026-12-31T05:47:00Z`)  
**Verified `main` / `origin/main` HEAD:** `b9f76ef` (`docs(phase-d): record PR #36/#37 merges, live verification & completion addendum`)  
**Working Tree:** Clean  
**Open PRs:** 0  
**Latest Post-Merge CI:** Run `52910630524` (`b9f76ef`) — **`success`**  
**Alembic Migrations (4):** `0001_initial_schema`, `0002_pgvector_and_auth_sessions`, `0003_google_oauth`, `0004_research_collections`

## 1. Live Production Verification (`https://matterx.vercel.app`)
- **Database:** PostgreSQL (Neon), connected (`database_connected: true`).
- **Catalog:** `45` curated materials, `42` transformation routes (`38/45` routed, `7` unrouted), `30` registered sources (`17` peer-reviewed experimental, `8` secondary reference, `3` technical documentation, `2` government/institutional), `86` material properties, `14` verified quantitative LCI metrics, `45` qualitative environmental observations, `22` secondary products.
- **RAG / Vectors:** `retrieval_mode: "pgvector_hybrid"`, `vector_dimension: 128`, `87` indexed chunks (`lexical_hash_v1: 87`).
- **API Surface:** `47` OpenAPI paths.
- **Frontend Routes (10/10 HTTP 200):** `/`, `/explorer`, `/materials/pet`, `/transformations`, `/compare`, `/assistant`, `/scanner`, `/dashboard`, `/engineering`, `/methodology`.
- **Feature Flags (all zero-cost defaults):**
  - `pubchem_enabled: true`
  - `demo_login_enabled: false`
  - `google_auth_enabled: false` *(pending manual Google Cloud Console credentials — see `docs/GOOGLE_OAUTH_SETUP.md`)*
  - `llm_configured: false` (`llm_provider: "none"`)
  - `embedding_configured: false` (`embedding_provider: "none"`)
  - `vision_configured: false` (`vision_provider: "none"`)
  - `redis_status: "not_configured"`

## 2. E1 — Google OAuth Security Audit
- `backend/app/services/google_auth_service.py`: verifies cryptographic signature, `iss` (`accounts.google.com` / `https://accounts.google.com`), `aud` (`GOOGLE_CLIENT_ID`), expiry (`clock_skew_in_seconds=10`), non-empty `sub`, non-empty `email`, and `email_verified == True`, with explicit 10-minute bounded X.509 cert caching.
- `backend/app/api/v1/auth.py`: server-side token issuance, rotating refresh sessions, revocation tables, CSRF double-submit cookie checks, and strict account-linking rules.
- Public client ID only (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`); no client secrets exposed to frontend.
- Status: **Implementation-complete & safely disabled in production** until real credentials are configured.

## 3. Existing Capabilities Reused (No Duplication)
- Material property screening/comparison/substitution: `/api/v1/engineering/{screen,compare,substitute/{ref}}`.
- Route side-by-side comparison: `/api/v1/routes/compare`.
- Persistent user-owned collections: `/api/v1/dashboard/collections` (`0004_research_collections.py`).
- Source & evidence registry: `GET /api/v1/sources` + `SourceRegistryCard` on `/methodology`.
- Brand SVGs & Open Graph metadata: `/brand/matterx-*.svg`, `layout.tsx`, `docs/BRAND_GUIDELINES.md`.

## 4. Genuine Gaps Selected for Phase E Implementation
1. **E3 — Route Feasibility Assessment Endpoint:** `GET /api/v1/routes/{route_ref}/feasibility` synthesizing real maturity, scale, safety, input purity/contamination constraints, hazards, safety controls, quantitative vs. qualitative LCI metrics, and alternative routes on the same material — zero fabricated scores.
2. **E5 — Controlled Read-Only Collection Sharing:** Reversible Alembic migration `0005_collection_sharing.py` adding unguessable `share_token` (`secrets.token_urlsafe(32)`), `is_shared`, and `share_expires_at` on `research_collections`, plus `POST/DELETE /api/v1/dashboard/collections/{id}/share` and public read-only `GET /api/v1/dashboard/shared/{share_token}` (zero internal user IDs/emails leaked).
3. **E4 — Workspace Search & Share Controls:** Add client search filter + Share/Revoke controls to `ResearchCollectionsPanel.tsx`.
4. **E6–E7 — Final Verification & Browser QA:** Full backend/frontend tests, CI, live production verification across routes, themes, and viewports, plus `docs/PHASE_E_COMPLETION_REPORT.md`.
