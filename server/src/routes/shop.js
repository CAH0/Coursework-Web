'use strict';

const express = require('express');
const { query, execute, withTransaction } = require('../db');
const requireAuth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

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
  name_asc: 'i.i_name COLLATE utf8mb4_unicode_ci ASC',
  price_asc: 'min_price ASC, i.i_name COLLATE utf8mb4_unicode_ci ASC',
  price_desc: 'min_price DESC, i.i_name COLLATE utf8mb4_unicode_ci ASC',
  quality_desc:
    'best_quality_score DESC, min_price ASC, i.i_name COLLATE utf8mb4_unicode_ci ASC'
};

async function getCartState(userId) {
  const rows = await query(
    `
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
  `,
    [userId]
  );

  const items = rows.map((row) => {
    const price = Number(row.price);
    const quantity = Number(row.quantity);

    return {
      cart_item_id: row.cart_item_id,
      offer_id: row.offer_id,
      quantity: quantity,
      item: {
        i_item_ID: row.i_item_ID,
        i_name: row.i_name,
        i_number: row.i_number
      },
      offer: {
        price: price,
        quality_grade: row.quality_grade,
        quality_score: Number(row.quality_score),
        provider_name: row.provider_name
      },
      subtotal: roundMoney(price * quantity)
    };
  });

  const total = roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));

  return { items: items, total: total };
}

async function getOrderWithItems(orderId, userId) {
  const orderRows = await query(
    'SELECT order_id, created_at, status, total_price FROM orders WHERE order_id = ? AND user_id = ? LIMIT 1',
    [orderId, userId]
  );

  if (orderRows.length === 0) {
    return null;
  }

  const itemRows = await query(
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

  return Object.assign({}, orderRows[0], {
    total_price: Number(orderRows[0].total_price),
    items: itemRows.map((row) => ({
      order_item_id: row.order_item_id,
      quantity: Number(row.quantity),
      price_at_order: Number(row.price_at_order),
      i_item_ID: row.i_item_ID,
      i_name: row.i_name,
      i_number: row.i_number,
      provider_name: row.provider_name,
      quality_grade: row.quality_grade
    }))
  });
}

router.use(asyncHandler(requireAuth));

// --- Каталог -----------------------------------------------------------------

router.get(
  '/brands',
  asyncHandler(async (req, res) => {
    const rows = await query('SELECT brand_id, name FROM car_brands ORDER BY name ASC');
    res.json({ data: rows });
  })
);

router.get(
  '/models',
  asyncHandler(async (req, res) => {
    if (req.query.brandId !== undefined && req.query.brandId !== '') {
      const brandId = toPositiveInt(req.query.brandId);

      if (!brandId) {
        return res.status(400).json({ error: 'Некорректный brandId.' });
      }

      const rows = await query(
        'SELECT model_id, brand_id, name, year_from, year_to FROM car_models WHERE brand_id = ? ORDER BY name ASC',
        [brandId]
      );

      return res.json({ data: rows });
    }

    const rows = await query(
      'SELECT model_id, brand_id, name, year_from, year_to FROM car_models ORDER BY name ASC'
    );

    return res.json({ data: rows });
  })
);

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const rows = await query('SELECT category_id, name FROM categories ORDER BY name ASC');
    res.json({ data: rows });
  })
);

