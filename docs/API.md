# MATTERX REST API Reference (`/api/v1`)

Interactive OpenAPI documentation is automatically served at `/docs` and `/redoc` when the FastAPI backend is running.

## Endpoints

| Method | Path | Auth / Limits | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Returns HTTP `200` (`status="ok"`) when DB is connected, or HTTP `503` (`status="unhealthy"`) when DB fails; reports config, `redis_status`, and `demo_login_enabled` flags |
| `GET` | `/api/v1/health/live` | Public | Lightweight liveness probe (`status="alive"`) without DB dependency |
| `GET` | `/api/v1/health/ready` | Public | Readiness probe checking DB connectivity and optional Redis `PING` |
| `GET` | `/api/v1/health/metrics` | Public | Non-sensitive runtime & `TTLCache` diagnostics (uptime, hit rate, counts; zero secrets) |
| `POST` | `/api/v1/auth/register` | Public (Rate limited: 5/min) | Register user, create verification token, set HttpOnly cookies, and return token envelope |
| `POST` | `/api/v1/auth/login` | Public (Rate limited: 10/min) | Authenticate user (constant-time on unknown email), set HttpOnly cookies, return token envelope |
| `POST` | `/api/v1/auth/demo` | Public when enabled (Rate limited: 10/min) | Issue demo researcher session (`403` when `MATTERX_ENABLE_DEMO_ACCOUNT=false`) |
| `POST` | `/api/v1/auth/refresh` | Cookie / Body + CSRF | Rotate refresh session (`UserSession` reuse detection) and issue fresh tokens |
| `POST` | `/api/v1/auth/logout` | Cookie / Bearer + CSRF | Revoke current session and blocklist access-token `jti` (`RevokedToken`) |
| `POST` | `/api/v1/auth/logout-all` | Cookie / Bearer + CSRF | Increment `token_version` and revoke all active sessions for current user |
| `POST` | `/api/v1/auth/verify-email` | Public | Verify email using single-use `AuthActionToken` |
| `POST` | `/api/v1/auth/verify-email/resend` | Public (Rate limited) | Issue new verification token (enumeration-safe response) |
| `POST` | `/api/v1/auth/forgot-password` | Public (Rate limited) | Request password reset token (enumeration-safe response; dispatches if SMTP configured) |
| `POST` | `/api/v1/auth/reset-password` | Public (Rate limited) | Reset password via single-use token and revoke all active sessions |
| `POST` | `/api/v1/auth/google` | Public (Origin/CSRF checked; `503` when disabled) | Verify Google ID token (`openid`/`email`/`profile`); returns `409 Conflict` if email already has a local password account (no auto-link) |
| `POST` | `/api/v1/auth/google/link` | Cookie / Bearer + CSRF | Link a verified Google account to an existing password account (requires `current_password` and matching email) |
| `GET` | `/api/v1/auth/me` | Cookie / Bearer | Current authenticated user profile (`email_verified`, `auth_provider` derived) |
| `GET` | `/api/v1/categories` | Public | Active material categories with item counts |
| `GET` | `/api/v1/materials` | Public | Paginated, filtered (`category`, `safety_classification`, `composition_completeness`, `has_routes`, `featured`), and sorted materials list |
| `GET` | `/api/v1/materials/search` | Optional Bearer | Search by name, chemical name, formula, CAS, alias, or resin code (logs history if authenticated) |
| `GET` | `/api/v1/materials/{id}` | Public | Full material dossier by UUID or slug |
| `GET` | `/api/v1/materials/{id}/routes` | Public | Transformation routes for a material |
| `GET` | `/api/v1/materials/{id}/related` | Public | Related materials derived from real catalog class, safety tier, evidence tier, and pathway coverage |
| `GET` | `/api/v1/materials/{id}/pubchem-preview` | Public (Rate limited: 20/min) | Non-destructive live PubChem PUG REST lookup |
| `GET` | `/api/v1/processes` | Public | Process taxonomy filtered optionally by `process_category` |
| `GET` | `/api/v1/routes` | Public | Filterable list of transformation pathways |
| `GET` | `/api/v1/routes/{id}` | Public | Full pathway detail including `graph_metadata` for React Flow |
| `POST` | `/api/v1/routes/compare` | Public | Compare 2–4 routes (`{"route_ids": [...]}`) |
| `POST` | `/api/v1/research/query` | Public (Rate limited: 20/min) | RAG or deterministic source-grounded scientific Q&A with input/output safety guardrails |
| `POST` | `/api/v1/scanner/analyze` | Public (Rate limited: 10/min) | Streaming-capped multipart image validation (`413` oversized, `422` invalid/bomb) & gated vision analysis |
| `GET` | `/api/v1/sources` | Public | Cited scientific and regulatory sources |
| `GET` | `/api/v1/sources/provenance-summary` | Public (Cached 180s in-memory `TTLCache`) | Aggregated 6-tier evidence counts, material/route totals, and quantitative vs. qualitative LCI counts |
| `GET` | `/api/v1/engineering/screen` | Public | Screen materials by real density/thermal ranges, category, evidence tier, route coverage, and quantitative LCI availability |
| `GET` | `/api/v1/engineering/substitute/{id}` | Public | Rank real catalog material alternatives with transparent deltas, trade-offs, and missing-data warnings |
| `POST` | `/api/v1/engineering/compare` | Public | Side-by-side engineering & sustainability comparison (`2–4` material slugs) with LCI boundaries and assumptions |
| `GET` | `/api/v1/sources/adapters` | Public | External adapter policy & configuration status |
| `GET` | `/api/v1/sources/adapters/{name}/search` | Public | Query compliant external adapter |
| `GET` | `/api/v1/dashboard` | Bearer | User saved materials, saved routes, recent views, and search history |
| `POST`/`DELETE` | `/api/v1/dashboard/saved-materials/{id}` | Bearer | Save or unsave a material |
| `POST`/`DELETE` | `/api/v1/dashboard/saved-routes/{id}` | Bearer | Save or unsave a transformation route |
| `POST` | `/api/v1/dashboard/recent-views/{id}` | Bearer | Record a viewed material in user history |
| `POST` | `/api/v1/dashboard/search-history` | Bearer | Log a search query |

## Error Format

All HTTP, rate-limit (`429`), upload-size (`413`), and validation (`422`) errors return a consistent JSON envelope:

```json
{
  "error": {
    "code": "http_404",
    "message": "Material 'unknown-slug' was not found.",
    "details": null
  }
}
```
