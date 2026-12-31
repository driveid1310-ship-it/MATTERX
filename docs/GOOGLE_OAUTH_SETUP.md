# MATTERX Google Sign-In Configuration Guide

## Current Status
The Google OAuth backend and frontend implementation is **complete, tested, and merged** — and **safely disabled in production** until real OAuth 2.0 credentials are created and configured.

- Backend verifier: `backend/app/services/google_auth_service.py` (cryptographic signature, issuer, audience, expiry, `email_verified` check, 10-min cert cache).
- Backend endpoints: `POST /api/v1/auth/google`, `POST /api/v1/auth/google/link`.
- Database migration: `backend/alembic/versions/0003_google_oauth.py` (nullable `password_hash`, unique `google_sub`).
- Frontend button: `frontend/src/components/auth/GoogleSignInButton.tsx` (Google Identity Services popup flow).

> **Security Policy:** Never commit OAuth client IDs/secrets, never place a client secret in any `NEXT_PUBLIC_*` variable, and never log ID tokens, access tokens, or refresh tokens.

## 1. Google Cloud Console Setup (Manual Operator Action)
1. Open [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Configure the **OAuth consent screen** (External, App name: `MATTERX`, Support email, Authorized domain: `vercel.app`).
3. Create **Credentials → OAuth client ID → Web application**:
   - **Name:** `MATTERX Web`
   - **Authorized JavaScript origins:**
     - `http://localhost:3000`
     - `https://matterx.vercel.app`
   - **Authorized redirect URIs:** *(Not strictly required for GIS ID-token popup mode, include for completeness)*
     - `http://localhost:3000`
     - `https://matterx.vercel.app`
4. Copy the generated **Client ID** (`*.apps.googleusercontent.com`). *(GIS ID-token verification does **not** require placing the client secret on the frontend.)*

## 2. Environment Variables
### Backend (Render — `matterx-api`)
```env
GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com
```
### Frontend (Vercel — `matterx`)
```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com
```
### Local Development (`.env` / `frontend/.env.local`)
```env
# backend/.env
GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com

# frontend/.env.local
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com
```

## 3. End-to-End Verification Checklist (After Setting Credentials)
1. Confirm `GET https://matterx.vercel.app/api/v1/health` returns `"google_auth_enabled": true`.
2. Open Sign In modal on `https://matterx.vercel.app` — confirm Google button renders.
3. Verify first-time Google sign-in creates a verified user with `google_sub` set and `password_hash = NULL`.
4. Verify returning sign-in reuses the same account.
5. Verify logout invalidates the server session & clears cookies.
6. Verify invalid/expired ID tokens return HTTP `401`.
7. Verify unauthenticated `GET /api/v1/dashboard` still returns HTTP `401`.
