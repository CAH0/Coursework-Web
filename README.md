# Автопаспорт

Курсовая работа: веб-приложение для управления данными об автомобилях с регистрацией
пользователей, авторизацией по JWT и разграничением доступа по ролям (`user` / `admin`).

Стек: **Node.js 16 + Express 4 + SQLite (better-sqlite3)** на сервере и
**React 18 + Vite 4 + React Router 6 + Axios** на клиенте. Дизайн — минимализм в
тёмно-синем (`#1e293b`) и акцентном синем (`#3b82f6`), системный шрифт, без внешних CDN
и тяжёлых CSS-фреймворков.

---

## 1. Требования

| Инструмент | Версия | Зачем |
| --- | --- | --- |
| Node.js | **16.20.2** (16.x) | Последняя ветка с поддержкой macOS 10.13 High Sierra |
| npm | 8.x | Идёт в комплекте с Node 16 |
| macOS | 10.13 High Sierra (x64) | Целевая машина для запуска |
| Браузер | Safari 13.1 / Chrome / Firefox | Фронтенд собирается под `safari13` |

Java, Docker, Gradle и Maven **не используются**.

---

## 2. Выбранные версии зависимостей и совместимость с Node 16

Все версии зафиксированы **точными номерами** (без `^`) в `package.json` и
заморожены в `package-lock.json`, чтобы установка на другой машине была воспроизводимой.

### Сервер (`server/package.json`)

| Пакет | Версия | Node 16 | Примечание |
| --- | --- | --- | --- |
| `express` | 4.21.2 | ✅ | Последняя ветка Express 4 |
| `better-sqlite3` | 8.7.0 | ✅ | Prebuilt `node-v93` (ABI Node 16) для `darwin-x64` |
| `jsonwebtoken` | 9.0.2 | ✅ | Требует Node ≥ 12 |
| `bcryptjs` | 2.4.3 | ✅ | Чистый JS, без нативной компиляции |
| `cors` | 2.8.5 | ✅ | — |
| `dotenv` | 16.4.5 | ✅ | Требует Node ≥ 12 |

### Клиент (`client/package.json`)

| Пакет | Версия | Node 16 | Примечание |
| --- | --- | --- | --- |
| `react` / `react-dom` | 18.3.1 | ✅ | React 18 работает на Node 16 |
| `react-router-dom` | 6.30.1 | ✅ | Ветка v6 (v7 требует Node 18) |
| `axios` | 1.7.9 | ✅ | В браузере использует browser-сборку |
| `vite` | 4.5.14 | ✅ | Vite 4 требует Node ≥ 14.18 / 16 (Vite 5+ требует Node 18) |
| `@vitejs/plugin-react` | 4.2.1 | ✅ | Требует Node ≥ 14.18 / 16 |

### Почему `better-sqlite3@8.7.0`, а не `sqlite3`

- `better-sqlite3@8.7.0` публикует готовый бинарник
  `better-sqlite3-v8.7.0-node-v93-darwin-x64.tar.gz` — это ABI Node 16 (`v93`) под macOS x64.
- Внутри бинарника в Mach-O load command прописан минимальный macOS **10.7**, поэтому
  он запускается на High Sierra 10.13.
- Установка использует `prebuild-install` и скачивает бинарник с GitHub Releases —
  **компилятор и Xcode CLI Tools не нужны**.
- Версия 9.0.0 и новее официально прекратила поддержку Node 16 (EOL), поэтому мы остаёмся
  на 8.7.0.

> Альтернатива: `sqlite3@5.1.7` тоже имеет N-API prebuilt `napi-v6-darwin-x64`
> (минимум macOS 10.7). Он совместим, но у него асинхронный API — при переходе на него
> придётся переписать обращения к БД в `server/src/db.js` и в маршрутах.

---

## 3. Структура проекта

