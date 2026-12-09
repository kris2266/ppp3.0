const { pool, init } = require('./database');

(async () => {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  if (!email) {
    console.error('Укажите почту');
    process.exit(1);
  }

  await init();
  const result = await pool.query("UPDATE users SET role = 'admin' WHERE email = $1", [email]);

  if (!result.rowCount) {
    console.error('Пользователь не найден');
    process.exit(1);
  }

  console.log('Права администратора назначены:', email);
  await pool.end();
})();