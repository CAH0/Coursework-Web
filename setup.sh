#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER="$ROOT/server"
CLIENT="$ROOT/client"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo "=== Автопаспорт: настройка проекта ==="

if ! command -v node >/dev/null 2>&1; then
  echo -e "${RED}Node.js не найден. Установите Node.js 16.20.2 (см. README).${NC}"
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
echo "Node.js: $(node -v)"

if [ "$NODE_MAJOR" -lt 16 ]; then
  echo -e "${RED}Требуется Node.js 16.x. Найдена версия $(node -v).${NC}"
  exit 1
fi

if [ "$NODE_MAJOR" -ge 18 ]; then
  echo -e "${YELLOW}Внимание: проект рассчитан на Node 16.x. Версия $(node -v) может работать, но не гарантирована.${NC}"
fi

if ! command -v npm >/dev/null 2>&1; then
  echo -e "${RED}npm не найден.${NC}"
  exit 1
fi
echo "npm: $(npm -v)"

echo ""
echo "Установка зависимостей сервера..."
(cd "$SERVER" && npm install)

if [ ! -f "$SERVER/.env" ]; then
  cp "$SERVER/.env.example" "$SERVER/.env"
  echo -e "${GREEN}Создан server/.env из .env.example.${NC}"
else
  echo "server/.env уже существует — пропускаем."
fi

echo ""
echo "Установка зависимостей клиента..."
(cd "$CLIENT" && npm install)

echo ""
echo -e "${GREEN}Готово. Запуск (в двух терминалах):${NC}"
echo "  cd server && npm run dev"
echo "  cd client && npm run dev"
echo ""
echo "Откройте http://localhost:5173"
