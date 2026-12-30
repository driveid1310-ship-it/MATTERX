# MATTERX — Production Rollback & Recovery Runbook

## 1. Database Recovery (Neon Serverless PostgreSQL 18)
- **Project:** `matterx` (`calm-poetry-23700716`, AWS US West 2 Oregon)
- **Baseline Manual Snapshot:** `pre-0003-release` (`snap-mute-forest-bf9a916r`, expires: never)
- **PITR Window:** 6 hours on Free Plan.

## 2. Schema Downgrade Order (`0003_google_oauth` → `0002_pgvector_and_auth_sessions`)
> **Critical:** Always run `alembic downgrade` **while `0003_google_oauth.py` is still present on disk**. Reverting code first removes the downgrade script.

1. Set `GOOGLE_OAUTH_ENABLED=false` on Render and pause Auto-Deploy.
2. Export any Google-only rows (`SELECT id, email, google_sub FROM users WHERE password_hash IS NULL`).
3. Assign a locked sentinel hash (`'!google-only-locked!'`) or restore the `pre-0003-release` snapshot to a separate branch if zero data loss is required.
4. Run:
   ```bash
   alembic downgrade 0002_pgvector_and_auth_sessions
   ```
5. Verify `alembic_version` equals `0002_pgvector_and_auth_sessions`, then deploy the target prior commit.
6. Re-enable Auto-Deploy only after `/api/v1/health` reports `database_connected: true`.

## 3. Frontend Rollback (Vercel)
- Roll back to the prior verified deployment directly in Vercel Deployments (zero downtime, instant alias swap).

## 4. In-Memory Cache Note
- `catalog_cache` (`backend/app/core/cache.py`) is bounded, LRU-evicted, and per-worker. A Render restart clears it automatically.
