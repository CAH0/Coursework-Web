'use strict';

const fs = require('fs');
const path = require('path');
const config = require('./config');

let Database;
try {
  Database = require('better-sqlite3');
} catch (error) {
  console.error(
    '\nНе удалось загрузить better-sqlite3.\n' +
      'Убедитесь, что зависимости установлены командой npm install.\n' +
      'Для Node 16.20.2 используется prebuilt-бинарник, компилятор не нужен.\n'
  );
  throw error;
}

const databaseDirectory = path.dirname(config.dbPath);
fs.mkdirSync(databaseDirectory, { recursive: true });

const db = new Database(config.dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
db.pragma('synchronous = NORMAL');

function ensureMigrationsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function runMigrations() {
  ensureMigrationsTable();

  const migrationsDirectory = path.join(__dirname, 'migrations');
  const migrationFiles = fs
    .readdirSync(migrationsDirectory)
    .filter((fileName) => fileName.endsWith('.sql'))
    .sort();

  const appliedRows = db.prepare('SELECT name FROM schema_migrations').all();
  const applied = new Set(appliedRows.map((row) => row.name));
  const recordMigration = db.prepare('INSERT INTO schema_migrations (name) VALUES (?)');

  const applyMigration = db.transaction((fileName, sql) => {
    db.exec(sql);
    recordMigration.run(fileName);
  });

  migrationFiles.forEach((fileName) => {
    if (applied.has(fileName)) {
      return;
    }

    const sql = fs.readFileSync(path.join(migrationsDirectory, fileName), 'utf8');
    applyMigration(fileName, sql);
    console.log(`Миграция применена: ${fileName}`);
  });
}

runMigrations();

module.exports = db;
