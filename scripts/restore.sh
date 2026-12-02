#!/usr/bin/env bash
set -euo pipefail

# Prosedur Pemulihan Database PostgreSQL + Private File Storage (KNF-07)
# Pemakaian: bash scripts/restore.sh ./backups/<TIMESTAMP> [TARGET_DATABASE_URL] [TARGET_STORAGE_DIR]
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"

if [ -f ".env" ]; then
  set -a
  source .env
  set +a
fi

BACKUP_DIR="${1:-}"
TARGET_DB_URL="${2:-${DATABASE_URL:-}}"
TARGET_STORAGE_DIR="${3:-${PRIVATE_STORAGE_DIR:-./storage/private}}"

if [ -z "$BACKUP_DIR" ] || [ ! -f "${BACKUP_DIR}/database.sql" ]; then
  echo "Pemakaian: bash scripts/restore.sh ./backups/<TIMESTAMP> [TARGET_DB_URL] [TARGET_STORAGE_DIR]" >&2
  exit 1
fi

CLEAN_DB_URL="${TARGET_DB_URL%%\?*}"

echo "[1/2] Memulihkan skema & data PostgreSQL ke ${CLEAN_DB_URL}..."
psql "$CLEAN_DB_URL" -v ON_ERROR_STOP=1 -f "${BACKUP_DIR}/database.sql" >/dev/null

echo "[2/2] Memulihkan berkas privat ke ${TARGET_STORAGE_DIR}..."
mkdir -p "$TARGET_STORAGE_DIR"
if [ -f "${BACKUP_DIR}/private_storage.tar.gz" ]; then
  tar -xzf "${BACKUP_DIR}/private_storage.tar.gz" -C "$TARGET_STORAGE_DIR"
fi

echo "Pemulihan selesai dengan sukses."
