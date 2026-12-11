'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const isProduction = process.env.NODE_ENV === 'production';
const developmentSecret = 'autopassport-development-secret-change-me';

if (isProduction && !process.env.JWT_SECRET) {
  console.error('JWT_SECRET обязателен при NODE_ENV=production.');
  process.exit(1);
}

const configuredOrigins = (
  process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const databaseName = process.env.DB_NAME || 'autopassport';

if (!/^[A-Za-z0-9_]+$/.test(databaseName)) {
  console.error('DB_NAME должен содержать только латинские буквы, цифры и подчёркивания.');
  process.exit(1);
}

module.exports = {
  port: Number(process.env.PORT) || 5000,
  clientOrigins: configuredOrigins,
  jwtSecret: process.env.JWT_SECRET || developmentSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtIssuer: 'autopassport',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: databaseName
  },
  isProduction
};
