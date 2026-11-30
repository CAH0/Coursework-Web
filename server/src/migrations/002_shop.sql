-- Магазин автозапчастей: поставщики, детали, поставки и история цен.
-- Старая заготовка таблицы автомобилей удаляется.

DROP TABLE IF EXISTS cars;

CREATE TABLE IF NOT EXISTS provider (
  p_user_ID   INTEGER PRIMARY KEY AUTOINCREMENT,
  p_name      VARCHAR(255) NOT NULL,
  p_address   VARCHAR(255) NOT NULL,
  p_phone     VARCHAR(20)  NOT NULL
);

CREATE TABLE IF NOT EXISTS items (
  i_item_ID   INTEGER PRIMARY KEY AUTOINCREMENT,
  i_name      VARCHAR(255) NOT NULL,
  i_number    VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS deliveries (
  d_delivery_ID INTEGER PRIMARY KEY AUTOINCREMENT,
  d_provider_ID INTEGER NOT NULL,
  d_item_ID     INTEGER NOT NULL,
  d_date        DATE NOT NULL,
  d_quantity    INTEGER NOT NULL,
  d_price       DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (d_provider_ID) REFERENCES provider(p_user_ID) ON DELETE CASCADE,
  FOREIGN KEY (d_item_ID)     REFERENCES items(i_item_ID)     ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS price_history (
  ph_record     INTEGER PRIMARY KEY AUTOINCREMENT,
  ph_item_ID    INTEGER NOT NULL,
  ph_date       DATE NOT NULL,
  ph_old_price  DECIMAL(10,2) NOT NULL,
  ph_new_price  DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (ph_item_ID) REFERENCES items(i_item_ID) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_deliveries_item     ON deliveries(d_item_ID);
CREATE INDEX IF NOT EXISTS idx_deliveries_provider ON deliveries(d_provider_ID);
CREATE INDEX IF NOT EXISTS idx_price_history_item  ON price_history(ph_item_ID);

-- Тестовые данные. Поставщики вставляются только в пустую таблицу,
-- детали — через INSERT OR IGNORE по уникальному артикулу, поставки — в пустую таблицу.

INSERT INTO provider (p_name, p_address, p_phone)
SELECT p_name, p_address, p_phone FROM (
  SELECT 'ООО "Деталь-Плюс"' AS p_name, 'г. Москва, ул. Промышленная, д. 15' AS p_address, '+7 (495) 123-45-67' AS p_phone
  UNION ALL SELECT 'ИП Иванов А.С.', 'г. Санкт-Петербург, пр. Невский, д. 42', '+7 (812) 234-56-78'
  UNION ALL SELECT 'ЗАО "ТехноКом"', 'г. Екатеринбург, ул. Машиностроителей, 8', '+7 (343) 345-67-89'
  UNION ALL SELECT 'ООО "Ресурс-Снаб"', 'г. Казань, ул. Техническая, д. 22', '+7 (843) 456-78-90'
) seed
WHERE NOT EXISTS (SELECT 1 FROM provider);

INSERT OR IGNORE INTO items (i_name, i_number) VALUES
  ('Ремень ГРМ GATES 5PK1075', 'RG-5PK1075'),
  ('Фильтр масляный MANN W914/2', 'FM-W914/2'),
  ('Свеча зажигания NGK BKR6E', 'SV-BKR6E'),
  ('Тормозные колодки передние Brembo P68035', 'TP-P68035');

INSERT INTO deliveries (d_provider_ID, d_item_ID, d_date, d_quantity, d_price)
SELECT d_provider_ID, d_item_ID, d_date, d_quantity, d_price FROM (
  SELECT 1 AS d_provider_ID, 1 AS d_item_ID, '2025-01-10' AS d_date, 50 AS d_quantity, 1200.00 AS d_price
  UNION ALL SELECT 2, 2, '2025-01-15', 100, 320.50
  UNION ALL SELECT 1, 3, '2025-01-20', 200, 180.00
  UNION ALL SELECT 3, 4, '2025-02-05', 20, 2150.00
  UNION ALL SELECT 2, 1, '2025-02-10', 30, 1150.00
) seed
WHERE NOT EXISTS (SELECT 1 FROM deliveries);
