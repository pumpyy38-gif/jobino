#!/usr/bin/env bash
# JOBINO: первичная настройка VPS (Ubuntu/Debian), идемпотентно.
# Запуск: ssh root@HOST 'bash -s' < deploy/server-setup.sh
set -euo pipefail

DOMAIN="${DOMAIN:-jobino.ru}"
APP_DIR="${APP_DIR:-/opt/jobino}"
IMAGE="${IMAGE:-ghcr.io/pumpyy38-gif/jobino:latest}"
REPO_DIR="${REPO_DIR:-$APP_DIR/repo}"

echo "== 1. Пакеты =="
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq ca-certificates curl gnupg nginx certbot python3-certbot-nginx openssl rsync >/dev/null

echo "== 2. Docker =="
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh >/dev/null
fi
systemctl enable --now docker >/dev/null 2>&1 || true
docker compose version >/dev/null

echo "== 3. Swap 2G =="
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "swap создан"
else
  echo "swap уже есть"
fi

echo "== 4. Каталоги =="
mkdir -p "$APP_DIR"/backups "$APP_DIR"/data/uploads
chown -R 100:101 "$APP_DIR/data/uploads" 2>/dev/null || true
cd "$APP_DIR"

if [ ! -f .env ]; then
  echo "== .env: генерирую секреты =="
  DB_PASS="$(openssl rand -hex 16)"
  ADMIN_PASS="$(openssl rand -base64 12 | tr -d '/+=' | cut -c1-14)"
  cat > .env <<EOF
SITE_URL=https://$DOMAIN
SITE_NAME=JOBINO
POSTGRES_PASSWORD=$DB_PASS
ADMIN_USER=admin
ADMIN_PASSWORD=$ADMIN_PASS
HASH_SALT=$(openssl rand -hex 16)
PHONE_KEY=$(openssl rand -hex 16)
POSTBACK_TOKEN_LEADS=$(openssl rand -hex 16)
POSTBACK_TOKEN_PAMPADU=$(openssl rand -hex 16)
POSTBACK_TOKEN_WORKLE=$(openssl rand -hex 16)
GO_SECRET=$(openssl rand -hex 16)
EOF
  chmod 600 .env
  echo "ADMIN_PASSWORD=$ADMIN_PASS"
else
  echo ".env уже существует — не перезаписываю"
  grep -E '^ADMIN_PASSWORD=' .env | sed 's/^/СУЩЕСТВУЮЩИЙ /'
fi

cat > docker-compose.yml <<EOF
services:
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    command: ["postgres", "-c", "shared_buffers=128MB", "-c", "max_connections=25", "-c", "effective_cache_size=256MB"]
    environment:
      POSTGRES_USER: rr
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
      POSTGRES_DB: rabota
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U rr -d rabota']
      interval: 10s
      timeout: 5s
      retries: 5

  app:
    image: $IMAGE
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      NODE_ENV: production
      DATABASE_URL: postgres://rr:\${POSTGRES_PASSWORD}@db:5432/rabota
      SITE_URL: \${SITE_URL}
      SITE_NAME: \${SITE_NAME}
      OPERATOR_NAME: \${OPERATOR_NAME}
      OPERATOR_STATUS: \${OPERATOR_STATUS}
      OPERATOR_INN: \${OPERATOR_INN}
      OPERATOR_ADDRESS: \${OPERATOR_ADDRESS}
      OPERATOR_EMAIL: \${OPERATOR_EMAIL}
      OPERATOR_PHONE: \${OPERATOR_PHONE}
      POLICY_DATE: \${POLICY_DATE}
      ADMIN_USER: \${ADMIN_USER}
      ADMIN_PASSWORD: \${ADMIN_PASSWORD}
      HASH_SALT: \${HASH_SALT}
      PHONE_KEY: \${PHONE_KEY}
      POSTBACK_TOKEN_LEADS: \${POSTBACK_TOKEN_LEADS}
      POSTBACK_TOKEN_PAMPADU: \${POSTBACK_TOKEN_PAMPADU}
      POSTBACK_TOKEN_WORKLE: \${POSTBACK_TOKEN_WORKLE}
    ports:
      - '127.0.0.1:3000:3000'
    volumes:
      - ./data/uploads:/app/data/uploads

volumes:
  pgdata:
EOF

echo "== 5. Образ =="
docker compose pull -q app
docker compose up -d db
echo "жду базу..."
for i in $(seq 1 30); do
  docker compose exec -T db pg_isready -U rr -d rabota >/dev/null 2>&1 && break
  sleep 2
done

if [ -f "$APP_DIR/jobino-seed.sql" ]; then
  EXISTS=$(docker compose exec -T db psql -U rr -d rabota -tAc "select count(*) from information_schema.tables where table_name='vacancies'" | tr -d ' \r')
  if [ "$EXISTS" = "0" ]; then
    echo "загружаю данные"
    docker compose exec -T db psql -U rr -d rabota -q < "$APP_DIR/jobino-seed.sql" >/dev/null
  else
    echo "таблицы уже есть — сид не нужен"
  fi
fi

docker compose up -d app
for i in $(seq 1 40); do
  CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/api/health || true)
  [ "$CODE" = "200" ] && break
  sleep 3
done
echo "health: $CODE"

echo "== 6. nginx =="
cat > /etc/nginx/sites-available/jobino <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN www.$DOMAIN;

    client_max_body_size 8m;

    gzip on;
    gzip_types text/plain text/css application/javascript application/json application/xml image/svg+xml;
    gzip_min_length 512;

    location /_next/static/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_cache_valid 200 60m;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }
}
EOF
ln -sf /etc/nginx/sites-available/jobino /etc/nginx/sites-enabled/jobino
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx >/dev/null 2>&1 || true
systemctl reload nginx

echo "== 7. Бэкап =="
cat > "$APP_DIR/backup.sh" <<EOF
#!/usr/bin/env bash
set -euo pipefail
DIR="$APP_DIR/backups"
mkdir -p "\$DIR"
STAMP="\$(date +%F-%H%M)"
cd "$APP_DIR"
docker compose exec -T db pg_dump -U rr -d rabota --clean --if-exists | gzip > "\$DIR/rabota-\$STAMP.sql.gz"
find "\$DIR" -name 'rabota-*.sql.gz' -mtime +14 -delete
echo "backup: \$DIR/rabota-\$STAMP.sql.gz"
EOF
chmod +x "$APP_DIR/backup.sh"
( crontab -l 2>/dev/null | grep -v 'jobino/backup.sh' ; echo "30 4 * * * $APP_DIR/backup.sh >> $APP_DIR/backups/backup.log 2>&1" ) | crontab -

echo "== 8. Обслуживание docker =="
( crontab -l 2>/dev/null | grep -v 'image prune' ; echo "0 5 * * 1 docker image prune -af >/dev/null 2>&1" ) | crontab -

echo "== ГОТОВО =="
free -m | head -2
df -h / | tail -1
ss -ltnp | grep -E ':80|:3000' || true
