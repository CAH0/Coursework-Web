-- Магазин, версия 2: марки/модели, категории, совместимость,
-- предложения поставщиков, корзина и заказы.

CREATE TABLE IF NOT EXISTS car_brands (
  brand_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY (brand_id),
  UNIQUE KEY uq_car_brands_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS car_models (
  model_id INT NOT NULL AUTO_INCREMENT,
  brand_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  year_from INT NULL,
  year_to INT NULL,
  PRIMARY KEY (model_id),
  KEY idx_car_models_brand (brand_id),
  CONSTRAINT fk_car_models_brand FOREIGN KEY (brand_id)
    REFERENCES car_brands (brand_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  category_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY (category_id),
  UNIQUE KEY uq_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE items ADD COLUMN category_id INT NULL;
ALTER TABLE items ADD CONSTRAINT fk_items_category FOREIGN KEY (category_id)
  REFERENCES categories (category_id) ON DELETE SET NULL;
CREATE INDEX idx_items_category ON items (category_id);

CREATE TABLE IF NOT EXISTS item_compatibility (
  item_id INT NOT NULL,
  model_id INT NOT NULL,
  PRIMARY KEY (item_id, model_id),
  KEY idx_compat_model (model_id),
  CONSTRAINT fk_compat_item FOREIGN KEY (item_id)
    REFERENCES items (i_item_ID) ON DELETE CASCADE,
  CONSTRAINT fk_compat_model FOREIGN KEY (model_id)
    REFERENCES car_models (model_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS part_offers (
  offer_id INT NOT NULL AUTO_INCREMENT,
  item_id INT NOT NULL,
  provider_id INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quality_grade VARCHAR(20) NOT NULL,
  quality_score INT NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  delivery_days INT NOT NULL DEFAULT 3,
  PRIMARY KEY (offer_id),
  KEY idx_offers_item (item_id),
  KEY idx_offers_provider (provider_id),
  CONSTRAINT fk_offers_item FOREIGN KEY (item_id)
    REFERENCES items (i_item_ID) ON DELETE CASCADE,
  CONSTRAINT fk_offers_provider FOREIGN KEY (provider_id)
    REFERENCES provider (p_user_ID) ON DELETE CASCADE,
  CONSTRAINT chk_offers_grade CHECK (quality_grade IN ('OEM','Original','Premium','Analog','Economy')),
  CONSTRAINT chk_offers_score CHECK (quality_score BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cart_items (
  cart_item_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  offer_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  added_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (cart_item_id),
  UNIQUE KEY uq_cart_user_offer (user_id, offer_id),
  KEY idx_cart_user (user_id),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_offer FOREIGN KEY (offer_id)
    REFERENCES part_offers (offer_id) ON DELETE CASCADE,
  CONSTRAINT chk_cart_quantity CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  order_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  total_price DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_id),
  KEY idx_orders_user (user_id),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  order_item_id INT NOT NULL AUTO_INCREMENT,
  order_id INT NOT NULL,
  offer_id INT NOT NULL,
  quantity INT NOT NULL,
  price_at_order DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_item_id),
  KEY idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id)
    REFERENCES orders (order_id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_offer FOREIGN KEY (offer_id)
    REFERENCES part_offers (offer_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
