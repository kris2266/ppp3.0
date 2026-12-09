const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456789',
  database: process.env.DB_NAME || 'osago56',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      phone VARCHAR(50) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      name VARCHAR(255) NOT NULL,
      text TEXT NOT NULL,
      rating TINYINT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
      CONSTRAINT fk_reviews_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS services (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(100) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      is_active TINYINT NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS applications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      fio VARCHAR(255) NOT NULL,
      service VARCHAR(255) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      term VARCHAR(100) NOT NULL,
      region VARCHAR(255) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'new',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_apps_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // Услуги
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
      'INSERT IGNORE INTO services (slug, title, description) VALUES (?, ?, ?)',
      s
    );
  }

  // Стартовые отзывы
  const [rows] = await pool.query('SELECT COUNT(*) AS c FROM reviews');
  if (rows[0].c === 0) {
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
        'INSERT INTO reviews (name, text, rating) VALUES (?, ?, ?)',
        r
      );
    }
  }
}

module.exports = { pool, init };