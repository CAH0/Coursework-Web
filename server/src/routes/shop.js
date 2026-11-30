'use strict';

const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/auth');

// SQLite LIKE не умеет регистронезависимый поиск по кириллице.
// Небольшая пользовательская функция закрывает этот пробел без изменения схемы.
db.function('lower_ru', (value) =>
  String(value === null || value === undefined ? '' : value).toLowerCase()
);

const router = express.Router();

function toInteger(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

function toPositiveInt(value) {
  const number = toInteger(value);
  return number !== null && number > 0 ? number : null;
}

function toNonNegativeInt(value) {
  const number = toInteger(value);
  return number !== null && number >= 0 ? number : null;
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

const listBrands = db.prepare('SELECT brand_id, name FROM car_brands ORDER BY name ASC');
const listCategories = db.prepare('SELECT category_id, name FROM categories ORDER BY name ASC');
const listModelsByBrand = db.prepare(`
  SELECT model_id, brand_id, name, year_from, year_to
  FROM car_models
  WHERE brand_id = ?
  ORDER BY name ASC
`);
const listAllModels = db.prepare(`
  SELECT model_id, brand_id, name, year_from, year_to
  FROM car_models
  ORDER BY name ASC
`);

const listProviders = db.prepare(`
  SELECT p_user_ID, p_name, p_address, p_phone
  FROM provider
  ORDER BY p_name ASC
`);

const listDeliveries = db.prepare(`
  SELECT
    d.d_delivery_ID,
    d.d_date,
    d.d_quantity,
    d.d_price,
    p.p_user_ID AS provider_id,
    p.p_name AS provider_name,
    i.i_item_ID AS item_id,
    i.i_name AS item_name,
    i.i_number AS item_number
  FROM deliveries d
  JOIN provider p ON p.p_user_ID = d.d_provider_ID
  JOIN items i ON i.i_item_ID = d.d_item_ID
  ORDER BY d.d_date DESC, d.d_delivery_ID DESC
`);

const findItem = db.prepare('SELECT i_item_ID FROM items WHERE i_item_ID = ?');
const listPriceHistory = db.prepare(`
  SELECT ph_record, ph_item_ID, ph_date, ph_old_price, ph_new_price
  FROM price_history
  WHERE ph_item_ID = ?
  ORDER BY ph_date DESC, ph_record DESC
`);

const findOffer = db.prepare('SELECT offer_id FROM part_offers WHERE offer_id = ?');
const findCartRow = db.prepare(
  'SELECT cart_item_id, quantity FROM cart_items WHERE user_id = ? AND offer_id = ?'
);
const findCartRowById = db.prepare(
  'SELECT cart_item_id FROM cart_items WHERE cart_item_id = ? AND user_id = ?'
);
const insertCartRow = db.prepare(
  'INSERT INTO cart_items (user_id, offer_id, quantity) VALUES (?, ?, ?)'
);
const incrementCartRow = db.prepare(
  'UPDATE cart_items SET quantity = quantity + ? WHERE cart_item_id = ?'
);
const updateCartRow = db.prepare(
  'UPDATE cart_items SET quantity = ? WHERE cart_item_id = ? AND user_id = ?'
);
const deleteCartRow = db.prepare('DELETE FROM cart_items WHERE cart_item_id = ? AND user_id = ?');
const deleteUserCart = db.prepare('DELETE FROM cart_items WHERE user_id = ?');
const listCartRows = db.prepare(`
  SELECT
    ci.cart_item_id,
    ci.offer_id,
    ci.quantity,
    i.i_item_ID,
    i.i_name,
    i.i_number,
    o.price,
    o.quality_grade,
    o.quality_score,
    p.p_name AS provider_name
  FROM cart_items ci
  JOIN part_offers o ON o.offer_id = ci.offer_id
  JOIN items i ON i.i_item_ID = o.item_id
  JOIN provider p ON p.p_user_ID = o.provider_id
  WHERE ci.user_id = ?
  ORDER BY ci.added_at DESC, ci.cart_item_id DESC
`);

const getCartForOrder = db.prepare(`
  SELECT ci.offer_id, ci.quantity, o.price
  FROM cart_items ci
  JOIN part_offers o ON o.offer_id = ci.offer_id
  WHERE ci.user_id = ?
`);
const insertOrder = db.prepare(
  'INSERT INTO orders (user_id, status, total_price) VALUES (?, ?, ?)'
);
const insertOrderItem = db.prepare(`
  INSERT INTO order_items (order_id, offer_id, quantity, price_at_order)
  VALUES (?, ?, ?, ?)
`);
const findOrder = db.prepare(
  'SELECT order_id, created_at, status, total_price FROM orders WHERE order_id = ? AND user_id = ?'
);
const listOrders = db.prepare(`
  SELECT order_id, created_at, status, total_price
  FROM orders
  WHERE user_id = ?
  ORDER BY order_id DESC
`);
const listOrderItems = db.prepare(`
  SELECT
    oi.order_item_id,
    oi.quantity,
    oi.price_at_order,
    i.i_item_ID,
    i.i_name,
    i.i_number,
    p.p_name AS provider_name,
    o.quality_grade
  FROM order_items oi
  JOIN part_offers o ON o.offer_id = oi.offer_id
  JOIN items i ON i.i_item_ID = o.item_id
  JOIN provider p ON p.p_user_ID = o.provider_id
  WHERE oi.order_id = ?
  ORDER BY oi.order_item_id ASC
`);

const ITEM_SELECT = `
  SELECT
    i.i_item_ID,
    i.i_name,
    i.i_number,
    i.category_id,
    c.name AS category_name,
    (SELECT MIN(price) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS min_price,
    (SELECT MAX(price) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS max_price,
    (SELECT quality_score FROM part_offers o
      WHERE o.item_id = i.i_item_ID
      ORDER BY quality_score DESC, price ASC LIMIT 1) AS best_quality_score,
    (SELECT quality_grade FROM part_offers o
      WHERE o.item_id = i.i_item_ID
      ORDER BY quality_score DESC, price ASC LIMIT 1) AS best_quality_grade,
    (SELECT COUNT(*) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS offers_count,
    (SELECT COALESCE(SUM(stock), 0) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS total_stock
  FROM items i
  LEFT JOIN categories c ON c.category_id = i.category_id
`;

const SORTS = {
  name_asc: 'i.i_name COLLATE NOCASE ASC',
  price_asc: 'min_price ASC, i.i_name COLLATE NOCASE ASC',
  price_desc: 'min_price DESC, i.i_name COLLATE NOCASE ASC',
  quality_desc: 'best_quality_score DESC, min_price ASC, i.i_name COLLATE NOCASE ASC'
};

function getCartState(userId) {
  const rows = listCartRows.all(userId);
  const items = rows.map((row) => ({
    cart_item_id: row.cart_item_id,
    offer_id: row.offer_id,
    quantity: row.quantity,
    item: {
      i_item_ID: row.i_item_ID,
      i_name: row.i_name,
      i_number: row.i_number
    },
    offer: {
      price: row.price,
      quality_grade: row.quality_grade,
      quality_score: row.quality_score,
      provider_name: row.provider_name
    },
    subtotal: roundMoney(row.price * row.quantity)
  }));
  const total = roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));

  return { items: items, total: total };
}

