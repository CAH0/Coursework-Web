'use strict';

const express = require('express');
const cors = require('cors');

const config = require('./config');
const { initDb, closePool } = require('./db');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const shopRoutes = require('./routes/shop');

const app = express();

app.disable('x-powered-by');
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.clientOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('CORS: источник не разрешён.'));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'autopassport-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/shop', shopRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Маршрут API не найден.' });
});

app.use((error, req, res, next) => {
  const status = error.status || 500;

  if (status >= 500) {
    console.error(error);
  }

  if (res.headersSent) {
    return next(error);
  }

  return res.status(status).json({
    message:
      status === 400
        ? 'Некорректный запрос. Проверьте отправленные данные.'
        : 'Внутренняя ошибка сервера.'
  });
});

let server = null;

async function start() {
  await initDb();

  server = app.listen(config.port, () => {
    console.log(`API запущено: http://localhost:${config.port}`);
    console.log(
      `База данных: mysql://${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}`
    );
  });
}

function shutdown(signal) {
  console.log(`\n${signal}: останавливаем сервер…`);

  const finish = () => {
    closePool()
      .catch((error) => console.error('Ошибка закрытия MySQL-пула:', error))
      .finally(() => process.exit(0));
  };

  if (server) {
    server.close(finish);
  } else {
    finish();
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch((error) => {
  console.error('Не удалось запустить сервер:', error);
  process.exit(1);
});

module.exports = app;
