const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "session" (
      "sid" varchar NOT NULL COLLATE "default",
      "sess" json NOT NULL,
      "expire" timestamp(6) NOT NULL
    )
    WITH (OIDS=FALSE);
    ALTER TABLE "session" ADD CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE;
    CREATE INDEX "IDX_session_expire" ON "session" ("expire");
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      phone VARCHAR(50) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      user_id INT NULL,
      name VARCHAR(255) NOT NULL,
      text TEXT NOT NULL,
      rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS services (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(100) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      is_active SMALLINT NOT NULL DEFAULT 1
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS applications (
      id SERIAL PRIMARY KEY,
      user_id INT NULL,
      fio VARCHAR(255) NOT NULL,
      service VARCHAR(255) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      term VARCHAR(100) NOT NULL,
      region VARCHAR(255) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'new',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  const services = [
    ['osago', 'ОСАГО', 'Обязательное страхование автогражданской ответственности. Защита от ущерба при ДТП.'],
    ['kasko', 'КАСКО', 'Добровольное страхование автомобиля от угона, повреждения и тотальной гибели.'],
    ['ipoteka', 'Ипотечное страхование', 'Страхование жизни и имущества для получения выгодной ставки по ипотеке.'],
    ['ns', 'Страхование от НС', 'Финансовая защита вас и ваших близких при травмах и непредвиденных ситуациях.'],
    ['kbm', 'Восстановление КБМ', 'Поможем вернуть законную скидку за безаварийную езду в базе страховщиков.'],
    ['foreign', 'ОСАГО для иностранцев', 'Оформление полисов для транспортных средств, зарегистрированных за рубежом.']
  ];
  
  for (const s of services) {
    await pool.query(
      'INSERT INTO services (slug, title, description) VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING',
      s
    );
  }

  const res = await pool.query('SELECT COUNT(*) AS c FROM reviews');
  if (parseInt(res.rows[0].c) === 0) {
    const reviews = [
      ['Анна М.', 'отличный сервис! быстро оформили полис осаго. менеджеры очень вежливые и профессиональные. рекомендую всем!', 5],
      ['Сергей К.', 'пользуюсь услугами уже третий год. всегда все четко и без задержек. цены адекватные, скидки приятные.', 5],
      ['Марина Д.', 'хорошая компания, но иногда долго отвечают на звонки. в целом довольна обслуживанием.', 4],
      ['Игорь П.', 'оформил каско и осаго в одном месте. очень удобно! сэкономили время и деньги.', 5],
      ['Елена В.', 'средний сервис. ничего особенного, но и не плохо. полис получили вовремя.', 3],
      ['Дмитрий С.', 'помогли восстановить кбм в базе рса. долго мучился сам, а они решили за неделю. спасибо!', 4]
    ];
    
    for (const r of reviews) {
      await pool.query(
        'INSERT INTO reviews (name, text, rating) VALUES ($1, $2, $3)',
        r
      );
    }
  }

  // Выдача прав администратора. 
  // ВАЖНО: Если твоя почта не admin@mail.ru, замени её на ту, с которой ты регистрировалась!
  await pool.query("UPDATE users SET role = 'admin' WHERE email = 'kristina.surikova.08@mail.ru'");
}

module.exports = { pool, init };