function getOrderWithItems(orderId, userId) {
  const order = findOrder.get(orderId, userId);

  if (!order) {
    return null;
  }

  return Object.assign({}, order, { items: listOrderItems.all(orderId) });
}

router.use(requireAuth);

// --- Каталог -----------------------------------------------------------------

router.get('/brands', (req, res) => {
  res.json({ data: listBrands.all() });
});

router.get('/models', (req, res) => {
  if (req.query.brandId !== undefined && req.query.brandId !== '') {
    const brandId = toPositiveInt(req.query.brandId);

    if (!brandId) {
      return res.status(400).json({ error: 'Некорректный brandId.' });
    }

    return res.json({ data: listModelsByBrand.all(brandId) });
  }

  return res.json({ data: listAllModels.all() });
});

router.get('/categories', (req, res) => {
  res.json({ data: listCategories.all() });
});

router.get('/items', (req, res) => {
  const brandRaw = req.query.brandId;
  const modelRaw = req.query.modelId;
  const categoryRaw = req.query.categoryId;
  const brandId = toPositiveInt(brandRaw);
  const modelId = toPositiveInt(modelRaw);
  const categoryId = toPositiveInt(categoryRaw);
  const limitRaw = req.query.limit;
  const offsetRaw = req.query.offset;
  const limit = toPositiveInt(limitRaw);
  const offset = toNonNegativeInt(offsetRaw);

  if (brandRaw !== undefined && brandRaw !== '' && !brandId) {
    return res.status(400).json({ error: 'Некорректный brandId.' });
  }
  if (modelRaw !== undefined && modelRaw !== '' && !modelId) {
    return res.status(400).json({ error: 'Некорректный modelId.' });
  }
  if (categoryRaw !== undefined && categoryRaw !== '' && !categoryId) {
    return res.status(400).json({ error: 'Некорректный categoryId.' });
  }
  if (limitRaw !== undefined && limitRaw !== '' && (!limit || limit > 100)) {
    return res.status(400).json({ error: 'limit должен быть от 1 до 100.' });
  }
  if (offsetRaw !== undefined && offsetRaw !== '' && offset === null) {
    return res.status(400).json({ error: 'offset должен быть неотрицательным.' });
  }

  const conditions = [];
  const params = [];

  if (categoryId) {
    conditions.push('i.category_id = ?');
    params.push(categoryId);
  }

  if (modelId) {
    conditions.push(
      'EXISTS (SELECT 1 FROM item_compatibility ic WHERE ic.item_id = i.i_item_ID AND ic.model_id = ?)'
    );
    params.push(modelId);
  } else if (brandId) {
    conditions.push(
      'EXISTS (SELECT 1 FROM item_compatibility ic JOIN car_models m ON m.model_id = ic.model_id ' +
        'WHERE ic.item_id = i.i_item_ID AND m.brand_id = ?)'
    );
    params.push(brandId);
  }

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  if (search) {
    conditions.push('(lower_ru(i.i_name) LIKE ? OR lower_ru(i.i_number) LIKE ?)');
    const searchPattern = `%${search.toLowerCase()}%`;
    params.push(searchPattern, searchPattern);
  }

  const sort = SORTS[req.query.sort] ? req.query.sort : 'name_asc';
  const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  const countSql = `SELECT COUNT(*) AS total FROM items i LEFT JOIN categories c ON c.category_id = i.category_id${where}`;
  const total = db.prepare(countSql).get(...params).total;

  let sql = `${ITEM_SELECT}${where} ORDER BY ${SORTS[sort]}`;
  const queryParams = params.slice();

  if (limit) {
    sql += ' LIMIT ? OFFSET ?';
    queryParams.push(limit, offset === null ? 0 : offset);
  }

  const rows = db.prepare(sql).all(...queryParams);

  const compatibility = db.prepare(`
    SELECT ic.item_id, b.name AS brand_name, m.name AS model_name
    FROM item_compatibility ic
    JOIN car_models m ON m.model_id = ic.model_id
    JOIN car_brands b ON b.brand_id = m.brand_id
    ORDER BY b.name ASC, m.name ASC
  `).all();

  const compatibilityMap = new Map();

  compatibility.forEach((row) => {
    if (!compatibilityMap.has(row.item_id)) {
      compatibilityMap.set(row.item_id, { brands: [], models: [], brandSet: {} });
    }

    const entry = compatibilityMap.get(row.item_id);

    if (!entry.brandSet[row.brand_name]) {
      entry.brandSet[row.brand_name] = true;
      entry.brands.push(row.brand_name);
    }

    entry.models.push(`${row.brand_name} ${row.model_name}`);
  });

  const items = rows.map((row) => {
    const compat = compatibilityMap.get(row.i_item_ID);

    return Object.assign({}, row, {
      compatible_brands: compat ? compat.brands : [],
      compatible_models: compat ? compat.models : []
    });
  });

  return res.json({ data: items, total: total });
});

