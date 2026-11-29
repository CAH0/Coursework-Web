'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');

const findUserById = db.prepare(
  'SELECT id, email, username, role, created_at FROM users WHERE id = ?'
);

function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || '';
  const parts = authorization.split(' ');

  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return res.status(401).json({
      message: 'Требуется авторизация. Войдите в аккаунт.',
      code: 'AUTH_REQUIRED'
    });
  }

  try {
    const payload = jwt.verify(parts[1], config.jwtSecret, {
      issuer: config.jwtIssuer
    });
    const userId = Number(payload.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({
        message: 'Сессия недействительна. Войдите снова.',
        code: 'INVALID_TOKEN'
      });
    }

    const user = findUserById.get(userId);

    if (!user) {
      return res.status(401).json({
        message: 'Пользователь не найден. Войдите снова.',
        code: 'USER_NOT_FOUND'
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';

    return res.status(401).json({
      message: expired
        ? 'Сессия истекла. Войдите снова.'
        : 'Сессия недействительна. Войдите снова.',
      code: expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
    });
  }
}

module.exports = requireAuth;
