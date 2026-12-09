const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const bcrypt = require('bcryptjs');
const path = require('path');
const { pool, init } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  store: new pgSession({
    pool: pool,
    tableName: 'session'
  }),
  secret: process.env.SESSION_SECRET || 'secret_key_123',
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

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) return res.status(400).json({ error: 'Заполните все поля' });
    if (password.length < 6) return res.status(400).json({ error: 'Пароль от 6 символов' });
    
    const normalizedEmail = String(email).toLowerCase().trim();
    const exists = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (exists.rows.length) return res.status(409).json({ error: 'Пользователь уже существует' });

    const hash = bcrypt.hashSync(password, 10);
    const info = await pool.query(
      'INSERT INTO users (name, email, phone, password_hash) VALUES ($1, $2, $3, $4) RETURNING *',
      [name.trim(), normalizedEmail, phone.trim(), hash]
    );

    req.session.userId = info.rows[0].id;
    res.json({ user: publicUser(info.rows[0]) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Укажите почту и пароль' });
    
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [String(email).toLowerCase().trim()]);
    const user = result.rows[0];
    if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Неверная почта или пароль' });
    
    req.session.userId = user.id;
    res.json({ user: publicUser(user) });
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/auth/me', async (req, res) => {
  try {
    if (!req.session.userId) return res.json({ user: null });
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [req.session.userId]);
    res.json({ user: publicUser(result.rows[0]) });
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/reviews', async (req, res) => {
  try {
    const { sort, mine } = req.query;
    let sql = 'SELECT id, user_id, name, text, rating, created_at FROM reviews';
    const params = [];
    if (mine === '1' && req.session.userId) {
      sql += ' WHERE user_id = $1';
      params.push(req.session.userId);
    }
    sql += sort === 'asc' ? ' ORDER BY rating ASC' : sort === 'desc' ? ' ORDER BY rating DESC' : ' ORDER BY id ASC';
    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/reviews', async (req, res) => {
  try {
    const { name, text, rating } = req.body;
    if (!name || !text || !rating) return res.status(400).json({ error: 'Заполните поля' });
    if (String(text).trim().length < 10) return res.status(400).json({ error: 'Мин. 10 символов' });
    
    const r = Number(rating);
    if (r < 1 || r > 5) return res.status(400).json({ error: 'Оценка от 1 до 5' });

    const result = await pool.query(
      'INSERT INTO reviews (user_id, name, text, rating) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.session.userId || null, String(name).trim(), String(text).trim(), r]
    );
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.delete('/api/reviews/:id', requireAuth, async (req, res) => {
  try {
    const rev = await pool.query('SELECT * FROM reviews WHERE id = $1', [req.params.id]);
    const review = rev.rows[0];
    if (!review) return res.status(404).json({ error: 'Отзыв не найден' });

    const me = await pool.query('SELECT role FROM users WHERE id = $1', [req.session.userId]);
    if (review.user_id !== req.session.userId && me.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Нет прав' });
    }
    await pool.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/services', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM services WHERE is_active = 1 ORDER BY id');
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/applications', async (req, res) => {
  try {
    const { fio, service, phone, term, region } = req.body;
    if (!fio || !service || !phone || !term || !region) return res.status(400).json({ error: 'Заполните поля' });
    
    const result = await pool.query(
      'INSERT INTO applications (user_id, fio, service, phone, term, region) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [req.session.userId || null, String(fio).trim(), String(service).trim(), String(phone).trim(), String(term).trim(), String(region).trim()]
    );
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/applications/my', requireAuth, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const result = await pool.query('SELECT * FROM applications WHERE user_id = $1 ORDER BY id DESC', [req.session.userId]);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

const requireAdmin = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT role FROM users WHERE id = $1', [req.session.userId]);
    if (!result.rows[0] || result.rows[0].role !== 'admin') return res.status(403).json({ error: 'Доступ только администратору' });
    next();
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

app.get('/api/admin/data', requireAuth, requireAdmin, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const users = await pool.query('SELECT id, name, email, phone, role, created_at FROM users ORDER BY id DESC');
    const apps = await pool.query('SELECT * FROM applications ORDER BY id DESC');
    res.json({ users: users.rows, applications: apps.rows });
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.patch('/api/admin/applications/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!['new', 'completed'].includes(req.body.status)) return res.status(400).json({ error: 'Недопустимый статус' });
    const result = await pool.query('UPDATE applications SET status = $1 WHERE id = $2', [req.body.status, req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Заявка не найдена' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

init().then(() => {
  app.listen(PORT, () => console.log(`Server started on http://localhost:${PORT}`));
}).catch(e => {
  console.error('DB Error:', e);
  process.exit(1);
});