```text
coursework/
├── server/
│   ├── src/
│   │   ├── index.js              # точка входа Express
│   │   ├── config.js             # чтение .env, пути, секреты
│   │   ├── db.js                 # открытие SQLite + прогон миграций
│   │   ├── routes/
│   │   │   ├── auth.js           # register / login / me
│   │   │   └── cars.js           # GET / POST (заглушка)
│   │   ├── middleware/
│   │   │   └── auth.js           # проверка JWT
│   │   ├── migrations/
│   │   │   └── 001_init.sql      # users + cars + schema_migrations
│   │   └── scripts/
│   │       └── makeAdmin.js      # выдача роли admin по email
│   ├── package.json
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── pages/                # Login, Register, Dashboard
│   │   ├── components/           # Navbar, AuthLayout, Toast, TextField и др.
│   │   ├── context/              # AuthContext, ToastContext
│   │   ├── api/                  # axios, эндпоинты, ошибки
│   │   ├── constants/            # поля машин, роли, ключ токена
│   │   ├── utils/                # форматирование дат, инициалы
│   │   └── styles/               # tokens, base, components, auth, dashboard
│   ├── package.json
│   └── vite.config.js
├── setup.sh                       # автоустановка с чистой машины
├── .nvmrc                         # Node 16.20.2
├── .gitignore
└── README.md
```

База данных создаётся автоматически при первом запуске сервера: **`server/database.sqlite`**.

---

## 4. Быстрый запуск с чистой машины

### Вариант А — через `setup.sh` (macOS / Linux)

```bash
cd coursework
chmod +x setup.sh
./setup.sh
```

Скрипт проверяет `node -v`, ставит зависимости в `server/` и `client/`,
создаёт `server/.env` из `.env.example` и печатает команды запуска.

### Вариант Б — вручную

```bash
# 1. Проверить версию Node (должно быть 16.x)
node -v        # v16.20.2
npm -v         # 8.19.4

# 2. Сервер
cd server
npm install
cp .env.example .env       # затем отредактируйте JWT_SECRET
npm run dev

# 3. Клиент (второй терминал)
cd ../client
npm install
npm run dev
```

Откройте **http://localhost:5173**.

> Vite проксирует `/api` на `http://localhost:5000`, поэтому отдельно настраивать
> CORS-адрес не нужно.

---

## 5. Переменные окружения (`server/.env`)

```dotenv
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES_IN=7d
# DB_PATH=database.sqlite   # необязательно, путь от папки server/
```

Если `.env` отсутствует, сервер в режиме разработки поднимается с временным секретом и
пишет предупреждение в консоль. В `NODE_ENV=production` запуск без `JWT_SECRET` запрещён.

---

## 6. API

Базовый URL: `http://localhost:5000` (или через прокси `/api` на `5173`).

| Метод | Путь | Доступ | Описание |
| --- | --- | --- | --- |
| `GET` | `/api/health` | открытый | Проверка, что сервер жив |
| `POST` | `/api/auth/register` | открытый | `{ email, username, password }` → `{ token, user }` |
| `POST` | `/api/auth/login` | открытый | `{ email, password }` → `{ token, user }` |
| `GET` | `/api/auth/me` | Bearer JWT | Текущий пользователь |
| `GET` | `/api/cars` | Bearer JWT | Список машин (`{ cars: [] }`) |
| `POST` | `/api/cars` | Bearer JWT | Создание (заглушка: `{ brand, model, year? }`) |

Пример проверки через curl:

```bash
curl -s http://localhost:5000/api/health

TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"password"}' \
  | node -e 'let d="";process.stdin.on("data",c=>d+=c);process.stdin.on("end",()=>process.stdout.write(JSON.parse(d).token))')

curl -s http://localhost:5000/api/auth/me -H "Authorization: Bearer $TOKEN"
```

---

## 7. База данных и миграции

- Файл: `server/database.sqlite` (создаётся при старте, если его нет).
- Миграции лежат в `server/src/migrations/` и применяются **автоматически** при запуске.
- Имена файлов нумеруются (`001_init.sql`, `002_...sql`) и применяются по порядку.
- Таблица `schema_migrations` хранит уже применённые файлы, поэтому повторные миграции
  не выполняются.

Первая миграция создаёт:

```sql
users(id, email, username, password_hash, role, created_at, updated_at)
cars(id, brand, model, year, owner_id, created_at)
```

`role` ограничен значениями `user` / `admin`, `owner_id` ссылается на `users(id)`
с каскадным удалением.

### Как расширить схему позже

