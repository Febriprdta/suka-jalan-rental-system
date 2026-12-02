#!/usr/bin/env bash
set -euo pipefail

# Prosedur Backup Database PostgreSQL + Private File Storage (KNF-07)
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"

if [ -f ".env" ]; then
  set -a
  source .env
  set +a
fi

DB_URL="${1:-${DATABASE_URL:-}}"
STORAGE_DIR="${PRIVATE_STORAGE_DIR:-./storage/private}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="./backups/${TIMESTAMP}"

if [ -z "$DB_URL" ]; then
  echo "Error: DATABASE_URL tidak ditemukan." >&2
  exit 1
fi

# Strip Prisma-specific ?schema=public query param for pg_dump compatibility
CLEAN_DB_URL="${DB_URL%%\?*}"

mkdir -p "$BACKUP_DIR"

echo "[1/2] Mencadangkan database PostgreSQL..."
pg_dump "$CLEAN_DB_URL" --no-owner --no-acl -f "${BACKUP_DIR}/database.sql"

echo "[2/2] Mengarsipkan penyimpanan berkas privat (${STORAGE_DIR})..."
if [ -d "$STORAGE_DIR" ]; then
  tar -czf "${BACKUP_DIR}/private_storage.tar.gz" -C "$STORAGE_DIR" .
else
  echo "Peringatan: Direktori ${STORAGE_DIR} belum ada; membuat arsip kosong."
  tar -czf "${BACKUP_DIR}/private_storage.tar.gz" --files-from /dev/null
fi

echo "Backup selesai disimpan di: ${BACKUP_DIR}"
ls -lh "$BACKUP_DIR"
