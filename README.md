# АвтоДеталь

> **Статус соответствия учебным материалам (11.12.2026).** Ниже описана текущая реализация на SQLite и Vite, а не утверждённый академический стек. Целевой стек, расхождения и правила общей исходной БД приведены в [требованиях курсовой работы](docs/COURSEWORK_REQUIREMENTS.md). Переход на MySQL ещё не выполнен.

Курсовая работа: веб-приложение **магазина автозапчастей** с регистрацией пользователей,
авторизацией по JWT, подбором деталей по автомобилю, категориями, предложениями
поставщиков с разным качеством, корзиной и оформлением заказов.

Предметная область: **поставщики, детали, совместимость с марками/моделями авто,
поставки, история цен, предложения поставщиков, корзина и заказы**.

Стек: **Node.js 16 + Express 4 + SQLite (better-sqlite3)** на сервере и
**React 18 + Vite 4 + React Router 6 + Axios** на клиенте. Дизайн — минимализм в
тёмно-синем (`#1e293b`) и акцентном синем (`#3b82f6`), фон приложения `#f8fafc`,
системный шрифт, без внешних CDN и тяжёлых CSS-фреймворков.

## Функционал

- регистрация и вход, JWT-авторизация, роли `user` / `admin`;
- каталог из 300+ запчастей с поиском (регистронезависимым для кириллицы),
  фильтрами по категории, марке и модели автомобиля;
- сортировка каталога: по названию, по возрастанию/убыванию цены, по качеству;
- пагинация каталога по 24 карточки — кнопка «Показать ещё 24»;
- карточка детали: совместимые марки/модели и все предложения поставщиков;
- качество запчастей (`OEM` / `Original` / `Premium` / `Analog` / `Economy`),
  цена, наличие и срок поставки по каждому предложению;
- офферы «нет в наличии» показываются последними, кнопка заказа disabled;
- серый бейдж «Нет в наличии» для деталей, у которых нет доступных предложений;
- корзина с изменением количества и подсчётом итога;
- оформление заказа и история заказов пользователя;
- справочники поставщиков и истории поставок.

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

> Альтернатива: `sqlite3@5.1.7` тоже имеет N-API prebuilt `napi-v6-darwin-x64`
> (минимум macOS 10.7), но у него асинхронный API — при переходе придётся переписать
> обращения к БД в `server/src/db.js` и маршрутах.

---

## 3. Структура проекта

```text
coursework/
├── server/
│   ├── src/
│   │   ├── index.js              # Express, CORS, роуты
│   │   ├── config.js             # чтение .env, пути, секреты
│   │   ├── db.js                 # открытие SQLite + прогон миграций
│   │   ├── routes/
│   │   │   ├── auth.js           # register / login / me
│   │   │   └── shop.js           # каталог, корзина, заказы, справочники
│   │   ├── middleware/auth.js    # проверка JWT
│   │   ├── migrations/
│   │   │   ├── 001_init.sql      # users
│   │   │   ├── 002_shop.sql      # provider, items, deliveries, price_history
│   │   │   └── 003_shop_v2.sql   # марки, модели, категории, совместимость, offers, cart, orders
│   │   └── scripts/
│   │       ├── seed.js           # идемпотентный seed больших данных
│   │       └── makeAdmin.js      # выдача роли admin
│   ├── package.json
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx               # /, /items/:id, /cart, /orders, /providers, /deliveries
│   │   ├── pages/                # Login, Register, Dashboard, ItemPage, Cart, Orders, Providers, Deliveries
│   │   ├── components/           # Navbar, AuthLayout, Toast, TextField и др.
│   │   ├── context/              # AuthContext, CartContext, ToastContext
│   │   ├── api/                  # axios, shop.js, auth, ошибки
│   │   ├── constants/            # роли, качество, ключ токена
│   │   ├── utils/                # форматирование цен/дат, склонения
│   │   └── styles/               # tokens, base, components, auth, dashboard, shop
│   ├── package.json
│   └── vite.config.js
├── setup.sh
├── .nvmrc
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
npm run seed               # заполнить БД большими тестовыми данными
cp .env.example .env       # затем отредактируйте JWT_SECRET
npm run dev

# 3. Клиент (второй терминал)
cd ../client
npm install
npm run dev
```

Откройте **http://localhost:5173**.

> `npm run seed` можно запускать повторно: при наличии предложений он пишет
> `seed already applied` и ничего не меняет. Если база заполнена старой версией seed
> и нужны новые объёмы — выполните `npm run seed -- --reset`.

---

## 5. Переменные окружения (`server/.env`)

```dotenv
PORT=5000
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES_IN=7d
# DB_PATH=database.sqlite   # необязательно, путь от папки server/
```

Если `.env` отсутствует, сервер в режиме разработки поднимается с временным секретом и
пишет предупреждение в консоль. В `NODE_ENV=production` запуск без `JWT_SECRET` запрещён.

