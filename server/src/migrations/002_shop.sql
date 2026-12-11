-- Поставщики, детали, поставки и история цен.
-- Тестовые данные не вставляются здесь: этим занимается server/src/scripts/seed.js.

CREATE TABLE IF NOT EXISTS provider (
  p_user_ID INT NOT NULL AUTO_INCREMENT,
  p_name VARCHAR(255) NOT NULL,
  p_address VARCHAR(255) NOT NULL,
  p_phone VARCHAR(20) NOT NULL,
  PRIMARY KEY (p_user_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS items (
  i_item_ID INT NOT NULL AUTO_INCREMENT,
  i_name VARCHAR(255) NOT NULL,
  i_number VARCHAR(100) NOT NULL,
  PRIMARY KEY (i_item_ID),
  UNIQUE KEY uq_items_number (i_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS deliveries (
  d_delivery_ID INT NOT NULL AUTO_INCREMENT,
  d_provider_ID INT NOT NULL,
  d_item_ID INT NOT NULL,
  d_date DATE NOT NULL,
  d_quantity INT NOT NULL,
  d_price DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (d_delivery_ID),
  KEY idx_deliveries_item (d_item_ID),
  KEY idx_deliveries_provider (d_provider_ID),
  CONSTRAINT fk_deliveries_provider FOREIGN KEY (d_provider_ID)
    REFERENCES provider (p_user_ID) ON DELETE CASCADE,
  CONSTRAINT fk_deliveries_item FOREIGN KEY (d_item_ID)
    REFERENCES items (i_item_ID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS price_history (
  ph_record INT NOT NULL AUTO_INCREMENT,
  ph_item_ID INT NOT NULL,
  ph_date DATE NOT NULL,
  ph_old_price DECIMAL(10,2) NOT NULL,
  ph_new_price DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (ph_record),
  KEY idx_price_history_item (ph_item_ID),
  CONSTRAINT fk_price_history_item FOREIGN KEY (ph_item_ID)
    REFERENCES items (i_item_ID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
