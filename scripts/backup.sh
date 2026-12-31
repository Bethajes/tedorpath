#!/usr/bin/env bash
# Backs up the database and uploaded files into one dated folder.
#   DATABASE_URL=... UPLOAD_DIR=... PRIVATE_UPLOAD_DIR=... scripts/backup.sh [folder]
set -euo pipefail
umask 077 # The result holds personal data, so only this user may read it.

: "${DATABASE_URL:?Set DATABASE_URL}" "${UPLOAD_DIR:?Set UPLOAD_DIR}" "${PRIVATE_UPLOAD_DIR:?Set PRIVATE_UPLOAD_DIR}"
target="${1:-backups}/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$target"

# libpq does not accept Prisma's ?schema= parameter.
pg_dump --format=custom --no-owner --file="$target/database.dump" "${DATABASE_URL%%\?*}"
pg_restore --list "$target/database.dump" >/dev/null # Fails if it cannot be read.

mkdir -p "$UPLOAD_DIR" "$PRIVATE_UPLOAD_DIR"
tar -czf "$target/uploads.tar.gz" -C "$UPLOAD_DIR" .
tar -czf "$target/private-uploads.tar.gz" -C "$PRIVATE_UPLOAD_DIR" .
(cd "$target" && sha256sum -- * >SHA256SUMS)
echo "Backup written to $target"