### Известная особенность CORS

Бэкенд принимает запросы с двух адресов фронтенда:

- `http://localhost:5173`
- `http://127.0.0.1:5173`

Оба адреса перечислены в `CLIENT_ORIGIN` через запятую. При изменении порта Vite добавьте
новый адрес в ту же переменную.

---

## 6. API

Базовый URL: `http://localhost:5000` (или через прокси `/api` на `5173`).
Все `/api/shop/*` защищены JWT (`Authorization: Bearer <token>`).
Ответы каталога/корзины/заказов: `{ "data": ... }`, ошибки: `{ "error": "..." }`.

| Метод | Путь | Описание |
| --- | --- | --- |
| `GET` | `/api/health` | Проверка, что сервер жив |
| `POST` | `/api/auth/register` | `{ email, username, password }` → `{ token, user }` |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ token, user }` |
| `GET` | `/api/auth/me` | Текущий пользователь |
| `GET` | `/api/shop/brands` | Марки авто |
| `GET` | `/api/shop/models?brandId=1` | Модели (опционально по марке) |
| `GET` | `/api/shop/categories` | Категории запчастей |
| `GET` | `/api/shop/items` | Каталог: `brandId`, `modelId`, `categoryId`, `search`, `sort`, `limit`, `offset` |
| `GET` | `/api/shop/items/:id` | Деталь + совместимые модели + предложения |
| `GET` | `/api/shop/cart` | Корзина текущего пользователя |
| `POST` | `/api/shop/cart` | `{ offer_id, quantity? }` — добавить/увеличить |
| `PATCH` | `/api/shop/cart/:id` | `{ quantity }`, `0` — удалить |
| `DELETE` | `/api/shop/cart/:id` | Удалить позицию |
| `DELETE` | `/api/shop/cart` | Очистить корзину |
| `POST` | `/api/shop/orders` | Оформить заказ из корзины |
| `GET` | `/api/shop/orders` | Заказы текущего пользователя |
| `GET` | `/api/shop/providers` | Поставщики |
| `GET` | `/api/shop/deliveries` | История поставок |
| `GET` | `/api/shop/price-history/:itemId` | История цен детали |

Сортировка каталога (`sort`): `name_asc`, `price_asc`, `price_desc`, `quality_desc`.
Ответ `GET /api/shop/items` содержит `{ data, total }`; `limit`/`offset` используются
для пагинации (клиент запрашивает по 24 карточки). Поиск `search` регистронезависим
для кириллицы благодаря SQLite-функции `lower_ru`.

---

## 7. База данных и миграции

- Файл: `server/database.sqlite` (создаётся при старте, если его нет).
- Миграции лежат в `server/src/migrations/` и применяются **автоматически** при запуске.
- Таблица `schema_migrations` хранит уже применённые файлы.

| Таблица | Назначение |
| --- | --- |
| `users` | Пользователи (email, username, password_hash, role) |
| `provider` | Поставщики |
| `items` | Детали: название, уникальный артикул, `category_id` |
| `deliveries` | История поставок (из первой итерации) |
| `price_history` | История изменения цен |
| `car_brands` | Марки автомобилей |
| `car_models` | Модели автомобилей (год от/до) |
| `categories` | Категории запчастей |
| `item_compatibility` | Совместимость детали с моделями (many-to-many) |
| `part_offers` | Предложения поставщиков: цена, качество, наличие, срок |
| `cart_items` | Корзина пользователя |
| `orders` | Заказы |
| `order_items` | Позиции заказов со снапшотом цены |

---

## 8. Тестовые данные

`server/src/scripts/seed.js` заполняет базу (идемпотентно, одной транзакцией):

- **20 марок** (Lada, Toyota, Volkswagen, BMW, Mercedes-Benz, Kia, Hyundai, Ford,
  Renault, Nissan, Skoda, Mazda, Audi, Honda, Mitsubishi, Peugeot, Citroen, Opel,
  Chevrolet, Subaru);
- **103 модели** (4–6 на марку, с годами выпуска);
- **12 категорий** (Двигатель, Тормозная система, Подвеска, Фильтры, Электрика,
  Кузов, Трансмиссия, Масла и жидкости, Охлаждение, Выхлопная система,
  Рулевое управление, Салон);
- **302 детали**: 56 «флагманских» с ручными названиями/артикулами и 246
  сгенерированных по шаблонам;
- **15 поставщиков** (4 из первой итерации + 11 новых);
- **1475 связей** совместимости деталь ↔ модель;
- **1379 предложений** поставщиков (3–6 на деталь) с разными ценами, качеством,
  наличием и сроками;
- **50 поставок** (5 записей из ЛР + 45 новых);
- **28 записей** истории цен на популярные детали.

Существующие 5 записей в `deliveries` (история поставок из первой итерации) сохраняются
при обычном `npm run seed`; при `--reset` они очищаются и вставляются заново.

### Обновление тестовых данных

Если база уже заполнена и нужно получить новые объёмы (или сбросить корзины/заказы),
используйте:

```bash
cd server
npm run seed -- --reset
# или
npm run seed:reset
```

Команда очищает все таблицы данных, **кроме `users` и `schema_migrations`**, и засеивает
базу заново. Пользователи и JWT-сессии сохраняются, корзины и заказы очищаются.
Обычный `npm run seed` при наличии данных ничего не меняет и пишет `seed already applied`.

---

## 9. Качество запчастей

| Grade | Балл | Значение | Цвет бейджа |
| --- | --- | --- | --- |
| `OEM` | 5 | Заводской оригинал — эталон качества | `#16a34a` |
| `Original` | 4 | Оригинальная деталь от поставщика конвейера | `#2563eb` |
| `Premium` | 3 | Улучшенный аналог с повышенным ресурсом | `#7c3aed` |
| `Analog` | 2 | Качественный аналог | `#ea580c` |
| `Economy` | 1 | Бюджетный вариант | `#64748b` |

