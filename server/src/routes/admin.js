'use strict';

const express = require('express');
const { query, execute, withTransaction } = require('../db');
const requireAuth = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

const QUALITY_SCORES = {
  OEM: 5,
  Original: 4,
  Premium: 3,
  Analog: 2,
  Economy: 1
};

const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'completed', 'cancelled'];

function toPositiveInt(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function toNonNegativeInt(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : null;
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function sendRouteError(res, error) {
  if (error && error.status) {
    return res.status(error.status).json({ error: error.message });
  }

  throw error;
}

function normalizeUser(row) {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    role: row.role,
    created_at: row.created_at,
    orders_count: Number(row.orders_count || 0),
    total_spent: Number(row.total_spent || 0)
  };
}

function normalizeItem(row) {
  return {
    i_item_ID: row.i_item_ID,
    i_name: row.i_name,
    i_number: row.i_number,
    category_id: row.category_id === null ? null : Number(row.category_id),
    category_name: row.category_name,
    offers_count: Number(row.offers_count || 0),
    total_stock: Number(row.total_stock || 0),
    min_price: row.min_price === null || row.min_price === undefined ? null : Number(row.min_price),
    max_price: row.max_price === null || row.max_price === undefined ? null : Number(row.max_price)
  };
}

function normalizeOffer(row) {
  return {
    offer_id: row.offer_id,
    item_id: row.item_id,
    provider_id: row.provider_id,
    item_name: row.item_name,
    item_number: row.item_number,
    provider_name: row.provider_name,
    price: Number(row.price),
    quality_grade: row.quality_grade,
    quality_score: Number(row.quality_score),
    stock: Number(row.stock),
    delivery_days: Number(row.delivery_days)
  };
}

const ADMIN_ITEM_SELECT = `
  SELECT
    i.i_item_ID,
    i.i_name,
    i.i_number,
    i.category_id,
    c.name AS category_name,
    (SELECT COUNT(*) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS offers_count,
    (SELECT COALESCE(SUM(stock), 0) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS total_stock,
    (SELECT MIN(price) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS min_price,
    (SELECT MAX(price) FROM part_offers o WHERE o.item_id = i.i_item_ID) AS max_price
  FROM items i
  LEFT JOIN categories c ON c.category_id = i.category_id
`;

const OFFER_SELECT = `
  SELECT
    o.offer_id,
    o.item_id,
    o.provider_id,
    i.i_name AS item_name,
    i.i_number AS item_number,
    p.p_name AS provider_name,
    o.price,
    o.quality_grade,
    o.quality_score,
    o.stock,
    o.delivery_days
  FROM part_offers o
  JOIN items i ON i.i_item_ID = o.item_id
  JOIN provider p ON p.p_user_ID = o.provider_id
`;

async function getAdminItem(itemId) {
  const rows = await query(
    `${ADMIN_ITEM_SELECT} WHERE i.i_item_ID = ? LIMIT 1`,
    [itemId]
  );

  return rows.length > 0 ? normalizeItem(rows[0]) : null;
}

async function getAdminOffer(offerId) {
  const rows = await query(`${OFFER_SELECT} WHERE o.offer_id = ? LIMIT 1`, [offerId]);
  return rows.length > 0 ? normalizeOffer(rows[0]) : null;
}

async function getOrderItems(orderId) {
  const rows = await query(
    `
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
  `,
    [orderId]
  );

  return rows.map((row) => ({
    order_item_id: row.order_item_id,
    quantity: Number(row.quantity),
    price_at_order: Number(row.price_at_order),
    i_item_ID: row.i_item_ID,
    i_name: row.i_name,
    i_number: row.i_number,
    provider_name: row.provider_name,
    quality_grade: row.quality_grade
  }));
}

async function getAdminOrder(orderId) {
  const rows = await query(
    `
    SELECT o.order_id, o.created_at, o.status, o.total_price, u.username, u.email
    FROM orders o
    JOIN users u ON u.id = o.user_id
    WHERE o.order_id = ?
    LIMIT 1
  `,
    [orderId]
  );

  if (rows.length === 0) {
    return null;
  }

  const order = rows[0];

  return Object.assign({}, order, {
    total_price: Number(order.total_price),
    items: await getOrderItems(order.order_id)
  });
}

function validateItemPayload(body) {
  const errors = {};
  const name = typeof body.i_name === 'string' ? body.i_name.trim() : '';
  const number = typeof body.i_number === 'string' ? body.i_number.trim() : '';
  const categoryId = toPositiveInt(body.category_id);

  if (!name) {
    errors.i_name = 'Введите название детали.';
  } else if (name.length > 255) {
    errors.i_name = 'Название не должно быть длиннее 255 символов.';
  }

  if (!number) {
    errors.i_number = 'Введите артикул.';
  } else if (number.length > 100) {
    errors.i_number = 'Артикул не должен быть длиннее 100 символов.';
  }

  if (!categoryId) {
    errors.category_id = 'Выберите категорию.';
  }

  return { errors, name, number, categoryId };
}

function validateOfferPayload(body) {
  const errors = {};
  const price = Number(body.price);
  const stock = toNonNegativeInt(body.stock);
  const deliveryDays = toPositiveInt(body.delivery_days);
  const grade = typeof body.quality_grade === 'string' ? body.quality_grade : '';

  if (!Number.isFinite(price) || price <= 0 || price > 99999999.99) {
    errors.price = 'Цена должна быть положительным числом.';
  }
  if (stock === null || stock > 1000000) {
    errors.stock = 'Наличие должно быть целым числом от 0.';
  }
  if (!deliveryDays || deliveryDays > 365) {
    errors.delivery_days = 'Срок поставки — целое число от 1 до 365 дней.';
  }
  if (!Object.prototype.hasOwnProperty.call(QUALITY_SCORES, grade)) {
    errors.quality_grade = 'Некорректная градация качества.';
  }

  return {
    errors,
    values: {
      price: Math.round(price * 100) / 100,
      stock: stock,
      delivery_days: deliveryDays,
      quality_grade: grade,
      quality_score: QUALITY_SCORES[grade]
    }
  };
}

router.use(asyncHandler(requireAuth));
router.use(requireAdmin);

// --- Сводка ----------------------------------------------------------------

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const rows = await query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users_count,
        (SELECT COUNT(*) FROM items) AS items_count,
        (SELECT COUNT(*) FROM part_offers) AS offers_count,
        (SELECT COUNT(*) FROM orders) AS orders_count,
        (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders,
        (SELECT COALESCE(SUM(total_price), 0) FROM orders WHERE status <> 'cancelled') AS revenue,
        (SELECT COUNT(*) FROM items i
          WHERE NOT EXISTS (
            SELECT 1 FROM part_offers o WHERE o.item_id = i.i_item_ID AND o.stock > 0
          )) AS out_of_stock_items
    `);
    const row = rows[0];

    res.json({
      data: {
        users: Number(row.users_count),
        items: Number(row.items_count),
        offers: Number(row.offers_count),
        orders: Number(row.orders_count),
        pendingOrders: Number(row.pending_orders),
        revenue: Number(row.revenue),
        outOfStockItems: Number(row.out_of_stock_items)
      }
    });
  })
);

// --- Пользователи ------------------------------------------------------------

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const params = [];
    let where = '';

    if (search) {
      where = 'WHERE u.username LIKE ? OR u.email LIKE ?';
      params.push(`%${search}%`, `%${search}%`);
    }

    const rows = await query(
      `
      SELECT
        u.id,
        u.email,
        u.username,
        u.role,
        u.created_at,
        (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders_count,
        (SELECT COALESCE(SUM(o.total_price), 0) FROM orders o
          WHERE o.user_id = u.id AND o.status <> 'cancelled') AS total_spent
      FROM users u
      ${where}
      ORDER BY u.id ASC
    `,
      params
    );

    res.json({ data: rows.map(normalizeUser) });
  })
);

router.patch(
  '/users/:id/role',
  asyncHandler(async (req, res) => {
    const userId = toPositiveInt(req.params.id);
    const role = typeof req.body.role === 'string' ? req.body.role : '';

    if (!userId) {
      return res.status(400).json({ error: 'Некорректный идентификатор пользователя.' });
    }
    if (role !== 'user' && role !== 'admin') {
      return res.status(400).json({ error: 'Роль должна быть user или admin.' });
    }

    try {
      const updated = await withTransaction(async (connection) => {
        const [targets] = await connection.query(
          'SELECT id, email, username, role, created_at FROM users WHERE id = ? FOR UPDATE',
          [userId]
        );

        if (targets.length === 0) {
          throw httpError(404, 'Пользователь не найден.');
        }

        const target = targets[0];

        if (target.id === req.user.id && role !== 'admin') {
          throw httpError(400, 'Нельзя снять роль администратора с самого себя.');
        }

        if (target.role === 'admin' && role !== 'admin') {
          const [admins] = await connection.query(
            "SELECT id FROM users WHERE role = 'admin' FOR UPDATE"
          );

          if (admins.length <= 1) {
            throw httpError(400, 'Нельзя снять роль с последнего администратора.');
          }
        }

        await connection.execute('UPDATE users SET role = ? WHERE id = ?', [role, userId]);

        return Object.assign({}, target, { role: role });
      });

      return res.json({ data: normalizeUser(updated) });
    } catch (error) {
      return sendRouteError(res, error);
    }
  })
);

// --- Заказы ------------------------------------------------------------------

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const orders = await query(`
      SELECT o.order_id, o.created_at, o.status, o.total_price, u.username, u.email
      FROM orders o
      JOIN users u ON u.id = o.user_id
      ORDER BY o.order_id DESC
    `);

    const data = [];

    for (const order of orders) {
      data.push(
        Object.assign({}, order, {
          total_price: Number(order.total_price),
          items: await getOrderItems(order.order_id)
        })
      );
    }

    res.json({ data: data });
  })
);

router.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const orderId = toPositiveInt(req.params.id);
    const status = typeof req.body.status === 'string' ? req.body.status : '';

    if (!orderId) {
      return res.status(400).json({ error: 'Некорректный номер заказа.' });
    }
    if (ORDER_STATUSES.indexOf(status) === -1) {
      return res.status(400).json({ error: 'Некорректный статус заказа.' });
    }

    const rows = await query('SELECT order_id FROM orders WHERE order_id = ? LIMIT 1', [orderId]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Заказ не найден.' });
    }

    await execute('UPDATE orders SET status = ? WHERE order_id = ?', [status, orderId]);
    const order = await getAdminOrder(orderId);

    return res.json({ data: order });
  })
);

// --- Детали ------------------------------------------------------------------

router.get(
  '/items',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const params = [];
    let where = '';

    if (search) {
      where = 'WHERE i.i_name LIKE ? OR i.i_number LIKE ?';
      params.push(`%${search}%`, `%${search}%`);
    }

    const rows = await query(
      `${ADMIN_ITEM_SELECT}${where} ORDER BY i.i_item_ID DESC`,
      params
    );

    res.json({ data: rows.map(normalizeItem) });
  })
);

router.post(
  '/items',
  asyncHandler(async (req, res) => {
    const { errors, name, number, categoryId } = validateItemPayload(req.body || {});

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        error: 'Проверьте данные детали.',
        errors: errors
      });
    }

    const categoryRows = await query(
      'SELECT category_id FROM categories WHERE category_id = ? LIMIT 1',
      [categoryId]
    );

    if (categoryRows.length === 0) {
      return res.status(400).json({ error: 'Выбранная категория не найдена.' });
    }

    try {
      const result = await execute(
        'INSERT INTO items (i_name, i_number, category_id) VALUES (?, ?, ?)',
        [name, number, categoryId]
      );
      return res.status(201).json({ data: await getAdminItem(result.insertId) });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY' || error.errno === 1062) {
        return res.status(409).json({ error: 'Деталь с таким артикулом уже существует.' });
      }
      throw error;
    }
  })
);

router.patch(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const itemId = toPositiveInt(req.params.id);

    if (!itemId) {
      return res.status(400).json({ error: 'Некорректный идентификатор детали.' });
    }

    const { errors, name, number, categoryId } = validateItemPayload(req.body || {});

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        error: 'Проверьте данные детали.',
        errors: errors
      });
    }

    const itemRows = await query(
      'SELECT i_item_ID FROM items WHERE i_item_ID = ? LIMIT 1',
      [itemId]
    );

    if (itemRows.length === 0) {
      return res.status(404).json({ error: 'Деталь не найдена.' });
    }

    const categoryRows = await query(
      'SELECT category_id FROM categories WHERE category_id = ? LIMIT 1',
      [categoryId]
    );

    if (categoryRows.length === 0) {
      return res.status(400).json({ error: 'Выбранная категория не найдена.' });
    }

    try {
      await execute(
        'UPDATE items SET i_name = ?, i_number = ?, category_id = ? WHERE i_item_ID = ?',
        [name, number, categoryId, itemId]
      );
      return res.json({ data: await getAdminItem(itemId) });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY' || error.errno === 1062) {
        return res.status(409).json({ error: 'Деталь с таким артикулом уже существует.' });
      }
      throw error;
    }
  })
);

router.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const itemId = toPositiveInt(req.params.id);

    if (!itemId) {
      return res.status(400).json({ error: 'Некорректный идентификатор детали.' });
    }

    const itemRows = await query(
      'SELECT i_item_ID FROM items WHERE i_item_ID = ? LIMIT 1',
      [itemId]
    );

    if (itemRows.length === 0) {
      return res.status(404).json({ error: 'Деталь не найдена.' });
    }

    try {
      await execute('DELETE FROM items WHERE i_item_ID = ?', [itemId]);
      return res.json({ data: { i_item_ID: itemId } });
    } catch (error) {
      if (
        String(error.code || '').indexOf('ER_ROW_IS_REFERENCED') === 0 ||
        error.errno === 1451
      ) {
        return res.status(409).json({
          error: 'Нельзя удалить деталь: её предложения используются в заказах.'
        });
      }
      throw error;
    }
  })
);

// --- Предложения поставщиков -------------------------------------------------

router.get(
  '/offers',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const limitRaw = req.query.limit;
    const limit = toPositiveInt(limitRaw);
    const safeLimit = limit ? Math.min(limit, 500) : 100;
    const params = [];
    let where = '';

    if (search) {
      where =
        'WHERE i.i_name LIKE ? OR i.i_number LIKE ? OR p.p_name LIKE ? OR o.quality_grade LIKE ?';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const countRows = await query(
      `
      SELECT COUNT(*) AS total
      FROM part_offers o
      JOIN items i ON i.i_item_ID = o.item_id
      JOIN provider p ON p.p_user_ID = o.provider_id
      ${where}
    `,
      params
    );

    const rows = await query(
      `${OFFER_SELECT}${where} ORDER BY o.offer_id DESC LIMIT ${safeLimit}`,
      params
    );

    res.json({ data: rows.map(normalizeOffer), total: Number(countRows[0].total) });
  })
);

router.post(
  '/offers',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const itemId = toPositiveInt(body.item_id);
    const providerId = toPositiveInt(body.provider_id);
    const { errors, values } = validateOfferPayload(body);

    if (!itemId) {
      errors.item_id = 'Выберите деталь.';
    }
    if (!providerId) {
      errors.provider_id = 'Выберите поставщика.';
    }
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: 'Проверьте данные предложения.', errors: errors });
    }

    const itemRows = await query('SELECT i_item_ID FROM items WHERE i_item_ID = ? LIMIT 1', [
      itemId
    ]);
    const providerRows = await query(
      'SELECT p_user_ID FROM provider WHERE p_user_ID = ? LIMIT 1',
      [providerId]
    );

    if (itemRows.length === 0) {
      return res.status(400).json({ error: 'Выбранная деталь не найдена.' });
    }
    if (providerRows.length === 0) {
      return res.status(400).json({ error: 'Выбранный поставщик не найден.' });
    }

    const result = await execute(
      `INSERT INTO part_offers
        (item_id, provider_id, price, quality_grade, quality_score, stock, delivery_days)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        itemId,
        providerId,
        values.price,
        values.quality_grade,
        values.quality_score,
        values.stock,
        values.delivery_days
      ]
    );

    return res.status(201).json({ data: await getAdminOffer(result.insertId) });
  })
);

