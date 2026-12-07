#!/usr/bin/env bash
# Ночные задачи: импорт вакансий, пересчёт медиан, sitemap считается на лету.
# Cron: 10 3 * * * /opt/rabota/deploy/cron.sh
set -euo pipefail

cd "$(dirname "$0")/.."

docker compose exec -T app npx tsx scripts/import-trudvsem.ts
docker compose exec -T app npx tsx scripts/seed-posts.ts

# healthcheck после импорта
curl -fsS http://127.0.0.1:3000/api/health >/dev/null && echo "health ok"