router.get('/items/:id', (req, res) => {
  const itemId = toPositiveInt(req.params.id);

  if (!itemId) {
    return res.status(400).json({ error: 'Некорректный идентификатор детали.' });
  }

  const item = db.prepare(`
    SELECT i.i_item_ID, i.i_name, i.i_number, i.category_id, c.name AS category_name
    FROM items i
    LEFT JOIN categories c ON c.category_id = i.category_id
    WHERE i.i_item_ID = ?
  `).get(itemId);

  if (!item) {
    return res.status(404).json({ error: 'Деталь не найдена.' });
  }

  const compatibleModels = db.prepare(`
    SELECT m.model_id, m.name, b.name AS brand_name
    FROM item_compatibility ic
    JOIN car_models m ON m.model_id = ic.model_id
    JOIN car_brands b ON b.brand_id = m.brand_id
    WHERE ic.item_id = ?
    ORDER BY b.name ASC, m.name ASC
  `).all(itemId);

  const offers = db.prepare(`
    SELECT
      o.offer_id,
      o.provider_id,
      p.p_name AS provider_name,
      o.price,
      o.quality_grade,
      o.quality_score,
      o.stock,
      o.delivery_days
    FROM part_offers o
    JOIN provider p ON p.p_user_ID = o.provider_id
    WHERE o.item_id = ?
    ORDER BY (o.stock > 0) DESC, o.quality_score DESC, o.price ASC
  `).all(itemId);

  return res.json({
    data: {
      item: item,
      compatible_models: compatibleModels,
      offers: offers
    }
  });
});

