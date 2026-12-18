# АвтоДеталь

Курсовая работа: веб-приложение **магазина автозапчастей** с регистрацией пользователей,
JWT-авторизацией, подбором деталей по автомобилю, категориями, предложениями поставщиков,
корзиной и оформлением заказов.

Предметная область: **поставщики, детали, совместимость с марками/моделями авто,
поставки, история цен, предложения поставщиков, корзина и заказы**.

Стек: **Node.js 16 + Express 4 + MySQL 5.7+/8.0 (mysql2)** на сервере и
**React 18 + Vite 4 + React Router 6 + Axios** на клиенте. Дизайн — минимализм в
тёмно-синем (`#1e293b`) и акцентном синем (`#3b82f6`), фон приложения `#f8fafc`,
системный шрифт, без внешних CDN и тяжёлых CSS-фреймворков.

Документация проекта: `Пояснительная_записка_АвтоДеталь.docx` (и PDF-версия) —
пояснительная записка с UML-схемами и снимками экрана; исходники схем и
скриншотов находятся в `docs/report/`.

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
- серый бейдж «Нет в наличии» для деталей без доступных предложений;
- корзина с изменением количества и подсчётом итога;
- оформление заказа и история заказов пользователя;
- справочники поставщиков и истории поставок;
- **административная панель** (`/admin`): сводная статистика, управление ролями
  пользователей, статусами заказов, товарами и предложениями поставщиков.

---

## 1. Требования

| Инструмент | Версия | Зачем |
| --- | --- | --- |
| Node.js | **16.20.2** (16.x) | Последняя ветка с поддержкой macOS 10.13 High Sierra |
| npm | 8.x | Идёт в комплекте с Node 16 |
| MySQL | **5.7+** (проверено на 8.0.34) | Сервер базы данных |
| macOS | 10.13 High Sierra (x64) | Целевая машина для запуска |
| Браузер | Safari 13.1 / Chrome / Firefox | Фронтенд собирается под `safari13` |

Java, Docker, Gradle, Maven и SQLite **не используются**.
`mysql2` — чистый JavaScript, нативная компиляция и Xcode CLI Tools не нужны.

---

## 2. Зависимости и совместимость с Node 16

Все версии зафиксированы **точными номерами** в `package.json` и
`package-lock.json`, чтобы установка была воспроизводимой.

### Сервер (`server/package.json`)

| Пакет | Версия | Node 16 | Примечание |
| --- | --- | --- | --- |
| `express` | 4.21.2 | ✅ | Ветка Express 4 |
| `mysql2` | 3.11.5 | ✅ | Чистый JS, поддержка MySQL 5.7/8.0 |
| `jsonwebtoken` | 9.0.2 | ✅ | Требует Node ≥ 12 |
| `bcryptjs` | 2.4.3 | ✅ | Чистый JS, без нативной компиляции |
| `cors` | 2.8.5 | ✅ | — |
| `dotenv` | 16.4.5 | ✅ | Требует Node ≥ 12 |

### Клиент (`client/package.json`)

| Пакет | Версия | Node 16 | Примечание |
| --- | --- | --- | --- |
| `react` / `react-dom` | 18.3.1 | ✅ | React 18 |
| `react-router-dom` | 6.30.1 | ✅ | Ветка v6 (v7 требует Node 18) |
| `axios` | 1.7.9 | ✅ | Browser-сборка |
| `vite` | 4.5.14 | ✅ | Vite 4 (Vite 5+ требует Node 18) |
| `@vitejs/plugin-react` | 4.2.1 | ✅ | Требует Node ≥ 14.18 / 16 |

> `better-sqlite3` полностью удалён: проект больше не использует SQLite и
> не требует prebuilt-бинарников под Node 16.

---

## 3. Структура проекта

