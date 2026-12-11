'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const config = require('./config');

let pool = null;

function baseConnectionOptions(extra) {
  return Object.assign(
    {
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      charset: 'utf8mb4',
      connectTimeout: 10000,
      dateStrings: true,
      decimalNumbers: true,
      supportBigNumbers: true,
      bigNumberStrings: false
    },
    extra || {}
  );
}

function createPool(database) {
  return mysql.createPool(
    baseConnectionOptions({
      database: database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      multipleStatements: false
    })
  );
}

async function ensureMigrationsTable(connection) {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INT NOT NULL AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_schema_migrations_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

async function runMigrations() {
  let bootstrap;

  try {
    bootstrap = await mysql.createConnection(
      baseConnectionOptions({ multipleStatements: true })
    );
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } catch (error) {
    const accessDenied =
      error.code === 'ER_DBACCESS_DENIED_ERROR' || error.code === 'ER_ACCESS_DENIED_ERROR';

    if (!accessDenied) {
      throw error;
    }

    console.warn(
      'Не удалось создать базу данных (недостаточно прав). Используем существующую базу ' +
        `${config.db.database}.`
    );
  } finally {
    if (bootstrap) {
      await bootstrap.end();
    }
  }

  const connection = await mysql.createConnection(
    baseConnectionOptions({ database: config.db.database, multipleStatements: true })
  );

  try {
    await ensureMigrationsTable(connection);

    const [appliedRows] = await connection.query('SELECT name FROM schema_migrations');
    const applied = new Set(appliedRows.map((row) => row.name));
    const migrationsDirectory = path.join(__dirname, 'migrations');
    const migrationFiles = fs
      .readdirSync(migrationsDirectory)
      .filter((fileName) => fileName.endsWith('.sql'))
      .sort();

    for (const fileName of migrationFiles) {
      if (applied.has(fileName)) {
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDirectory, fileName), 'utf8');
      await connection.query(sql);
      await connection.execute('INSERT INTO schema_migrations (name) VALUES (?)', [fileName]);
      console.log(`Миграция применена: ${fileName}`);
    }
  } finally {
    await connection.end();
  }
}

async function initDb() {
  if (pool) {
    return pool;
  }

  await runMigrations();
  pool = createPool(config.db.database);
  console.log(
    `MySQL подключена: ${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}`
  );

  return pool;
}

function getPool() {
  if (!pool) {
    throw new Error('База данных не инициализирована. Сначала вызовите initDb().');
  }

  return pool;
}

async function query(sql, params) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}

async function execute(sql, params) {
  const [result] = await getPool().execute(sql, params);
  return result;
}

async function withTransaction(work) {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      // Игнорируем ошибку отката, исходная ошибка важнее.
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  initDb,
  query,
  execute,
  withTransaction,
  getPool,
  closePool
};
