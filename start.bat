@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo === РаботаТут: запуск локально ===

if not exist node_modules (
  echo Устанавливаю зависимости...
  call npm install --no-audit --no-fund || goto :error
)

if not exist .env.local (
  copy .env.example .env.local >nul
)

echo Проверяю базу...
call npx tsx scripts/db-init.ts || goto :error

echo Подтягиваю партнёрские фиды (если заданы в .env.local)...
call npx tsx scripts/import-offers.ts --all

echo Собираю приложение...
call npm run build || goto :error

echo Прогреваю базу...
call powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/health -TimeoutSec 120 | Out-Null } catch {}"
start "" http://localhost:3000
echo Открываю http://localhost:3000 — не закрывайте это окно.
call npm run start

goto :eof

:error
echo.
echo Ошибка. Проверьте сообщение выше.
pause