1. Добавьте файл `server/src/migrations/002_cars_details.sql` с новыми столбцами/таблицами.
2. При необходимости обновите `client/src/constants/cars.js` (поля машин не зашиты в вёрстке).
3. Перезапустите сервер — новая миграция применится автоматически.

---

## 8. Роли и админ

При регистрации все пользователи получают роль `user`.

Чтобы сделать существующего пользователя администратором:

```bash
cd server
npm run make-admin -- user@example.com
```

UI админа сейчас минимальный: в навбаре и профиле показывается бейдж «Администратор»,
а в списке автомобилей администратор видит записи всех пользователей (с пометкой владельца).

---

## 9. Если что-то не ставится на macOS 10.13

### 9.1. `node-gyp`, `python2`, `gyp ERR!`

Эти ошибки возникают, когда npm пытается собрать нативный модуль из исходников.
Для `better-sqlite3@8.7.0` компиляция **не должна** запускаться, потому что используется
готовый бинарник. Если вы всё же видите `gyp`:

```bash
# Убедиться, что ставится именно нужная версия
cd server
npm install better-sqlite3@8.7.0
```

Если npm всё равно пытается собрать — обычно это значит, что prebuilt не скачался
(см. 9.2) или используется неверная архитектура Node (не x64).

### 9.2. Не скачался prebuilt-бинарник

Проверьте доступ к GitHub Releases:

```bash
curl -I https://github.com/WiseLibs/better-sqlite3/releases/download/v8.7.0/better-sqlite3-v8.7.0-node-v93-darwin-x64.tar.gz
```

Если сети нет во время установки, установите зависимости на машине с интернетом, а потом
перенесите папки `server/node_modules` и `client/node_modules` вместе с `package-lock.json`.
После `npm install` во время работы приложения **никаких загрузок не происходит** — всё
работает офлайн.

### 9.3. Старый `npm` и TLS

Node 16.20.2 идёт с npm 8.19.4, который поддерживает современные TLS-сертификаты npm-реестра.
Если на High Sierra возникают ошибки `ECONNREFUSED`/`certificate`, обновите `ca-certificates`
или запустите:

```bash
npm config set strict-ssl false   # только временно, для отладки
```

### 9.4. Нет Xcode Command Line Tools

Для проекта они не требуются (компиляция не используется). Если macOS предложит установить
их — это признак того, что npm зачем-то пошёл в `node-gyp`. Остановите установку и проверьте
пункт 9.1.

### 9.5. Запасной вариант без нативной сборки

Если `better-sqlite3` на конкретной машине категорически не заводится, можно перейти на
`sqlite3@5.1.7` (тоже с prebuilt `napi-v6-darwin-x64`). Это потребует переписать обращения
к БД на асинхронный API в `server/src/db.js` и маршрутах.

---

## 10. Чек-лист проверки

1. `node -v` показывает `v16.20.2` (или другую 16.x).
2. `cd server && npm install` завершился без `gyp`/`node-gyp`.
3. `cd server && npm run dev` вывел `API запущено: http://localhost:5000`.
4. Появился файл `server/database.sqlite`.
5. `curl http://localhost:5000/api/health` → `{"status":"ok",...}`.
6. `cd client && npm install && npm run dev` — Vite поднялся на `5173`.
7. Открыть `http://localhost:5173` → форма входа.
8. Зарегистрироваться (`email`, `username`, `password ≥ 8 символов`).
9. После регистрации происходит вход и открывается Dashboard с текстом
   «Добро пожаловать, {username}».
10. Нажать «Выйти» → возврат на страницу входа.
11. Перезагрузить Dashboard с действующим токеном — сессия восстанавливается через `/api/auth/me`.
12. Ввести неверный пароль — под формой появляется сообщение об ошибке.

---

## 11. Команды

```bash
# Сервер
cd server
npm run dev            # запуск API (без авто-перезагрузки — Node 16)
npm run make-admin -- user@example.com

# Клиент
cd client
npm run dev            # dev-сервер Vite
npm run build          # продакшн-сборка (target: safari13)
npm run preview        # предпросмотр сборки
```

Скрипт `npm run dev` сервера — это просто `node src/index.js` (Node 16 не имеет стабильного
`--watch`), поэтому после правок сервер нужно перезапустить.
