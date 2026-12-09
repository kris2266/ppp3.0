const { pool, init } = require('./database');

(async () => {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  if (!email) {
    console.error('Укажите почту зарегистрированного пользователя');
    process.exit(1);
  }

  await init();

  const [result] = await pool.query(
    "UPDATE users SET role = 'admin' WHERE email = ?",
    [email]
  );

  if (!result.affectedRows) {
    console.error('Пользователь не найден');
    process.exit(1);
  }

  console.log('Права администратора назначены:', email);
  await pool.end();
})();