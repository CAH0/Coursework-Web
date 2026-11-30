-- Магазин автозапчастей, версия 2: марки/модели, категории, совместимость,
-- предложения поставщиков, корзина и заказы. Существующие таблицы не удаляются.

CREATE TABLE IF NOT EXISTS car_brands (
  brand_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name        VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS car_models (
  model_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id    INTEGER NOT NULL,
  name        VARCHAR(100) NOT NULL,
  year_from   INTEGER,
  year_to     INTEGER,
  FOREIGN KEY (brand_id) REFERENCES car_brands(brand_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categories (
  category_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name        VARCHAR(100) NOT NULL UNIQUE
);

-- Категория детали. NULL допустим для старых записей до заполнения seed-скриптом.
ALTER TABLE items ADD COLUMN category_id INTEGER REFERENCES categories(category_id);

CREATE TABLE IF NOT EXISTS item_compatibility (
  item_id     INTEGER NOT NULL,
  model_id    INTEGER NOT NULL,
  PRIMARY KEY (item_id, model_id),
  FOREIGN KEY (item_id)  REFERENCES items(i_item_ID)    ON DELETE CASCADE,
  FOREIGN KEY (model_id) REFERENCES car_models(model_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS part_offers (
  offer_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id       INTEGER NOT NULL,
  provider_id   INTEGER NOT NULL,
  price         DECIMAL(10,2) NOT NULL,
  quality_grade VARCHAR(20) NOT NULL CHECK (quality_grade IN ('OEM','Original','Premium','Analog','Economy')),
  quality_score INTEGER NOT NULL CHECK (quality_score BETWEEN 1 AND 5),
  stock         INTEGER NOT NULL DEFAULT 0,
  delivery_days INTEGER NOT NULL DEFAULT 3,
  FOREIGN KEY (item_id)     REFERENCES items(i_item_ID)     ON DELETE CASCADE,
  FOREIGN KEY (provider_id) REFERENCES provider(p_user_ID)  ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cart_items (
  cart_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL,
  offer_id     INTEGER NOT NULL,
  quantity     INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  added_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)  REFERENCES users(id)            ON DELETE CASCADE,
  FOREIGN KEY (offer_id) REFERENCES part_offers(offer_id) ON DELETE CASCADE,
  UNIQUE (user_id, offer_id)
);

CREATE TABLE IF NOT EXISTS orders (
  order_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status       VARCHAR(20) NOT NULL DEFAULT 'pending',
  total_price  DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS order_items (
  order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id      INTEGER NOT NULL,
  offer_id      INTEGER NOT NULL,
  quantity      INTEGER NOT NULL,
  price_at_order DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id)      ON DELETE CASCADE,
  FOREIGN KEY (offer_id) REFERENCES part_offers(offer_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_items_category      ON items(category_id);
CREATE INDEX IF NOT EXISTS idx_offers_item          ON part_offers(item_id);
CREATE INDEX IF NOT EXISTS idx_offers_provider      ON part_offers(provider_id);
CREATE INDEX IF NOT EXISTS idx_compat_model         ON item_compatibility(model_id);
CREATE INDEX IF NOT EXISTS idx_cart_user            ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order    ON order_items(order_id);