router.patch(
  '/offers/:id',
  asyncHandler(async (req, res) => {
    const offerId = toPositiveInt(req.params.id);

    if (!offerId) {
      return res.status(400).json({ error: 'Некорректный идентификатор предложения.' });
    }

    const { errors, values } = validateOfferPayload(req.body || {});

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: 'Проверьте данные предложения.', errors: errors });
    }

    const offerRows = await query(
      'SELECT offer_id FROM part_offers WHERE offer_id = ? LIMIT 1',
      [offerId]
    );

    if (offerRows.length === 0) {
      return res.status(404).json({ error: 'Предложение не найдено.' });
    }

    await execute(
      `UPDATE part_offers
       SET price = ?, quality_grade = ?, quality_score = ?, stock = ?, delivery_days = ?
       WHERE offer_id = ?`,
      [
        values.price,
        values.quality_grade,
        values.quality_score,
        values.stock,
        values.delivery_days,
        offerId
      ]
    );

    return res.json({ data: await getAdminOffer(offerId) });
  })
);

router.delete(
  '/offers/:id',
  asyncHandler(async (req, res) => {
    const offerId = toPositiveInt(req.params.id);

    if (!offerId) {
      return res.status(400).json({ error: 'Некорректный идентификатор предложения.' });
    }

    const offerRows = await query(
      'SELECT offer_id FROM part_offers WHERE offer_id = ? LIMIT 1',
      [offerId]
    );

    if (offerRows.length === 0) {
      return res.status(404).json({ error: 'Предложение не найдено.' });
    }

    try {
      await execute('DELETE FROM part_offers WHERE offer_id = ?', [offerId]);
      return res.json({ data: { offer_id: offerId } });
    } catch (error) {
      if (
        String(error.code || '').indexOf('ER_ROW_IS_REFERENCED') === 0 ||
        error.errno === 1451
      ) {
        return res.status(409).json({
          error: 'Нельзя удалить предложение: оно используется в заказах.'
        });
      }
      throw error;
    }
  })
);

module.exports = router;