```text
coursework/
├── server/
│   ├── src/
│   │   ├── index.js              # Express, CORS, асинхронный запуск MySQL
│   │   ├── config.js             # .env: порт, JWT, параметры MySQL
│   │   ├── db.js                 # пул mysql2 + миграции + транзакции
│   │   ├── routes/
│   │   │   ├── auth.js           # register / login / me
│   │   │   ├── shop.js           # каталог, корзина, заказы, справочники
│   │   │   └── admin.js          # админ-API: сводка, роли, заказы, товары, офферы
│   │   ├── middleware/
│   │   │   ├── auth.js           # проверка JWT
│   │   │   ├── admin.js          # проверка роли admin
│   │   │   └── asyncHandler.js   # обёртка async-роутов для Express 4
│   │   ├── migrations/
│   │   │   ├── 001_init.sql      # users
│   │   │   ├── 002_shop.sql      # provider, items, deliveries, price_history
│   │   │   └── 003_shop_v2.sql   # марки, модели, категории, offers, cart, orders
│   │   └── scripts/
│   │       ├── seed.js           # идемпотентный seed + --reset
│   │       └── makeAdmin.js      # выдача роли admin
│   ├── package.json
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx               # /, /items/:id, /cart, /orders, /providers, /deliveries, /admin
│   │   ├── pages/                # Login, Register, Dashboard, ItemPage, Cart, Orders, Providers, Deliveries, Admin
│   │   ├── components/           # Navbar, AdminRoute, AuthLayout, Toast, TextField и др.
│   │   ├── context/              # AuthContext, CartContext, ToastContext
│   │   ├── api/                  # axios, index.js, shop.js, admin.js, ошибки
│   │   ├── constants/            # роли, качество, ключ токена
│   │   ├── utils/                # форматирование цен/дат, склонения
│   │   └── styles/               # tokens, base, components, auth, dashboard, shop, admin
│   ├── package.json
│   └── vite.config.js
├── setup.sh
├── .nvmrc
├── .gitignore
├── docs/
│   └── report/                   # пояснительная записка, UML-схемы, скриншоты, скрипты сборки
├── Пояснительная_записка_АвтоДеталь.docx
├── Пояснительная_записка_АвтоДеталь.pdf
└── README.md
```

---

## 4. Установка MySQL

### macOS 10.13 High Sierra

На High Sierra удобнее всего **MySQL 5.7.x** (установщик Oracle или сборка с
mysql.com). MySQL 8.0 может требовать более новую версию macOS — если установщик
не запускается, используйте 5.7. Код проекта совместим с обеими ветками.

После установки запустите сервер MySQL и создайте базу и пользователя:

```bash
mysql -u root -p

CREATE DATABASE autopassport
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'autopassport'@'%' IDENTIFIED BY 'change-me';
GRANT ALL PRIVILEGES ON autopassport.* TO 'autopassport'@'%';
FLUSH PRIVILEGES;
EXIT;
```

> Для локальной разработки можно использовать `root` и указать его пароль в `.env`.
> `%` в `CREATE USER` — упрощение для локальной машины; в реальном проекте
> ограничьте хост.

`db.js` умеет создать базу автоматически (`CREATE DATABASE IF NOT EXISTS`), если у
пользователя есть право `CREATE`. Если права нет — создайте базу вручную командой выше,
проект подключится к существующей.

---

## 5. Быстрый запуск

### Вариант А — через `setup.sh`

```bash
cd coursework
chmod +x setup.sh
./setup.sh
```

Скрипт проверяет Node.js, наличие MySQL-клиента, ставит зависимости,
создаёт `server/.env` из `.env.example`. **Обязательно проверьте DB_* в `.env`.**

### Вариант Б — вручную

```bash
# 1. Node.js
node -v        # v16.20.2
npm -v         # 8.19.4

# 2. Сервер
cd server
npm install
cp .env.example .env       # укажите DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME
npm run seed               # миграции + тестовые данные
npm run dev                # http://localhost:5000

# 3. Клиент (второй терминал)
cd ../client
npm install
npm run dev                # http://localhost:5173
```

---

## 6. Переменные окружения (`server/.env`)

```dotenv
PORT=5000
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES_IN=7d

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=autopassport
DB_PASSWORD=change-me
DB_NAME=autopassport
```

Если `.env` отсутствует, сервер использует `root` без пароля и базу `autopassport`
(подходит только для локального теста). В `NODE_ENV=production` запуск без
`JWT_SECRET` запрещён.

### Известная особенность CORS

Бэкенд принимает запросы с двух адресов фронтенда:

