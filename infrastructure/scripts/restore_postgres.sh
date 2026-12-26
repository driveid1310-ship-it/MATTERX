#!/usr/bin/env bash
set -euo pipefail

# Restore a custom-format PostgreSQL 16 + pgvector backup created by backup_postgres.sh.
# Usage: DATABASE_URL=postgresql://... ./restore_postgres.sh ./backups/matterx_20261226T000000Z.dump

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <backup-dump-file>" >&2
  exit 1
fi

DUMP_FILE="$1"
if [ ! -f "${DUMP_FILE}" ]; then
  echo "ERROR: Dump file not found: ${DUMP_FILE}" >&2
  exit 1
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is not set." >&2
  exit 1
fi

PG_URI="${DATABASE_URL/postgresql+psycopg:\/\//postgresql://}"
pg_restore --clean --if-exists --no-owner --no-privileges --dbname="${PG_URI}" "${DUMP_FILE}"
echo "Restore completed from ${DUMP_FILE}"