router.get(
  '/items',
  asyncHandler(async (req, res) => {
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
      conditions.push('(i.i_name LIKE ? OR i.i_number LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const sort = SORTS[req.query.sort] ? req.query.sort : 'name_asc';
    const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM items i LEFT JOIN categories c ON c.category_id = i.category_id${where}`,
      params
    );
    const total = Number(countRows[0].total);

    let sql = `${ITEM_SELECT}${where} ORDER BY ${SORTS[sort]}`;

    if (limit) {
      sql += ` LIMIT ${limit} OFFSET ${offset === null ? 0 : offset}`;
    }

    const rows = await query(sql, params);
    const compatibilityRows = await query(`
      SELECT ic.item_id, b.name AS brand_name, m.name AS model_name
      FROM item_compatibility ic
      JOIN car_models m ON m.model_id = ic.model_id
      JOIN car_brands b ON b.brand_id = m.brand_id
      ORDER BY b.name ASC, m.name ASC
    `);

    const compatibilityMap = new Map();

    compatibilityRows.forEach((row) => {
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

      return {
        i_item_ID: row.i_item_ID,
        i_name: row.i_name,
        i_number: row.i_number,
        category_id: row.category_id === null ? null : Number(row.category_id),
        category_name: row.category_name,
        min_price: row.min_price === null ? null : Number(row.min_price),
        max_price: row.max_price === null ? null : Number(row.max_price),
        best_quality_score:
          row.best_quality_score === null ? null : Number(row.best_quality_score),
        best_quality_grade: row.best_quality_grade,
        offers_count: Number(row.offers_count),
        total_stock: Number(row.total_stock),
        compatible_brands: compat ? compat.brands : [],
        compatible_models: compat ? compat.models : []
      };
    });

    return res.json({ data: items, total: total });
  })
);

router.get(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const itemId = toPositiveInt(req.params.id);

    if (!itemId) {
      return res.status(400).json({ error: 'Некорректный идентификатор детали.' });
    }

    const itemRows = await query(
      `
      SELECT i.i_item_ID, i.i_name, i.i_number, i.category_id, c.name AS category_name
      FROM items i
      LEFT JOIN categories c ON c.category_id = i.category_id
      WHERE i.i_item_ID = ?
      LIMIT 1
    `,
      [itemId]
    );

    if (itemRows.length === 0) {
      return res.status(404).json({ error: 'Деталь не найдена.' });
    }

    const item = Object.assign({}, itemRows[0], {
      category_id:
        itemRows[0].category_id === null ? null : Number(itemRows[0].category_id)
    });

    const compatibleModels = await query(
      `
      SELECT m.model_id, m.name, b.name AS brand_name
      FROM item_compatibility ic
      JOIN car_models m ON m.model_id = ic.model_id
      JOIN car_brands b ON b.brand_id = m.brand_id
      WHERE ic.item_id = ?
      ORDER BY b.name ASC, m.name ASC
    `,
      [itemId]
    );

    const offerRows = await query(
      `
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
    `,
      [itemId]
    );

    const offers = offerRows.map((row) => ({
      offer_id: row.offer_id,
      provider_id: row.provider_id,
      provider_name: row.provider_name,
      price: Number(row.price),
      quality_grade: row.quality_grade,
      quality_score: Number(row.quality_score),
      stock: Number(row.stock),
      delivery_days: Number(row.delivery_days)
    }));

    return res.json({
      data: {
        item: item,
        compatible_models: compatibleModels,
        offers: offers
      }
    });
  })
);

// --- Корзина -----------------------------------------------------------------

router.get(
  '/cart',
  asyncHandler(async (req, res) => {
    res.json({ data: await getCartState(req.user.id) });
  })
);

router.post(
  '/cart',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const offerId = toPositiveInt(body.offer_id);
    const quantity = body.quantity === undefined ? 1 : toPositiveInt(body.quantity);

    if (!offerId) {
      return res.status(400).json({ error: 'Некорректный offer_id.' });
    }
    if (!quantity || quantity > 999) {
      return res.status(400).json({ error: 'Количество должно быть от 1 до 999.' });
    }

    const offerRows = await query('SELECT offer_id FROM part_offers WHERE offer_id = ? LIMIT 1', [
      offerId
    ]);

    if (offerRows.length === 0) {
      return res.status(404).json({ error: 'Предложение не найдено.' });
    }

    const existingRows = await query(
      'SELECT cart_item_id FROM cart_items WHERE user_id = ? AND offer_id = ? LIMIT 1',
      [req.user.id, offerId]
    );

    if (existingRows.length > 0) {
      await execute(
        'UPDATE cart_items SET quantity = quantity + ? WHERE cart_item_id = ?',
        [quantity, existingRows[0].cart_item_id]
      );
    } else {
      await execute(
        'INSERT INTO cart_items (user_id, offer_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, offerId, quantity]
      );
    }

    return res.json({ data: await getCartState(req.user.id) });
  })
);

router.patch(
  '/cart/:cartItemId',
  asyncHandler(async (req, res) => {
    const cartItemId = toPositiveInt(req.params.cartItemId);
    const body = req.body || {};
    const quantity = toNonNegativeInt(body.quantity);

    if (!cartItemId) {
      return res.status(400).json({ error: 'Некорректный cartItemId.' });
    }
    if (quantity === null || quantity > 999) {
      return res.status(400).json({ error: 'Количество должно быть от 0 до 999.' });
    }

    const existingRows = await query(
      'SELECT cart_item_id FROM cart_items WHERE cart_item_id = ? AND user_id = ? LIMIT 1',
      [cartItemId, req.user.id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Позиция корзины не найдена.' });
    }

    if (quantity === 0) {
      await execute('DELETE FROM cart_items WHERE cart_item_id = ? AND user_id = ?', [
        cartItemId,
        req.user.id
      ]);
    } else {
      await execute(
        'UPDATE cart_items SET quantity = ? WHERE cart_item_id = ? AND user_id = ?',
        [quantity, cartItemId, req.user.id]
      );
    }

    return res.json({ data: await getCartState(req.user.id) });
  })
);

router.delete(
  '/cart/:cartItemId',
  asyncHandler(async (req, res) => {
    const cartItemId = toPositiveInt(req.params.cartItemId);

    if (!cartItemId) {
      return res.status(400).json({ error: 'Некорректный cartItemId.' });
    }

    await execute('DELETE FROM cart_items WHERE cart_item_id = ? AND user_id = ?', [
      cartItemId,
      req.user.id
    ]);

    return res.json({ data: await getCartState(req.user.id) });
  })
);

router.delete(
  '/cart',
  asyncHandler(async (req, res) => {
    await execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    return res.json({ data: await getCartState(req.user.id) });
  })
);

// --- Заказы ------------------------------------------------------------------

router.post(
  '/orders',
  asyncHandler(async (req, res) => {
    let orderId;

    try {
      orderId = await withTransaction(async (connection) => {
        const [cartRows] = await connection.query(
          `
          SELECT ci.offer_id, ci.quantity, o.price
          FROM cart_items ci
          JOIN part_offers o ON o.offer_id = ci.offer_id
          WHERE ci.user_id = ?
        `,
          [req.user.id]
        );

        if (cartRows.length === 0) {
          const error = new Error('CART_EMPTY');
          error.code = 'CART_EMPTY';
          throw error;
        }

        const total = roundMoney(
          cartRows.reduce(
            (sum, row) => sum + Number(row.price) * Number(row.quantity),
            0
          )
        );
        const [orderResult] = await connection.execute(
          'INSERT INTO orders (user_id, status, total_price) VALUES (?, ?, ?)',
          [req.user.id, 'pending', total]
        );
        const createdOrderId = orderResult.insertId;

        for (const row of cartRows) {
          await connection.execute(
            'INSERT INTO order_items (order_id, offer_id, quantity, price_at_order) VALUES (?, ?, ?, ?)',
            [createdOrderId, row.offer_id, row.quantity, row.price]
          );
        }

        await connection.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
        return createdOrderId;
      });
    } catch (error) {
      if (error.code === 'CART_EMPTY') {
        return res.status(400).json({ error: 'Корзина пуста.' });
      }

      throw error;
    }

    return res.status(201).json({
      data: await getOrderWithItems(orderId, req.user.id)
    });
  })
);

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const orders = await query(
      'SELECT order_id, created_at, status, total_price FROM orders WHERE user_id = ? ORDER BY order_id DESC',
      [req.user.id]
    );
    const data = [];

    for (const order of orders) {
      const itemRows = await query(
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
        [order.order_id]
      );

      data.push(
        Object.assign({}, order, {
          total_price: Number(order.total_price),
          items: itemRows.map((row) => ({
            order_item_id: row.order_item_id,
            quantity: Number(row.quantity),
            price_at_order: Number(row.price_at_order),
            i_item_ID: row.i_item_ID,
            i_name: row.i_name,
            i_number: row.i_number,
            provider_name: row.provider_name,
            quality_grade: row.quality_grade
          }))
        })
      );
    }

    return res.json({ data: data });
  })
);

// --- Справочники -------------------------------------------------------------

router.get(
  '/providers',
  asyncHandler(async (req, res) => {
    const rows = await query(
      'SELECT p_user_ID, p_name, p_address, p_phone FROM provider ORDER BY p_name ASC'
    );
    res.json({ data: rows });
  })
);

router.get(
  '/deliveries',
  asyncHandler(async (req, res) => {
    const rows = await query(`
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

    res.json({
      data: rows.map((row) => Object.assign({}, row, { d_price: Number(row.d_price) }))
    });
  })
);

router.get(
  '/price-history/:itemId',
  asyncHandler(async (req, res) => {
    const itemId = toPositiveInt(req.params.itemId);

    if (!itemId) {
      return res.status(400).json({ error: 'Некорректный идентификатор детали.' });
    }

    const itemRows = await query('SELECT i_item_ID FROM items WHERE i_item_ID = ? LIMIT 1', [
      itemId
    ]);

    if (itemRows.length === 0) {
      return res.status(404).json({ error: 'Деталь не найдена.' });
    }

    const rows = await query(
      'SELECT ph_record, ph_item_ID, ph_date, ph_old_price, ph_new_price FROM price_history WHERE ph_item_ID = ? ORDER BY ph_date DESC, ph_record DESC',
      [itemId]
    );

    return res.json({
      data: rows.map((row) =>
        Object.assign({}, row, {
          ph_old_price: Number(row.ph_old_price),
          ph_new_price: Number(row.ph_new_price)
        })
      )
    });
  })
);

module.exports = router;
