#!/usr/bin/env bash
# Restores a backup into an EMPTY database and empty upload folders.
#   DATABASE_URL=... UPLOAD_DIR=... PRIVATE_UPLOAD_DIR=... scripts/restore.sh backups/20270101T000000Z
set -euo pipefail

source_dir="${1:?Pass the backup folder}"
: "${DATABASE_URL:?Set DATABASE_URL}" "${UPLOAD_DIR:?Set UPLOAD_DIR}" "${PRIVATE_UPLOAD_DIR:?Set PRIVATE_UPLOAD_DIR}"
url="${DATABASE_URL%%\?*}"

(cd "$source_dir" && sha256sum --check --quiet SHA256SUMS)

# Never on top of live data: a wrong DATABASE_URL must not cost anything.
tables=$(psql "$url" -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'")
if [ "$tables" != "0" ]; then
  echo "That database already has $tables tables. Create an empty one and restore there." >&2
  exit 1
fi
for folder in "$UPLOAD_DIR" "$PRIVATE_UPLOAD_DIR"; do
  mkdir -p "$folder"
  if [ -n "$(ls -A "$folder")" ]; then
    echo "$folder is not empty." >&2
    exit 1
  fi
done

pg_restore --no-owner --exit-on-error --single-transaction --dbname="$url" "$source_dir/database.dump"
tar -xzf "$source_dir/uploads.tar.gz" -C "$UPLOAD_DIR"
tar -xzf "$source_dir/private-uploads.tar.gz" -C "$PRIVATE_UPLOAD_DIR"
echo "Restored $source_dir"
