#!/usr/bin/env bash
# Ежедневный бэкап PostgreSQL из docker-compose. Cron: 30 4 * * * /opt/rabota/deploy/backup.sh
set -euo pipefail

DIR="${BACKUP_DIR:-/opt/rabota/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
mkdir -p "$DIR"

STAMP="$(date +%F-%H%M)"
docker compose -f "${COMPOSE_FILE:-/opt/rabota/docker-compose.yml}" exec -T db \
  pg_dump -U rr -d rabota --clean --if-exists | gzip > "$DIR/rabota-$STAMP.sql.gz"

find "$DIR" -name 'rabota-*.sql.gz' -mtime +"$KEEP_DAYS" -delete
echo "backup ok: $DIR/rabota-$STAMP.sql.gz ($(du -h "$DIR/rabota-$STAMP.sql.gz" | cut -f1))"

# Восстановление:
#   gunzip -c backups/rabota-YYYY-MM-DD-HHMM.sql.gz | docker compose exec -T db psql -U rr -d rabota
