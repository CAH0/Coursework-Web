'use strict';

module.exports = function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Доступ запрещён. Требуется роль администратора.'
    });
  }

  return next();
};
