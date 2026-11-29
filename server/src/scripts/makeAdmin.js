'use strict';

const db = require('../db');

const email = String(process.argv[2] || '').trim().toLowerCase();

if (!email) {
  console.error('Использование: npm run make-admin -- user@example.com');
  process.exit(1);
}

const user = db.prepare('SELECT id, email, role FROM users WHERE email = ?').get(email);

if (!user) {
  console.error(`Пользователь ${email} не найден. Сначала зарегистрируйте его в приложении.`);
  db.close();
  process.exit(1);
}

if (user.role === 'admin') {
  console.log(`${email} уже имеет роль admin.`);
} else {
  db.prepare("UPDATE users SET role = 'admin', updated_at = datetime('now') WHERE id = ?").run(
    user.id
  );
  console.log(`Готово: ${email} теперь admin.`);
}

db.close();
