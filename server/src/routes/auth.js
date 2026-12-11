'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const config = require('../config');
const { query, execute } = require('../db');
const requireAuth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_PATTERN = /^[A-Za-zА-Яа-яЁё0-9_.-]{3,24}$/;
const BCRYPT_MAX_BYTES = 72;

function normalizeEmail(value) {
  return String(value).trim().toLowerCase();
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    created_at: user.created_at
  };
}

function createToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.role
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
      issuer: config.jwtIssuer
    }
  );
}

function authPayload(user) {
  return {
    token: createToken(user),
    user: publicUser(user)
  };
}

function validateRegistration(body) {
  const errors = {};
  const email = normalizeEmail(body.email || '');
  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  if (!email) {
    errors.email = 'Введите email.';
  } else if (!EMAIL_PATTERN.test(email) || email.length > 191) {
    errors.email = 'Введите корректный email.';
  }

  if (!username) {
    errors.username = 'Введите имя пользователя.';
  } else if (!USERNAME_PATTERN.test(username)) {
    errors.username =
      'От 3 до 24 символов: буквы, цифры, точка, дефис или подчёркивание.';
  }

  if (!password) {
    errors.password = 'Введите пароль.';
  } else if (password.length < 8) {
    errors.password = 'Пароль должен содержать минимум 8 символов.';
  } else if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    errors.password = 'Пароль слишком длинный. Используйте не более 72 байт.';
  }

  return { errors, email, username, password };
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { errors, email, username, password } = validateRegistration(req.body || {});

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        message: 'Проверьте заполнение полей.',
        errors
      });
    }

    const emailRows = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);

    if (emailRows.length > 0) {
      return res.status(409).json({
        message: 'Пользователь с таким email уже зарегистрирован.',
        errors: { email: 'Этот email уже занят.' }
      });
    }

    const usernameRows = await query('SELECT id FROM users WHERE username = ? LIMIT 1', [
      username
    ]);

    if (usernameRows.length > 0) {
      return res.status(409).json({
        message: 'Это имя пользователя уже занято.',
        errors: { username: 'Выберите другое имя.' }
      });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    let result;

    try {
      result = await execute(
        'INSERT INTO users (email, username, password_hash, role) VALUES (?, ?, ?, ?)',
        [email, username, passwordHash, 'user']
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY' || error.errno === 1062) {
        return res.status(409).json({
          message: 'Email или имя пользователя уже заняты.'
        });
      }

      throw error;
    }

    const userRows = await query(
      'SELECT id, email, username, role, created_at FROM users WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json(authPayload(userRows[0]));
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const email = normalizeEmail(body.email || '');
    const password = String(body.password || '');
    const errors = {};

    if (!email) {
      errors.email = 'Введите email.';
    }

    if (!password) {
      errors.password = 'Введите пароль.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        message: 'Заполните email и пароль.',
        errors
      });
    }

    const userRows = await query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    const user = userRows[0];

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({
        message: 'Неверный email или пароль.'
      });
    }

    return res.json(authPayload(user));
  })
);

router.get('/me', asyncHandler(requireAuth), (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