- `http://localhost:5173`
- `http://127.0.0.1:5173`

Оба адреса перечислены в `CLIENT_ORIGIN` через запятую.

---

## 7. API

Базовый URL: `http://localhost:5000` (или через прокси `/api` на `5173`).
Все `/api/shop/*` защищены JWT (`Authorization: Bearer <token>`).
Маршруты `/api/admin/*` дополнительно требуют роль `admin`.
Ответы: `{ "data": ... }`, ошибки: `{ "error": "..." }`.

| Метод | Путь | Описание |
| --- | --- | --- |
| `GET` | `/api/health` | Проверка сервера |
| `POST` | `/api/auth/register` | `{ email, username, password }` → `{ token, user }` |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ token, user }` |
| `GET` | `/api/auth/me` | Текущий пользователь |
| `GET` | `/api/shop/brands` | Марки авто |
| `GET` | `/api/shop/models?brandId=1` | Модели (опционально по марке) |
| `GET` | `/api/shop/categories` | Категории |
| `GET` | `/api/shop/items` | Каталог: `brandId`, `modelId`, `categoryId`, `search`, `sort`, `limit`, `offset` |
| `GET` | `/api/shop/items/:id` | Деталь + совместимые модели + предложения |
| `GET` | `/api/shop/cart` | Корзина пользователя |
| `POST` | `/api/shop/cart` | `{ offer_id, quantity? }` |
| `PATCH` | `/api/shop/cart/:id` | `{ quantity }`, `0` — удалить |
| `DELETE` | `/api/shop/cart/:id` | Удалить позицию |
| `DELETE` | `/api/shop/cart` | Очистить корзину |
| `POST` | `/api/shop/orders` | Оформить заказ |
| `GET` | `/api/shop/orders` | Заказы пользователя |
| `GET` | `/api/shop/providers` | Поставщики |
| `GET` | `/api/shop/deliveries` | История поставок |
| `GET` | `/api/shop/price-history/:itemId` | История цен |

`GET /api/shop/items` возвращает `{ data, total }`. Сортировка: `name_asc`,
`price_asc`, `price_desc`, `quality_desc`.

### Административные маршруты

Все маршруты ниже требуют JWT и роль `admin`; для остальных пользователей
сервер возвращает `403`.

| Метод | Путь | Описание |
| --- | --- | --- |
| `GET` | `/api/admin/stats` | Сводка: пользователи, товары, офферы, заказы, выручка, ожидающие заказы, товары без наличия |
| `GET` | `/api/admin/users?search=` | Пользователи с числом заказов и суммой |
| `PATCH` | `/api/admin/users/:id/role` | `{ role: "user" \| "admin" }`; нельзя понизить себя или последнего администратора |
| `GET` | `/api/admin/orders` | Все заказы с покупателем и позициями |
| `PATCH` | `/api/admin/orders/:id/status` | `{ status }`: `pending`, `paid`, `shipped`, `completed`, `cancelled` |
| `GET` | `/api/admin/items?search=` | Все детали: категория, число офферов, наличие, диапазон цен |
| `POST` | `/api/admin/items` | `{ i_name, i_number, category_id }` |
| `PATCH` | `/api/admin/items/:id` | Изменить название, артикул, категорию |
| `DELETE` | `/api/admin/items/:id` | Удалить деталь; `409`, если её офферы используются в заказах |
| `GET` | `/api/admin/offers?search=&limit=` | Предложения поставщиков (по умолчанию первые 100) |
| `POST` | `/api/admin/offers` | `{ item_id, provider_id, price, quality_grade, stock, delivery_days }` |
| `PATCH` | `/api/admin/offers/:id` | Цена, качество, наличие, срок поставки |
| `DELETE` | `/api/admin/offers/:id` | Удалить оффер; `409`, если он используется в заказах |

---

## 8. База данных и миграции

- СУБД: **MySQL 5.7+ / 8.0**, кодировка `utf8mb4`, collation `utf8mb4_unicode_ci`.
- Пул соединений: `mysql2/promise`, `connectionLimit: 10`.
- Миграции: `server/src/migrations/*.sql`, применяются автоматически при старте.
- Учёт применённых миграций: таблица `schema_migrations`.
- Транзакции: `db.withTransaction()` (используется при seed и оформлении заказа).

| Таблица | Назначение |
| --- | --- |
| `users` | Пользователи (email, username, password_hash, role) |
| `provider` | Поставщики |
| `items` | Детали (название, артикул, category_id) |
| `deliveries` | История поставок |
| `price_history` | История изменения цен |
| `car_brands` | Марки автомобилей |
| `car_models` | Модели автомобилей |
| `categories` | Категории запчастей |
| `item_compatibility` | Совместимость детали с моделями |
| `part_offers` | Предложения поставщиков |
| `cart_items` | Корзина |
| `orders` | Заказы |
| `order_items` | Позиции заказов со снапшотом цены |

### Перенос со SQLite

Старый файл `server/database.sqlite` больше не используется. Проект стартует с
чистой MySQL-базой, схема создаётся миграциями, данные — `npm run seed`.
Если нужен перенос существующих пользователей/заказов из SQLite, его нужно
выполнять отдельным скриптом (в текущей поставке не требуется).

---

## 9. Тестовые данные

`server/src/scripts/seed.js` заполняет MySQL (идемпотентно, одной транзакцией):

- **20 марок** (Lada, Toyota, Volkswagen, BMW, Mercedes-Benz, Kia, Hyundai, Ford,
  Renault, Nissan, Skoda, Mazda, Audi, Honda, Mitsubishi, Peugeot, Citroen, Opel,
  Chevrolet, Subaru);
- **103 модели** (4–6 на марку, с годами выпуска);
- **12 категорий**;
- **302 детали** (56 флагманских + 246 сгенерированных);
- **15 поставщиков**;
- **1475 связей** совместимости;
- **1379 предложений** (3–6 на деталь);
- **50 поставок** (5 из ЛР + 45 новых);
- **28 записей** истории цен.

### Обновление тестовых данных

```bash
cd server
npm run seed -- --reset
# или
npm run seed:reset
```

Команда очищает все таблицы данных, **кроме `users` и `schema_migrations`**, и
засеивает базу заново. Пользователи и JWT-сессии сохраняются, корзины и заказы
очищаются. Обычный `npm run seed` при наличии данных пишет `seed already applied`.

---

## 10. Качество запчастей

| Grade | Балл | Значение | Цвет бейджа |
| --- | --- | --- | --- |
| `OEM` | 5 | Заводской оригинал | `#16a34a` |
| `Original` | 4 | Оригинал от поставщика конвейера | `#2563eb` |
| `Premium` | 3 | Улучшенный аналог | `#7c3aed` |
| `Analog` | 2 | Качественный аналог | `#ea580c` |
| `Economy` | 1 | Бюджетный вариант | `#64748b` |

---

## 11. Роли и административная панель

```bash
cd server
npm run make-admin -- user@example.com
```

Роли хранятся в `users.role`: `user` — обычный покупатель, `admin` — администратор.
Скрипт `make-admin` меняет роль по email. После изменения роли нужно выйти и
снова войти (JWT пересоздаётся с актуальной ролью; сервер всё равно проверяет
роль по базе при каждом запросе).

Администратору в навбаре становится доступна ссылка **«Админ-панель»** (`/admin`).
Страница защищена компонентом `AdminRoute`: обычный пользователь при переходе
на `/admin` перенаправляется в каталог. Все запросы `/api/admin/*` дополнительно
проверяются на сервере middleware `requireAdmin` — скрытие ссылки не является
защитой.

В админ-панели пять разделов:

- **Обзор** — семь показателей (пользователи, детали, предложения, заказы,
  выручка без отменённых заказов, заказы в обработке, детали без наличия)
  и последние пять заказов;
- **Пользователи** — поиск по имени/email, просмотр числа заказов и суммы,
  изменение роли. Нельзя изменить собственную роль и снять роль с последнего
  администратора (проверяется и на сервере);
- **Заказы** — все заказы с покупателем, раскрываемый состав заказа и смена
  статуса (`pending`, `paid`, `shipped`, `completed`, `cancelled`);
- **Товары** — поиск, добавление, изменение названия/артикула/категории и
  удаление детали. Артикул уникален; удалить деталь, чьи офферы уже вошли
  в заказ, нельзя — сервер вернёт `409`;
- **Предложения** — поиск по детали, артикулу, поставщику или качеству,
  добавление и редактирование цены, наличия, срока и градации качества.
  Для градаций `OEM`–`Economy` сервер сам выставляет `quality_score` 5–1.

---

## 12. Если MySQL не подключается

### `ECONNREFUSED 127.0.0.1:3306`

MySQL не запущен или слушает другой порт. Проверьте:

```bash
mysqladmin -h 127.0.0.1 -P 3306 -u root -p ping
```

### `ER_ACCESS_DENIED_ERROR`

Неверные `DB_USER`/`DB_PASSWORD` или у пользователя нет прав на хост. Проверьте
`.env` и при необходимости создайте пользователя заново:

```sql
CREATE USER 'autopassport'@'%' IDENTIFIED BY 'change-me';
GRANT ALL PRIVILEGES ON autopassport.* TO 'autopassport'@'%';
FLUSH PRIVILEGES;
```

### `ER_BAD_DB_ERROR`

База не создана и у пользователя нет права `CREATE`. Создайте её вручную:

```sql
CREATE DATABASE autopassport CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### `ER_NOT_SUPPORTED_AUTH_MODE`

Старый драйвер не понимает `caching_sha2_password` MySQL 8. В проекте используется
`mysql2@3.11.5`, который это поддерживает. Если ошибка всё же появилась — проверьте,
что установлена именно эта версия.

### MySQL 8.0 не ставится на macOS 10.13

Используйте MySQL 5.7.x — схема и запросы проекта совместимы с 5.7.
Нативная компиляция для `mysql2` не требуется.

---

## 13. Чек-лист проверки

1. `node -v` → `v16.20.2`.
2. MySQL запущен, база/пользователь созданы, `.env` заполнен.
3. `cd server && npm install` — без `node-gyp`/нативной сборки.
4. `cd server && npm run seed` → миграции 001–003, `seed applied`, объёмы:
   `brands 20`, `models 103`, `categories 12`, `items 302`,
   `compatibility 1475`, `providers 15`, `offers 1379`,
   `deliveries 50`, `price_history 28`.
5. `npm run seed -- --reset` → `data reset` + `seed applied`; пользователь и JWT живы,
   корзина/заказы пусты.
6. `GET /api/health` → `{"status":"ok",...}`.
7. `GET /api/shop/items?search=ремень` → ≥ 5 результатов.
8. `GET /api/shop/items?brandId=<Toyota>` → ≥ 25 результатов.
9. `GET /api/shop/items/:id` → 3–6 офферов с разными `quality_grade`.
10. `POST /api/shop/cart` с `quantity: 2` → позиция с количеством 2.
11. `POST /api/shop/orders` → заказ создан, `GET /api/shop/cart` пуст.
12. `GET /api/shop/orders` → заказ виден.
13. `cd client && npm run build` — без ошибок.
14. Выдать роль администратора: `npm run make-admin -- <email>`, войти заново —
    в навбаре появляется «Админ-панель», `/admin` открывается.
15. Обычный пользователь не видит ссылку «Админ-панель»; `GET /api/admin/stats`
    возвращает `403`, переход на `/admin` перенаправляет в каталог.
16. В админ-панели работают разделы «Обзор», «Пользователи», «Заказы»,
    «Товары», «Предложения»; смена статуса заказа отражается в «Заказах»
    пользователя.
17. В разделе «Товары» создаётся тестовая деталь, затем в «Предложениях» —
    оффер для неё; после удаления тестовых записей количество снова равно
    302 деталям и 1379 офферам.

---

## 14. Команды

```bash
# Сервер
cd server
npm run dev             # запуск API (MySQL)
npm run seed            # миграции + тестовые данные
npm run seed -- --reset # очистить данные (кроме users) и засеять заново
npm run seed:reset      # то же, короткая команда
npm run make-admin -- user@example.com

# Клиент
cd client
npm run dev             # dev-сервер Vite
npm run build           # продакшн-сборка (target: safari13)
npm run preview         # предпросмотр сборки
```
