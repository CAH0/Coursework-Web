'use strict';

const { initDb, query, execute, closePool } = require('../db');

async function main() {
  const email = String(process.argv[2] || '').trim().toLowerCase();

  if (!email) {
    console.error('Использование: npm run make-admin -- user@example.com');
    process.exitCode = 1;
    return;
  }

  await initDb();

  const rows = await query('SELECT id, email, role FROM users WHERE email = ? LIMIT 1', [email]);
  const user = rows[0];

  if (!user) {
    console.error(`Пользователь ${email} не найден. Сначала зарегистрируйте его в приложении.`);
    process.exitCode = 1;
    return;
  }

  if (user.role === 'admin') {
    console.log(`${email} уже имеет роль admin.`);
    return;
  }

  await execute("UPDATE users SET role = 'admin' WHERE id = ?", [user.id]);
  console.log(`Готово: ${email} теперь admin.`);
}

main()
  .catch((error) => {
    console.error('Не удалось изменить роль:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
