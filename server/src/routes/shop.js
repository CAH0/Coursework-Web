'use strict';

const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/auth');

const router = express.Router();

const listItems = db.prepare(`
  SELECT
    i.i_item_ID,
    i.i_name,
    i.i_number,
    (SELECT d.d_price
       FROM deliveries d
      WHERE d.d_item_ID = i.i_item_ID
      ORDER BY d.d_date DESC, d.d_delivery_ID DESC
      LIMIT 1) AS current_price,
    (SELECT COALESCE(SUM(d.d_quantity), 0)
       FROM deliveries d
      WHERE d.d_item_ID = i.i_item_ID) AS total_supplied
  FROM items i
  ORDER BY i.i_name ASC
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

router.use(requireAuth);

router.get('/items', (req, res) => {
  res.json({ items: listItems.all() });
});

router.get('/providers', (req, res) => {
  res.json({ providers: listProviders.all() });
});

router.get('/deliveries', (req, res) => {
  res.json({ deliveries: listDeliveries.all() });
});

router.get('/price-history/:itemId', (req, res) => {
  const itemId = Number(req.params.itemId);

  if (!Number.isInteger(itemId) || itemId <= 0) {
    return res.status(400).json({ message: 'Некорректный идентификатор детали.' });
  }

  if (!findItem.get(itemId)) {
    return res.status(404).json({ message: 'Деталь не найдена.' });
  }

  res.json({ history: listPriceHistory.all(itemId) });
});

module.exports = router;
