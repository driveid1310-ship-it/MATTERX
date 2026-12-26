#!/usr/bin/env bash
set -euo pipefail

# Non-destructive PostgreSQL 16 + pgvector logical backup script.
# Requires DATABASE_URL (postgresql://... or postgresql+psycopg://...) and pg_dump.

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is not set." >&2
  exit 1
fi

PG_URI="${DATABASE_URL/postgresql+psycopg:\/\//postgresql://}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/matterx_${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"
pg_dump --format=custom --no-owner --no-privileges --file="${OUT_FILE}" "${PG_URI}"
echo "Backup written to ${OUT_FILE}"
