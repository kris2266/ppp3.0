const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const bcrypt = require('bcryptjs');
const path = require('path');
const { pool, init } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const sessionStore = new MySQLStore({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'osago56',
  createDatabaseTable: true
});

app.use(session({
  store: sessionStore,
  secret: process.env.SESSION_SECRET || require('crypto').randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 }
}));

app.use(express.static(path.join(__dirname, 'public')));

const requireAuth = (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Требуется авторизация' });
  next();
};

const publicUser = (u) => u && ({
  id: u.id, name: u.name, email: u.email,
  phone: u.phone, role: u.role, created_at: u.created_at
});

// ---------- AUTH ----------

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: 'Заполните все поля: имя, телефон, почта, пароль' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
    }
    const normalizedEmail = String(email).toLowerCase().trim();
    const [exists] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (exists.length) {
      return res.status(409).json({ error: 'Пользователь с такой почтой уже существует' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const [info] = await pool.query(
      'INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)',
      [name.trim(), normalizedEmail, phone.trim(), hash]
    );

    req.session.userId = info.insertId;
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [info.insertId]);
    res.json({ user: publicUser(rows[0]) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Укажите почту и пароль' });

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [String(email).toLowerCase().trim()]
    );
    const user = rows[0];
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Неверная почта или пароль' });
    }
    req.session.userId = user.id;
    res.json({ user: publicUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/auth/me', async (req, res) => {
  try {
    if (!req.session.userId) return res.json({ user: null });
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.session.userId]);
    res.json({ user: publicUser(rows[0]) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ---------- REVIEWS ----------

app.get('/api/reviews', async (req, res) => {
  try {
    const { sort, mine } = req.query;
    let sql = 'SELECT id, user_id, name, text, rating, created_at FROM reviews';
    const params = [];
    if (mine === '1' && req.session.userId) {
      sql += ' WHERE user_id = ?';
      params.push(req.session.userId);
    }
    sql += sort === 'asc' ? ' ORDER BY rating ASC'
         : sort === 'desc' ? ' ORDER BY rating DESC'
         : ' ORDER BY id ASC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/reviews', async (req, res) => {
  try {
    const { name, text, rating } = req.body;
    if (!name || !text || !rating) {
      return res.status(400).json({ error: 'Заполните имя, текст и оценку' });
    }
    if (String(text).trim().length < 10) {
      return res.status(400).json({ error: 'Отзыв слишком короткий (мин. 10 символов)' });
    }
    const r = Number(rating);
    if (r < 1 || r > 5) return res.status(400).json({ error: 'Оценка от 1 до 5' });

    const [info] = await pool.query(
      'INSERT INTO reviews (user_id, name, text, rating) VALUES (?, ?, ?, ?)',
      [req.session.userId || null, String(name).trim(), String(text).trim(), r]
    );
    const [rows] = await pool.query('SELECT * FROM reviews WHERE id = ?', [info.insertId]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.delete('/api/reviews/:id', requireAuth, async (req, res) => {
  try {
    const [revRows] = await pool.query('SELECT * FROM reviews WHERE id = ?', [req.params.id]);
    const review = revRows[0];
    if (!review) return res.status(404).json({ error: 'Отзыв не найден' });

    const [meRows] = await pool.query('SELECT role FROM users WHERE id = ?', [req.session.userId]);
    const me = meRows[0];
    if (review.user_id !== req.session.userId && me.role !== 'admin') {
      return res.status(403).json({ error: 'Нет прав на удаление этого отзыва' });
    }
    await pool.query('DELETE FROM reviews WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ---------- SERVICES ----------

app.get('/api/services', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM services WHERE is_active = 1 ORDER BY id');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ---------- APPLICATIONS ----------

app.post('/api/applications', async (req, res) => {
  try {
    const { fio, service, phone, term, region } = req.body;
    if (!fio || !service || !phone || !term || !region) {
      return res.status(400).json({ error: 'Заполните все поля заявки' });
    }
    const [info] = await pool.query(
      'INSERT INTO applications (user_id, fio, service, phone, term, region) VALUES (?, ?, ?, ?, ?, ?)',
      [req.session.userId || null,
       String(fio).trim(), String(service).trim(),
       String(phone).trim(), String(term).trim(), String(region).trim()]
    );
    const [rows] = await pool.query('SELECT * FROM applications WHERE id = ?', [info.insertId]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/applications/my', requireAuth, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const [rows] = await pool.query(
      'SELECT * FROM applications WHERE user_id = ? ORDER BY id DESC',
      [req.session.userId]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ---------- ADMIN ----------

const requireAdmin = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT role FROM users WHERE id = ?', [req.session.userId]);
    const user = rows[0];
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Доступ только администратору' });
    }
    next();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

app.get('/api/admin/data', requireAuth, requireAdmin, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const [users] = await pool.query(
      'SELECT id, name, email, phone, role, created_at FROM users ORDER BY id DESC'
    );
    const [applications] = await pool.query('SELECT * FROM applications ORDER BY id DESC');
    res.json({ users, applications });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.patch('/api/admin/applications/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!['new', 'completed'].includes(req.body.status)) {
      return res.status(400).json({ error: 'Недопустимый статус' });
    }
    const [result] = await pool.query(
      'UPDATE applications SET status = ? WHERE id = ?',
      [req.body.status, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Заявка не найдена' });
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ---------- START ----------

init()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`http://localhost:${PORT}`);
    });
  })
  .catch((e) => {
    console.error('Ошибка инициализации БД:', e);
    process.exit(1);
  });