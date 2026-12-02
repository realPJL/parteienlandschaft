#!/usr/bin/env bash
# Tägliches Backup der SQLite-DB aus dem laufenden Container.
# Nutzt die Online-Backup-API von SQLite (konsistent, auch während Schreibzugriffen).
#
#   deploy/backup.sh [ZIELORDNER] [TAGE_AUFHEBEN]
#   Standard: /var/backups/parteienlandschaft, 14 Tage
#
# Cron (als root), z.B. /etc/cron.d/parteienlandschaft-backup:
#   15 3 * * * root /opt/parteienlandschaft/deploy/backup.sh >> /var/log/parteienlandschaft-backup.log 2>&1
set -euo pipefail
# Hinweis: "docker compose exec" liest sonst stdin – daher überall </dev/null

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-/var/backups/parteienlandschaft}"
KEEP_DAYS="${2:-14}"
STAMP="$(date +%F-%H%M)"
TMP="/tmp/backup-${STAMP}.db"

mkdir -p "$DEST"
chmod 700 "$DEST"
cd "$APP_DIR"

docker compose exec -T app node -e "
  const Database = require('better-sqlite3');
  const db = new Database(process.env.DB_PATH || '/app/data/app.db', { readonly: true });
  db.backup('$TMP').then(() => { db.close(); }).catch((e) => { console.error(e); process.exit(1); });
" </dev/null
docker compose cp "app:$TMP" "$DEST/app-$STAMP.db"
docker compose exec -T app rm -f "$TMP" </dev/null

# Plausibilitätscheck: Datei muss eine SQLite-DB sein
head -c 15 "$DEST/app-$STAMP.db" | grep -q "SQLite format 3" || { echo "Backup ungültig!" >&2; exit 1; }

gzip -f "$DEST/app-$STAMP.db"
chmod 600 "$DEST/app-$STAMP.db.gz"
find "$DEST" -name 'app-*.db.gz' -mtime +"$KEEP_DAYS" -delete

echo "$(date '+%F %T') Backup ok: $DEST/app-$STAMP.db.gz ($(du -h "$DEST/app-$STAMP.db.gz" | cut -f1))"