Внутри одной детали цена `OEM` примерно в 3–4 раза выше `Economy` — это видно на
странице детали при сортировке предложений по цене.

---

## 10. Роли и админ

При регистрации все пользователи получают роль `user`. Роль отображается в навбаре.

```bash
cd server
npm run make-admin -- user@example.com
```

Функциональных различий для `admin` в магазине сейчас нет — роль заложена в схему БД
для будущего разграничения доступа.

---

## 11. Если что-то не ставится на macOS 10.13

### 11.1. `node-gyp`, `python2`, `gyp ERR!`

Для `better-sqlite3@8.7.0` компиляция **не должна** запускаться: используется готовый
бинарник. Если вы видите `gyp`, проверьте, что ставится именно нужная версия:

```bash
cd server
npm install better-sqlite3@8.7.0
```

### 11.2. Не скачался prebuilt-бинарник

```bash
curl -I https://github.com/WiseLibs/better-sqlite3/releases/download/v8.7.0/better-sqlite3-v8.7.0-node-v93-darwin-x64.tar.gz
```

Если сети нет во время установки, установите зависимости на машине с интернетом и
перенесите `server/node_modules`, `client/node_modules` и `package-lock.json`.
После `npm install` приложение работает офлайн.

### 11.3. Старый `npm` и TLS

Обновите `ca-certificates` или временно выполните `npm config set strict-ssl false`
(только для отладки).

### 11.4. Нет Xcode Command Line Tools

Для проекта они не требуются. Если macOS просит их установить — npm зачем-то пошёл
в `node-gyp`; остановите установку и проверьте пункт 11.1.

### 11.5. Запасной вариант без нативной сборки

Можно перейти на `sqlite3@5.1.7` (prebuilt `napi-v6-darwin-x64`) и переписать обращения
к БД на асинхронный API в `server/src/db.js` и маршрутах.

---

## 12. Чек-лист проверки

1. `node -v` показывает `v16.20.2` (или другую 16.x).
2. `cd server && npm install` завершился без `gyp`/`node-gyp`.
3. `cd server && npm run seed` → `seed applied`; `npm run seed -- --reset` → `data reset` + `seed applied`; повторный `npm run seed` → `seed already applied`.
4. `cd server && npm run dev` вывел `API запущено: http://localhost:5000`, миграции 001–003 применены.
5. `GET /api/health` → `{"status":"ok",...}`.
6. Объёмы в БД: `car_brands = 20`, `car_models = 103`, `categories = 12`, `items = 302`, `item_compatibility = 1475`, `provider = 15`, `part_offers = 1379`, `deliveries = 50`, `price_history = 28`.
7. С токеном `GET /api/shop/items?search=ремень` → ≥ 5 результатов.
8. `GET /api/shop/items?brandId=<Toyota>` → ≥ 25 результатов.
9. `GET /api/shop/items/:id` → 3–6 офферов с разными `quality_grade`.
10. `POST /api/shop/cart` с `quantity: 2` → позиция с количеством 2.
11. `POST /api/shop/orders` создаёт заказ; `GET /api/shop/cart` после этого пуст.
12. `GET /api/shop/orders` показывает созданный заказ.
13. `cd client && npm run build` — сборка без ошибок.
14. Интерфейс: фильтры, пагинация «Показать ещё 24», страница детали, корзина, заказы; бейдж «Нет в наличии».

---

## 13. Команды

```bash
# Сервер
cd server
npm run dev            # запуск API
npm run seed           # заполнить БД тестовыми данными (идемпотентно)
npm run seed -- --reset # очистить данные (кроме users) и засеять заново
npm run seed:reset     # то же, короткая команда
npm run make-admin -- user@example.com

# Клиент
cd client
npm run dev            # dev-сервер Vite
npm run build          # продакшн-сборка (target: safari13)
npm run preview        # предпросмотр сборки
```