// --- Корзина -----------------------------------------------------------------

router.get('/cart', (req, res) => {
  res.json({ data: getCartState(req.user.id) });
});

router.post('/cart', (req, res) => {
  const body = req.body || {};
  const offerId = toPositiveInt(body.offer_id);
  const quantity = body.quantity === undefined ? 1 : toPositiveInt(body.quantity);

  if (!offerId) {
    return res.status(400).json({ error: 'Некорректный offer_id.' });
  }
  if (!quantity || quantity > 999) {
    return res.status(400).json({ error: 'Количество должно быть от 1 до 999.' });
  }
  if (!findOffer.get(offerId)) {
    return res.status(404).json({ error: 'Предложение не найдено.' });
  }

  const existing = findCartRow.get(req.user.id, offerId);

  if (existing) {
    incrementCartRow.run(quantity, existing.cart_item_id);
  } else {
    insertCartRow.run(req.user.id, offerId, quantity);
  }

  return res.json({ data: getCartState(req.user.id) });
});

router.patch('/cart/:cartItemId', (req, res) => {
  const cartItemId = toPositiveInt(req.params.cartItemId);
  const body = req.body || {};
  const quantity = toNonNegativeInt(body.quantity);

  if (!cartItemId) {
    return res.status(400).json({ error: 'Некорректный cartItemId.' });
  }
  if (quantity === null || quantity > 999) {
    return res.status(400).json({ error: 'Количество должно быть от 0 до 999.' });
  }
  if (!findCartRowById.get(cartItemId, req.user.id)) {
    return res.status(404).json({ error: 'Позиция корзины не найдена.' });
  }

  if (quantity === 0) {
    deleteCartRow.run(cartItemId, req.user.id);
  } else {
    updateCartRow.run(quantity, cartItemId, req.user.id);
  }

  return res.json({ data: getCartState(req.user.id) });
});

router.delete('/cart/:cartItemId', (req, res) => {
  const cartItemId = toPositiveInt(req.params.cartItemId);

  if (!cartItemId) {
    return res.status(400).json({ error: 'Некорректный cartItemId.' });
  }

  deleteCartRow.run(cartItemId, req.user.id);
  return res.json({ data: getCartState(req.user.id) });
});

router.delete('/cart', (req, res) => {
  deleteUserCart.run(req.user.id);
  return res.json({ data: getCartState(req.user.id) });
});

// --- Заказы ------------------------------------------------------------------

const createOrderTransaction = db.transaction((userId) => {
  const rows = getCartForOrder.all(userId);

  if (rows.length === 0) {
    const error = new Error('CART_EMPTY');
    error.code = 'CART_EMPTY';
    throw error;
  }

  const total = roundMoney(
    rows.reduce((sum, row) => sum + row.price * row.quantity, 0)
  );
  const orderResult = insertOrder.run(userId, 'pending', total);
  const orderId = orderResult.lastInsertRowid;

  rows.forEach((row) => {
    insertOrderItem.run(orderId, row.offer_id, row.quantity, row.price);
  });

  deleteUserCart.run(userId);
  return orderId;
});

router.post('/orders', (req, res) => {
  let orderId;

  try {
    orderId = createOrderTransaction(req.user.id);
  } catch (error) {
    if (error.code === 'CART_EMPTY') {
      return res.status(400).json({ error: 'Корзина пуста.' });
    }

    throw error;
  }

  return res.status(201).json({ data: getOrderWithItems(orderId, req.user.id) });
});

router.get('/orders', (req, res) => {
  const orders = listOrders.all(req.user.id).map((order) =>
    Object.assign({}, order, { items: listOrderItems.all(order.order_id) })
  );

  return res.json({ data: orders });
});

// --- Совместимые со старым клиентом справочники ------------------------------

router.get('/providers', (req, res) => {
  res.json({ data: listProviders.all() });
});

router.get('/deliveries', (req, res) => {
  res.json({ data: listDeliveries.all() });
});

router.get('/price-history/:itemId', (req, res) => {
  const itemId = toPositiveInt(req.params.itemId);

  if (!itemId) {
    return res.status(400).json({ error: 'Некорректный идентификатор детали.' });
  }

  if (!findItem.get(itemId)) {
    return res.status(404).json({ error: 'Деталь не найдена.' });
  }

  return res.json({ data: listPriceHistory.all(itemId) });
});

module.exports = router;
