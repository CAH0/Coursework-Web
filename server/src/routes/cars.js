'use strict';

const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/auth');

const router = express.Router();

const listAllCars = db.prepare(`
  SELECT cars.id, cars.brand, cars.model, cars.year, cars.owner_id,
         cars.created_at, users.username AS owner_username
  FROM cars
  JOIN users ON users.id = cars.owner_id
  ORDER BY cars.created_at DESC, cars.id DESC
`);

const listOwnCars = db.prepare(`
  SELECT cars.id, cars.brand, cars.model, cars.year, cars.owner_id,
         cars.created_at, users.username AS owner_username
  FROM cars
  JOIN users ON users.id = cars.owner_id
  WHERE cars.owner_id = ?
  ORDER BY cars.created_at DESC, cars.id DESC
`);

const insertCar = db.prepare(`
  INSERT INTO cars (brand, model, year, owner_id)
  VALUES (?, ?, ?, ?)
`);

const findCarById = db.prepare(`
  SELECT cars.id, cars.brand, cars.model, cars.year, cars.owner_id,
         cars.created_at, users.username AS owner_username
  FROM cars
  JOIN users ON users.id = cars.owner_id
  WHERE cars.id = ?
`);

router.use(requireAuth);

router.get('/', (req, res) => {
  const cars =
    req.user.role === 'admin' ? listAllCars.all() : listOwnCars.all(req.user.id);

  return res.json({ cars });
});

// Временный контракт первой итерации. После утверждения схемы
// валидация и список полей будут вынесены в отдельный модуль.
router.post('/', (req, res) => {
  const body = req.body || {};
  const errors = {};

  const brand = typeof body.brand === 'string' ? body.brand.trim() : '';
  const model = typeof body.model === 'string' ? body.model.trim() : '';
  const year = body.year === undefined || body.year === null || body.year === ''
    ? null
    : Number(body.year);

  if (!brand) {
    errors.brand = 'Укажите марку.';
  } else if (brand.length > 80) {
    errors.brand = 'Марка не должна быть длиннее 80 символов.';
  }

  if (!model) {
    errors.model = 'Укажите модель.';
  } else if (model.length > 80) {
    errors.model = 'Модель не должна быть длиннее 80 символов.';
  }

  if (year !== null) {
    const currentYear = new Date().getFullYear();

    if (!Number.isInteger(year) || year < 1886 || year > currentYear + 1) {
      errors.year = `Укажите год от 1886 до ${currentYear + 1}.`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      message: 'Проверьте данные автомобиля.',
      errors
    });
  }

  const result = insertCar.run(brand, model, year, req.user.id);
  const car = findCarById.get(result.lastInsertRowid);

  return res.status(201).json({ car });
});

module.exports = router;
