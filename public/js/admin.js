(async () => {

    const $ = id => document.getElementById(id);

    const esc = value => String(value ?? '').replace(
        /[&<>"']/g,
        char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[char])
    );

    let data = {
        users: [],
        applications: []
    };

    // Формирование ссылки для звонка

    function phone(value) {
        const number = String(value ?? '')
            .replace(/[^\d+]/g, '');

        if (!number) {
            return 'Не указан';
        }

        return `
            <a class="admin-phone" href="tel:${esc(number)}">
                ${esc(value)} 
            </a>
        `;
    }

    // Отображение статистики

    function renderStats() {

        const completed = data.applications.filter(
            app => app.status === 'completed'
        ).length;

        const pending = data.applications.filter(
            app => app.status !== 'completed'
        ).length;

        $('stats').innerHTML = `
            <div>
                Пользователи
                <strong>${data.users.length}</strong>
            </div>

            <div>
                На рассмотрении
                <strong>${pending}</strong>
            </div>

            <div>
                Отработаны
                <strong>${completed}</strong>
            </div>
        `;
    }

    // Отображение карточки заявки

    function renderApplication(app) {

        const completed = app.status === 'completed';

        return `
            <div class="admin-app">

                <div class="admin-app-top">

                    <strong>
                        №${esc(app.id)} — ${esc(app.service)}
                    </strong>

                    <span class="app-status ${completed ? 'done' : ''}">
                        ${completed ? 'Отработана' : 'На рассмотрении'}
                    </span>

                </div>

                <p>ФИО: ${esc(app.fio)}</p>

                <p>Телефон: ${phone(app.phone)}</p>

                <p>Срок: ${esc(app.term)}</p>

                <p>Регион: ${esc(app.region)}</p>

                <p>Дата: ${esc(app.created_at)}</p>

                <button
                    class="admin-button"
                    data-id="${esc(app.id)}"
                    data-status="${completed ? 'new' : 'completed'}">

                    ${completed
                        ? 'Вернуть на рассмотрение'
                        : 'Отметить как отработанную'}

                </button>

            </div>
        `;
    }

    // Отображение пользователей и заявок

    function render() {

        const search = $('search').value
            .trim()
            .toLowerCase();

        const filter = $('filter').value;

        renderStats();

        const groups = data.users.map(user => ({
            user: user,
            applications: data.applications.filter(
                app => app.user_id === user.id
            )
        }));

        // Заявки незарегистрированных пользователей

        const guestApplications = data.applications.filter(
            app => !data.users.some(
                user => user.id === app.user_id
            )
        );

        if (guestApplications.length) {
            groups.push({
                user: {
                    name: 'Заявки без учетной записи'
                },
                applications: guestApplications
            });
        }

        $('users').innerHTML = groups.map(group => {

            const user = group.user;
            const applications = group.applications;

            const userMatch = [
                user.name,
                user.email,
                user.phone
            ].some(value =>
                String(value ?? '')
                    .toLowerCase()
                    .includes(search)
            );

            const filtered = applications.filter(app => {

                const statusMatch =
                    filter === 'all' ||
                    (
                        filter === 'completed'
                            ? app.status === 'completed'
                            : app.status !== 'completed'
                    );

                const searchMatch =
                    userMatch ||
                    [
                        app.fio,
                        app.phone,
                        app.service
                    ].some(value =>
                        String(value ?? '')
                            .toLowerCase()
                            .includes(search)
                    );

                return statusMatch && searchMatch;
            });

            if (
                !filtered.length &&
                (!userMatch || filter !== 'all')
            ) {
                return '';
            }

            return `
                <article class="admin-user">

                    <h3>
                        ${esc(user.name)}
                        ${user.role === 'admin'
                            ? ' — Администратор'
                            : ''}
                    </h3>

                    <p>${esc(user.email)}</p>

                    ${user.phone
                        ? `<p>Телефон: ${phone(user.phone)}</p>`
                        : ''}

                    <p>Количество заявок: ${applications.length}</p>

                    <div class="admin-apps">

                        ${filtered.length
                            ? filtered.map(renderApplication).join('')
                            : '<p>Нет заявок</p>'}

                    </div>

                </article>
            `;

        }).join('') || '<p>Ничего не найдено</p>';
    }

    // Загрузка данных с сервера

    async function load() {

        data = await OSAGO.adminData();

        render();

        $('admin-message').textContent = '';
    }

    // Проверка прав администратора

    try {

        const { user } = await OSAGO.me();

        if (!user) {
            location.replace('login.html');
            return;
        }

        if (user.role !== 'admin') {

            $('admin-message').textContent =
                'Доступ запрещен. Требуются права администратора.';

            return;
        }

        await load();

        $('admin-content').hidden = false;

    } catch (error) {

        $('admin-message').textContent = error.message;

        return;
    }

    // Поиск пользователей и заявок

    $('search').addEventListener('input', render);

    // Фильтрация по статусу

    $('filter').addEventListener('change', render);

    // Обновление информации

    $('refresh').addEventListener('click', async () => {

        try {
            await load();
        } catch (error) {
            $('admin-message').textContent = error.message;
        }

    });

    // Изменение статуса заявки

    $('users').addEventListener('click', async event => {

        const button = event.target.closest('button[data-id]');

        if (!button) {
            return;
        }

        button.disabled = true;

        try {

            await OSAGO.setStatus(
                button.dataset.id,
                button.dataset.status
            );

            await load();

            $('admin-message').textContent =
                'Статус заявки успешно изменен.';

        } catch (error) {

            $('admin-message').textContent = error.message;

            button.disabled = false;
        }

    });

})();