// public/js/api.js
(async function () {
  'use strict';

  async function request(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
    return data;
  }

  const API = {
    adminData: () => request('/api/admin/data'),

setStatus: (id, status) => request(
    `/api/admin/applications/${id}`,
    {
        method: 'PATCH',
        body: { status }
    }
),
    register: (p) => request('/api/auth/register', { method: 'POST', body: p }),
    login: (p) => request('/api/auth/login', { method: 'POST', body: p }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    me: () => request('/api/auth/me'),
    addApplication: (p) => request('/api/applications', { method: 'POST', body: p }),
myApplications: () => request('/api/applications/my'),

    reviews: (sort) => request('/api/reviews' + (sort ? `?sort=${sort}` : '')),
    myReviews: () => request('/api/reviews?mine=1'),
    addReview: (p) => request('/api/reviews', { method: 'POST', body: p }),
    deleteReview: (id) => request(`/api/reviews/${id}`, { method: 'DELETE' }),

    adminData: () => request('/api/admin/data'),
    setStatus: (id, status) => request(`/api/admin/applications/${id}`, {method:'PATCH', body:{status}}),
    services: () => request('/api/services')
  };

  window.OSAGO = API;

  // ---- Рисуем навигацию, если на странице есть #auth-nav ----
  async function renderNav() {
    const nav = document.getElementById('auth-nav');
    if (!nav) return;
    try {
      const { user } = await API.me();
      if (user) {
        nav.innerHTML = `
          <a href="cabinet.html" class="nav-btn nav-btn-user"> Личный кабинет</a>
          ${user.role === 'admin' ? '<a href="admin.html" class="nav-btn nav-btn-solid">Админ-панель</a>' : ''}
          <button class="nav-btn nav-btn-outline" id="nav-logout">Выйти</button>
        `;
        document.getElementById('nav-logout').addEventListener('click', async () => {
          await API.logout();
          location.href = 'index.html';
        });
      } else {
        nav.innerHTML = `
          <a href="login.html" class="nav-btn nav-btn-outline">Вход</a>
          <a href="register.html" class="nav-btn nav-btn-solid">Регистрация</a>
        `;
      }
    } catch (e) {
      nav.innerHTML = `
        <a href="login.html" class="nav-btn nav-btn-outline">Вход</a>
        <a href="register.html" class="nav-btn nav-btn-solid">Регистрация</a>
      `;
    }
  }

  document.addEventListener('DOMContentLoaded', renderNav);
})();