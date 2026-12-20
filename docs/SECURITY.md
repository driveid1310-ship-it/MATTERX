# MATTERX Security & Deployment Hardening Guide

## 1. Production Secrets Management

- **Mandatory JWT Signing Key**: When `MATTERX_ENV=production`, FastAPI validates `MATTERX_SECRET_KEY` at startup and refuses to boot if it is empty, shorter than 32 characters, lacks entropy, or matches any example/development placeholder.
- **Generate a Secret**:
  ```bash
  openssl rand -hex 32
  ```
- **Docker Compose**: [docker-compose.yml](../docker-compose.yml) supplies no fallback value for `MATTERX_SECRET_KEY`, ensuring production containers cannot silently boot with a publicly known key.
- **Password Hashing**: Passwords are hashed using PBKDF2-HMAC-SHA256 (`260,000` iterations) with a random 16-byte per-user salt and constant-time digest verification.

## 2. Demo Researcher Account Policy

- **Backend**: Controlled by `MATTERX_ENABLE_DEMO_ACCOUNT` (defaults to `true` in `development`, **`false` in `production`**). Even if explicitly enabled in production, startup refuses to run with the default public demo password (`MATTERX_DEMO_PASSWORD`).
- **Frontend**: Controlled by `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` (baked at `next build` time) combined with runtime `/api/v1/health` `demo_login_enabled`. **No demo account password is ever embedded in frontend JavaScript bundles**; dev demo sign-in uses `POST /api/v1/auth/demo` only when enabled server-side.
- For any public production deployment, keep both `MATTERX_ENABLE_DEMO_ACCOUNT=false` and `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false`.

## 3. Material Scanner Upload Safeguards

- `POST /api/v1/scanner/analyze` enforces:
  1. **Early MIME pre-check**: Rejects non-image MIME types (`422`) before streaming upload bytes.
  2. **Streaming byte cap**: Reads uploads in 256 KB chunks and aborts immediately with **HTTP 413** once `SCANNER_MAX_UPLOAD_MB` (default `8` MB) is exceeded, avoiding unbounded RAM buffering.
  3. **Actual format verification**: Decodes headers with Pillow and verifies decoded image format (`JPEG`, `PNG`, `WEBP`, `GIF`) matches the declared `Content-Type` (`422` on mismatch or corrupt file).
  4. **Decompression bomb protection**: Enforces `SCANNER_MAX_IMAGE_PIXELS` (`20,000,000` pixels default) and converts Pillow `DecompressionBombWarning` / `DecompressionBombError` into clean `422` responses without exposing stack traces or filesystem paths.

## 4. API Rate Limiting & Proxy Trust

- Sliding-window per-IP limits are enforced via [rate_limit.py](../backend/app/core/rate_limit.py) on:
  - `POST /api/v1/auth/login` and `/auth/demo` (`MATTERX_RATE_LIMIT_LOGIN_MAX=10` / `60s`)
  - `POST /api/v1/auth/register` (`MATTERX_RATE_LIMIT_REGISTER_MAX=5` / `60s`)
  - `POST /api/v1/research/query` (`MATTERX_RATE_LIMIT_RESEARCH_MAX=20` / `60s`)
  - `POST /api/v1/scanner/analyze` (`MATTERX_RATE_LIMIT_SCANNER_MAX=10` / `60s`)
- **Anti-Spoofing**: `MATTERX_TRUST_PROXY_HEADERS` defaults to `false`, meaning spoofed `X-Forwarded-For` headers are ignored. Only enable `MATTERX_TRUST_PROXY_HEADERS=true` when deployed behind a trusted reverse proxy listed in `MATTERX_TRUSTED_PROXIES`.
- **Multi-Worker Limitation**: The built-in `InMemorySlidingWindowLimiter` stores counters per Python worker process. When deploying with multiple Uvicorn workers or multiple backend containers, enforce rate limits at your reverse proxy (Nginx `limit_req`, Cloudflare, AWS WAF) or add a shared Redis rate-limit store.

## 5. HTTP Security Headers

- **FastAPI**: Adds `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, route-scoped `Content-Security-Policy` (`default-src 'none'; frame-ancestors 'none'` on API endpoints), and `Strict-Transport-Security` when `MATTERX_ENV=production`. `--no-server-header` is enabled in [backend.Dockerfile](../infrastructure/backend.Dockerfile).
- **Next.js**: Disables `X-Powered-By` (`poweredByHeader: false`) and applies `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and a strict `Content-Security-Policy` allowing `blob:` scanner previews and configured `NEXT_PUBLIC_API_URL` origin.

## 6. Session Management, Cookies, CSRF & Remaining Limitations

- **HttpOnly Cookies & CSRF**: Access tokens (`matterx_access_token`), rotating refresh tokens (`matterx_refresh_token`), and a readable `matterx_csrf_token` double-submit cookie are set with `HttpOnly` (access/refresh), `SameSite=Lax`, and `Secure` (in `production`). Frontend browser clients send `credentials: "include"` plus `X-CSRF-Token` over `/api/v1/*` rewritten via Next.js, removing `localStorage` token exposure while preserving Bearer header compatibility for scripted clients.
- **Session Revocation**: `UserSession` tracks refresh token families (automatic family revocation on token reuse), `RevokedToken` blocks logged-out access-token JTIs, and `users.token_version` invalidates all sessions on `/logout-all` or password reset.
- **Enumeration Protection & Action Tokens**: `/auth/login` uses constant-time `dummy_password_verify`, and `/forgot-password` + `/verify-email/resend` return constant non-enumerating messages backed by single-use hashed `AuthActionToken` records.
- **Remaining Operational Dependencies**:
  1. Outbound email delivery for verification and password resets requires `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` configured at deployment time.
  2. Multi-worker deployments require Redis or ingress-level rate limiting (built-in `InMemorySlidingWindowLimiter` is per Python process).
  3. Serve both Next.js and FastAPI strictly over HTTPS/TLS behind reverse proxy or edge ingress in production.
