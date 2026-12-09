    // Рисуем фон сразу, как только загрузился DOM
document.addEventListener('DOMContentLoaded', initGlobalBackground);

// ... дальше идет ваш код (пагинация, таймер и т.д.)
    //пагинац
    let currentPage = 1;

        function changePage(page) {
    currentPage = page;
    
  
    document.querySelectorAll('.page-btn').forEach(btn => {
        btn.classList.remove('active');
        if (parseInt(btn.dataset.page) === page) {
            btn.classList.add('active');
        }
    });

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.value = '';
    }

    document.querySelectorAll('.card-container').forEach(card => {
   
        card.classList.remove('flipped');
        
        if (card.classList.contains(`page-${page}`)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}
       
// поиск
document.getElementById('search-input').addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    const cards = document.querySelectorAll('.card-container');
    
    if (searchTerm === '') {
      
        changePage(currentPage);
        return;
    }
    
    document.querySelectorAll('.page-btn').forEach(btn => btn.classList.remove('active'));
    
    let hasResults = false;
    
    cards.forEach(card => {
        const cardTitle = card.querySelector('.card-front div').textContent.toLowerCase();
        if (cardTitle.includes(searchTerm)) {
            card.style.display = 'block';
            hasResults = true;
        } else {
            card.style.display = 'none';
        }
    });
    
    if (!hasResults) {
        cards.forEach(card => card.style.display = 'none');
    }
});








// таймер до 3 июля
function updateTimer() {
    const now = new Date();
    const currentYear = now.getFullYear();
    
    let targetDate = new Date(currentYear, 11, 28, 23, 59, 59);
if (now > targetDate) {
    targetDate = new Date(currentYear + 1, 11, 28, 23, 59, 59);
}
    const diff = targetDate - now;
    
    if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        
        document.getElementById('days').textContent = String(days).padStart(2, '0');
        document.getElementById('hours').textContent = String(hours).padStart(2, '0');
        document.getElementById('minutes').textContent = String(minutes).padStart(2, '0');
        document.getElementById('seconds').textContent = String(seconds).padStart(2, '0');
    } else {
        document.getElementById('countdown-timer').innerHTML = '<span style="color: #FFD700; font-size: 28px;">АКЦИЯ ЗАВЕРШЕНА</span>';
    }
}

updateTimer();
setInterval(updateTimer, 1000);










// отзывы
// отзывы
// отзывы
let selectedRating = 0;
let currentFilter = 'default';

// Переменные для пагинации отзывов
let allReviews = [];
let currentReviewPage = 1;
const REVIEWS_PER_PAGE = 3; // Сколько отзывов показывать на одной странице

document.addEventListener('DOMContentLoaded', async function () {
    await renderReviews();
    initStarRating();
});

async function renderReviews() {
    const grid = document.getElementById('reviews-grid');
    if (!grid) return;
    grid.innerHTML = '<div class="cabinet-empty">Загрузка…</div>';

    try {
        const sort = currentFilter === 'asc' ? 'asc'
                   : currentFilter === 'desc' ? 'desc'
                   : null;
        // Загружаем ВСЕ отзывы с учетом сортировки
        allReviews = await window.OSAGO.reviews(sort);
        
        // Рисуем нужную страницу
        renderReviewPage(currentReviewPage);
    } catch (e) {
        grid.innerHTML = '<div class="cabinet-empty">Не удалось загрузить отзывы</div>';
    }
}

function renderReviewPage(page) {
    const grid = document.getElementById('reviews-grid');
    const paginationContainer = document.getElementById('reviews-pagination');
    
    currentReviewPage = page;
    
    // Очищаем
    grid.innerHTML = '';
    if (paginationContainer) paginationContainer.innerHTML = '';

    if (allReviews.length === 0) {
        grid.innerHTML = '<div class="cabinet-empty">Отзывов пока нет. Будьте первым!</div>';
        return;
    }

    // Вычисляем индексы для текущей страницы
    const startIndex = (page - 1) * REVIEWS_PER_PAGE;
    const endIndex = startIndex + REVIEWS_PER_PAGE;
    const pageReviews = allReviews.slice(startIndex, endIndex);

    // Рисуем карточки
    pageReviews.forEach(r => grid.appendChild(createReviewCard(r)));

    // Рисуем кнопки пагинации
    const totalPages = Math.ceil(allReviews.length / REVIEWS_PER_PAGE);
    
    if (totalPages > 1 && paginationContainer) {
        for (let i = 1; i <= totalPages; i++) {
            const btn = document.createElement('button');
            btn.className = `reviews-page-btn ${i === page ? 'active' : ''}`;
            btn.textContent = i;
            btn.onclick = () => {
                renderReviewPage(i);
                // Скроллим к началу отзывов
                document.querySelector('.reviews-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
            };
            paginationContainer.appendChild(btn);
        }
    }
}

function createReviewCard(review) {
    const card = document.createElement('div');
    card.className = 'review-card';
    const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
    card.innerHTML = `
        <div class="review-header">
            <div class="review-meta">
                <h4 class="review-name">${review.name}</h4>
                <div class="review-stars">${stars}</div>
            </div>
        </div>
        <p class="review-text">${review.text}</p>`;
    return card;
}

async function filterReviews(type) {
    currentFilter = type;
    currentReviewPage = 1; // Сбрасываем страницу при фильтрации
    await renderReviews();
    document.getElementById('filter-options').style.display = 'none';
}

function initStarRating() {
    const stars = document.querySelectorAll('.star');
    stars.forEach(star => {
        star.addEventListener('click', function () {
            selectedRating = parseInt(this.dataset.rating);
            updateStarDisplay();
        });
    });
}

function updateStarDisplay() {
    document.querySelectorAll('.star').forEach(star => {
        star.classList.toggle('active', parseInt(star.dataset.rating) <= selectedRating);
    });
}

async function addReview() {
    const nameInput = document.getElementById('review-name');
    const textInput = document.getElementById('review-text');
    const name = nameInput.value.trim();
    const text = textInput.value.trim();

    nameInput.style.borderColor = '#D36797';
    textInput.style.borderColor = '#D36797';

    if (!name) { nameInput.style.borderColor = '#ff0000';
        showCustomNotification('Ошибка!', 'Укажите имя.', 'error'); return; }
    if (!text) { textInput.style.borderColor = '#ff0000';
        showCustomNotification('Пусто!', 'Напишите текст отзыва.', 'warning'); return; }
    if (text.length < 10) { textInput.style.borderColor = '#ff0000';
        showCustomNotification('Слишком коротко!', 'Минимум 10 символов.', 'warning'); return; }
    if (selectedRating === 0) {
        showCustomNotification('Оценка не выбрана', 'Поставьте звёзды!', 'info'); return; }

    try {
        await window.OSAGO.addReview({ name, text, rating: selectedRating });
        nameInput.value = '';
        textInput.value = '';
        selectedRating = 0;
        updateStarDisplay();
        currentReviewPage = 1; // Новый отзыв будет на первой странице (если сортировка по умолчанию)
        await renderReviews();
        showCustomNotification('Спасибо за отзыв!', 'Отзыв сохранён в базе.', 'success');
    } catch (e) {
        showCustomNotification('Ошибка', e.message, 'error');
    }
}





function showCustomNotification(title, message, type = 'error') {
    
    const notification = document.createElement('div');
    notification.className = 'custom-notification';
    
    let bgClass = '';
    let iconSvg = '';
    
    const pinkColor = '#9E2A58';
    
    if (type === 'error') {
        bgClass = 'error-bg';
        iconSvg = `<svg width="50" height="50" viewBox="0 0 24 24" fill="${pinkColor}">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
        </svg>`;
    } else if (type === 'warning') {
        bgClass = 'warning-bg';
        iconSvg = `<svg width="50" height="50" viewBox="0 0 24 24" fill="${pinkColor}">
            <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
        </svg>`;
    } else if (type === 'success') {
        bgClass = 'success-bg';
        iconSvg = `<svg width="50" height="50" viewBox="0 0 24 24" fill="${pinkColor}">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
        </svg>`;
    } else if (type === 'info') {
        bgClass = 'info-bg';
        iconSvg = `<svg width="50" height="50" viewBox="0 0 24 24" fill="${pinkColor}">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
        </svg>`;
    }
    
    const particles = [];
    for (let i = 0; i < 15; i++) {
        const left = Math.random() * 100;
        const delay = Math.random() * 2;
        const duration = 1 + Math.random() * 2;
        particles.push(`<div class="particle" style="left: ${left}%; animation-delay: ${delay}s; animation-duration: ${duration}s;"></div>`);
    }
    
    notification.innerHTML = `
        <div class="notification-content ${bgClass}">
            <div class="particles">${particles.join('')}</div>
            <div class="notification-icon">${iconSvg}</div>
            <div class="notification-text">
                <h4>${title}</h4>
                <p>${message}</p>
            </div>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.classList.add('hide');
        setTimeout(() => {
            notification.remove();
        }, 300);
    });
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.classList.add('hide');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }
    }, 3000);
}










// функция toggleFilter (открывает/закрывает меню фильтрации)
function toggleFilter() {
    const options = document.getElementById('filter-options');
    if (!options) return;
    options.style.display = options.style.display === 'none' ? 'block' : 'none';
}

// клик вне меню — закрывает его
document.addEventListener('click', function (e) {
    const filterContainer = document.querySelector('.filter-container');
    if (filterContainer && !filterContainer.contains(e.target)) {
        const opts = document.getElementById('filter-options');
        if (opts) opts.style.display = 'none';
    }
});



// сохранение позиции скролла
let scrollTimeout;

window.addEventListener('scroll', function() {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
        localStorage.setItem('scrollPosition', window.scrollY);
    }, 100);
});

window.addEventListener('DOMContentLoaded', function() {
    const savedPosition = localStorage.getItem('scrollPosition');
    if (savedPosition) {
        window.scrollTo(0, parseInt(savedPosition));
    }
});

window.addEventListener('beforeunload', function() {
    localStorage.setItem('scrollPosition', window.scrollY);
});












// проверка активности
let inactivityTimer;
let countdownInterval;
let countdownValue = 10; 
let isModalActive = false; 

const INACTIVITY_LIMIT = 30000; 

function resetInactivityTimer() {
    if (isModalActive) {
        return;
    }
    
    clearTimeout(inactivityTimer);
    clearInterval(countdownInterval);
    
    inactivityTimer = setTimeout(showInactivityModal, INACTIVITY_LIMIT);
}

function showInactivityModal() {
    if (isModalActive) {
        return;
    }
    
    const modal = document.getElementById('inactivity-modal');
    const countdownElement = document.getElementById('countdown');
    
    isModalActive = true;
    modal.classList.add('active');
    countdownValue = 10;
    countdownElement.textContent = countdownValue;
    
    const timerElement = document.querySelector('.inactivity-timer');
    if (timerElement) {
        timerElement.classList.remove('urgent');
    }
    
    countdownInterval = setInterval(() => {
        countdownValue--;
        countdownElement.textContent = countdownValue;
        
        if (countdownValue <= 3) {
            const timerElem = document.querySelector('.inactivity-timer');
            if (timerElem) {
                timerElem.classList.add('urgent');
            }
        }
        
        if (countdownValue <= 0) {
            clearInterval(countdownInterval);
            
            window.location.href = 'timeout.html';
        }
    }, 1000);
}

function confirmActivity() {
    const modal = document.getElementById('inactivity-modal');
    modal.classList.remove('active');
    clearInterval(countdownInterval);
    const timerElement = document.querySelector('.inactivity-timer');
    if (timerElement) {
        timerElement.classList.remove('urgent');
    }
    isModalActive = false;
    resetInactivityTimer();
}

function declineActivity() {
    clearInterval(countdownInterval);
    const timerElement = document.querySelector('.inactivity-timer');
    if (timerElement) {
        timerElement.classList.remove('urgent');
    }
    
    window.location.href = 'timeout.html';
}

document.addEventListener('DOMContentLoaded', function() {
    
    function handleUserActivity() {
        resetInactivityTimer();
    }
    
    document.addEventListener('mousemove', handleUserActivity);
    document.addEventListener('keypress', handleUserActivity);
    document.addEventListener('click', handleUserActivity);
    document.addEventListener('scroll', handleUserActivity);
    document.addEventListener('touchstart', handleUserActivity);
    
    resetInactivityTimer();
});










//проверка инета

function createOfflineNotification() {
    if (document.getElementById('offline-notification')) return;

    const notification = document.createElement('div');
    notification.id = 'offline-notification';
    notification.className = 'custom-notification offline-bg'; 
    
    const pinkColor = '#9E2A58';
    const iconSvg = `<svg width="50" height="50" viewBox="0 0 24 24" fill="${pinkColor}">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
        <line x1="1" y1="1" x2="23" y2="23" stroke="${pinkColor}" stroke-width="2"/>
    </svg>`;

    const particles = [];
    for (let i = 0; i < 15; i++) {
        const left = Math.random() * 100;
        const delay = Math.random() * 2;
        const duration = 1 + Math.random() * 2;
        particles.push(`<div class="particle" style="left: ${left}%; animation-delay: ${delay}s; animation-duration: ${duration}s;"></div>`);
    }

    notification.innerHTML = `
        <div class="notification-content offline-bg">
            <div class="particles">${particles.join('')}</div>
            <div class="notification-icon">${iconSvg}</div>
            <div class="notification-text">
                <h4>Нет соединения</h4>
                <p>Проверьте подключение к интернету</p>
            </div>
            <button class="notification-close" onclick="hideOfflineNotification()">×</button>
        </div>
    `;

    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
}

function hideOfflineNotification() {
    const notification = document.getElementById('offline-notification');
    if (notification) {
        notification.classList.remove('show');
        notification.classList.add('hide');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }
}

function checkConnectionStatus() {
    if (!navigator.onLine) {
        createOfflineNotification();
    } else {
        hideOfflineNotification();
    }
}

window.addEventListener('online', checkConnectionStatus);
window.addEventListener('offline', checkConnectionStatus);

document.addEventListener('DOMContentLoaded', function() {
    checkConnectionStatus();
});












// анимац подвала
function createFooterParticles() {
    const particlesContainer = document.getElementById('footer-particles');
    if (!particlesContainer) return;
    
    const particleCount = 20;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'footer-particle';
        
        const size = Math.random() * 15 + 5;
        const left = Math.random() * 100;
        const top = Math.random() * 100;
        const delay = Math.random() * 6;
        const duration = Math.random() * 4 + 4;
        
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${left}%`;
        particle.style.top = `${top}%`;
        particle.style.animationDelay = `${delay}s`;
        particle.style.animationDuration = `${duration}s`;
        
        particlesContainer.appendChild(particle);
    }
}

document.addEventListener('DOMContentLoaded', createFooterParticles);















//пасхалка конами код  ↑ ↑ ↓ ↓ ← → ← → B A
(function() {
   
    const konamiCode = [
        'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
        'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
        'KeyB', 'KeyA'
    ];
    
    let currentIndex = 0;
    let easterEggActivated = false;
    
    function addEasterEggStyles() {
        if (document.getElementById('easter-egg-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'easter-egg-styles';
        style.textContent = `
            
            .easter-egg-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 99999;
                display: flex;
                justify-content: center;
                align-items: center;
                cursor: pointer;
                overflow: hidden;
            }
            
            .easter-bg-animation {
                position: absolute;
                top: -50%;
                left: -50%;
                width: 200%;
                height: 200%;
                background: linear-gradient(
                    45deg,
                    #ff0066,
                    #ff3399,
                    #ff66cc,
                    #ff99ff,
                    #ff66cc,
                    #ff3399,
                    #ff0066
                );
                background-size: 400% 400%;
                animation: bgShift 8s ease infinite;
                filter: blur(30px);
                opacity: 0.9;
            }
            
            @keyframes bgShift {
                0% { background-position: 0% 50%; transform: rotate(0deg); }
                50% { background-position: 100% 50%; transform: rotate(2deg); }
                100% { background-position: 0% 50%; transform: rotate(0deg); }
            }
            
            .easter-bg-depth {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: radial-gradient(circle at 50% 50%, rgba(0,0,0,0.2), rgba(0,0,0,0.5));
                z-index: 1;
            }
            
            .easter-particles {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 2;
                pointer-events: none;
            }
            
            .easter-particle {
                position: absolute;
                background: radial-gradient(circle, rgba(255,255,255,0.8), rgba(255,192,203,0.2));
                border-radius: 50%;
                animation: particleFloatEaster 4s ease-in-out infinite;
                pointer-events: none;
            }
            
            @keyframes particleFloatEaster {
                0%, 100% {
                    transform: translateY(0) translateX(0) scale(1);
                    opacity: 0;
                }
                20% {
                    opacity: 0.6;
                }
                80% {
                    opacity: 0.3;
                }
                100% {
                    transform: translateY(-100px) translateX(50px) scale(0);
                    opacity: 0;
                }
            }
            
            .easter-pulse-circles {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 1;
                pointer-events: none;
            }
            
            .easter-pulse {
                position: absolute;
                border-radius: 50%;
                background: rgba(255, 192, 203, 0.3);
                animation: pulseEaster 4s ease-out infinite;
            }
            
            @keyframes pulseEaster {
                0% {
                    transform: scale(0.5);
                    opacity: 0.5;
                }
                100% {
                    transform: scale(4);
                    opacity: 0;
                }
            }
            
            
            .easter-egg-content {
                position: relative;
                z-index: 10;
                text-align: center;
                padding: 40px 60px;
                background: rgba(255, 255, 255, 0.95);
                border-radius: 30px;
                box-shadow: 0 0 50px rgba(158, 42, 88, 0.6), 0 0 100px rgba(255, 192, 203, 0.8);
                border: 3px solid #9E2A58;
                transform: scale(0.8);
                animation: popIn 0.5s ease forwards;
                max-width: 500px;
                margin: 20px;
                overflow: hidden;
            }
            
            .content-bg-animation {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: -1;
                background: linear-gradient(
                    135deg,
                    rgba(255,240,245,0.9) 0%,
                    rgba(255,228,237,0.9) 25%,
                    rgba(255,214,232,0.9) 50%,
                    rgba(255,228,237,0.9) 75%,
                    rgba(255,240,245,0.9) 100%
                );
                background-size: 200% 200%;
                animation: contentBgShift 6s ease infinite;
            }
            
            @keyframes contentBgShift {
                0% { background-position: 0% 50%; }
                50% { background-position: 100% 50%; }
                100% { background-position: 0% 50%; }
            }
            
            .content-waves {
                position: absolute;
                bottom: 0;
                left: 0;
                width: 100%;
                height: 60px;
                z-index: -1;
                opacity: 0.4;
            }
            
            .content-wave {
                position: absolute;
                bottom: 0;
                left: 0;
                width: 200%;
                height: 100%;
                animation: contentWaveMove 8s linear infinite;
            }
            
            .content-wave path {
                fill: #D36797;
            }
            
            @keyframes contentWaveMove {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
            }
            
            .content-sparkles {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: -1;
                pointer-events: none;
            }
            
            .content-sparkle {
                position: absolute;
                width: 4px;
                height: 4px;
                background: #FFD700;
                border-radius: 50%;
                animation: sparkleFade 2s ease-in-out infinite;
                box-shadow: 0 0 5px #FFD700;
            }
            
            @keyframes sparkleFade {
                0%, 100% {
                    opacity: 0;
                    transform: scale(0);
                }
                50% {
                    opacity: 1;
                    transform: scale(1.5);
                }
            }
            
            .content-bubbles {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: -1;
                pointer-events: none;
            }
            
            .content-bubble {
                position: absolute;
                background: radial-gradient(circle, rgba(211,103,151,0.3), rgba(211,103,151,0.05));
                border-radius: 50%;
                animation: bubbleRise 4s ease-in-out infinite;
            }
            
            @keyframes bubbleRise {
                0% {
                    transform: translateY(100%) scale(0);
                    opacity: 0;
                }
                20% {
                    opacity: 0.4;
                }
                80% {
                    opacity: 0.2;
                }
                100% {
                    transform: translateY(-100%) scale(1.5);
                    opacity: 0;
                }
            }
            
            .content-heart-rain {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: -1;
                pointer-events: none;
                overflow: hidden;
            }
            
            .falling-heart {
                position: absolute;
                font-size: 20px;
                animation: heartFall linear infinite;
                opacity: 0.6;
            }
            
            @keyframes heartFall {
                0% {
                    transform: translateY(-20px) rotate(0deg);
                    opacity: 0;
                }
                10% {
                    opacity: 0.6;
                }
                90% {
                    opacity: 0.3;
                }
                100% {
                    transform: translateY(100vh) rotate(360deg);
                    opacity: 0;
                }
            }
            
            .content-glare {
                position: absolute;
                top: -50%;
                left: -50%;
                width: 200%;
                height: 200%;
                background: linear-gradient(
                    135deg,
                    transparent 0%,
                    transparent 40%,
                    rgba(255,255,255,0.4) 50%,
                    transparent 60%,
                    transparent 100%
                );
                animation: glareMove 4s ease-in-out infinite;
                z-index: 0;
                pointer-events: none;
                border-radius: 30px;
            }
            
            @keyframes glareMove {
                0% {
                    transform: translateX(-100%) translateY(-100%) rotate(45deg);
                }
                100% {
                    transform: translateX(100%) translateY(100%) rotate(45deg);
                }
            }
            
            @keyframes popIn {
                0% { transform: scale(0.8); opacity: 0; }
                70% { transform: scale(1.05); }
                100% { transform: scale(1); opacity: 1; }
            }
            
            .easter-egg-title {
                font-family: 'Jeju Myeongjo', serif;
                font-size: 48px;
                color: #9E2A58;
                margin-bottom: 20px;
                text-shadow: 2px 2px 4px rgba(158, 42, 88, 0.3);
                animation: titleGlow 1.5s ease-in-out infinite;
                position: relative;
                z-index: 1;
            }
            
            @keyframes titleGlow {
                0%, 100% { text-shadow: 2px 2px 4px rgba(158, 42, 88, 0.3); }
                50% { text-shadow: 0 0 20px #9E2A58, 0 0 30px #D36797; }
            }
            
            .easter-egg-message {
                font-family: 'Montserrat', sans-serif;
                font-size: 18px;
                color: #6B0A2E;
                line-height: 1.6;
                margin-bottom: 30px;
                position: relative;
                z-index: 1;
            }
            
            .easter-egg-close {
                background: linear-gradient(135deg, #9E2A58, #D36797);
                color: white;
                border: none;
                padding: 12px 30px;
                border-radius: 50px;
                font-family: 'Montserrat', sans-serif;
                font-size: 16px;
                cursor: pointer;
                transition: all 0.3s;
                margin-top: 10px;
                position: relative;
                z-index: 1;
            }
            
            .easter-egg-close:hover {
                transform: scale(1.05);
                box-shadow: 0 5px 20px rgba(158, 42, 88, 0.5);
            }
            
            .hearts {
                font-size: 40px;
                margin-bottom: 20px;
                animation: heartsFloat 0.5s ease-in-out infinite alternate;
                position: relative;
                z-index: 1;
            }
            
            @keyframes heartsFloat {
                from { transform: translateY(0) rotate(0deg); }
                to { transform: translateY(-10px) rotate(5deg); }
            }
            
            .confetti-piece {
                position: fixed;
                width: 10px;
                height: 20px;
                background: #9E2A58;
                position: absolute;
                animation: confettiFall 3s linear forwards;
                pointer-events: none;
                z-index: 100000;
            }
            
            @keyframes confettiFall {
                0% {
                    transform: translateY(-100vh) rotate(0deg);
                    opacity: 1;
                }
                100% {
                    transform: translateY(100vh) rotate(360deg);
                    opacity: 0;
                }
            }
            
            .easter-stars {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 1;
                pointer-events: none;
            }
            
            .easter-star {
                position: absolute;
                background: white;
                border-radius: 50%;
                animation: starTwinkle 2s ease-in-out infinite;
            }
            
            @keyframes starTwinkle {
                0%, 100% { opacity: 0; transform: scale(0); }
                50% { opacity: 1; transform: scale(1); }
            }
            
            @keyframes fadeOutEaster {
                from { opacity: 1; }
                to { opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    function createParticles() {
        const container = document.querySelector('.easter-particles');
        if (!container) return;
        
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.className = 'easter-particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = Math.random() * 100 + '%';
            particle.style.width = (Math.random() * 8 + 2) + 'px';
            particle.style.height = (Math.random() * 8 + 2) + 'px';
            particle.style.animationDelay = Math.random() * 4 + 's';
            particle.style.animationDuration = (Math.random() * 3 + 2) + 's';
            container.appendChild(particle);
        }
    }
    
    function createPulseCircles() {
        const container = document.querySelector('.easter-pulse-circles');
        if (!container) return;
        
        for (let i = 0; i < 8; i++) {
            const circle = document.createElement('div');
            circle.className = 'easter-pulse';
            circle.style.left = (10 + Math.random() * 80) + '%';
            circle.style.top = (10 + Math.random() * 80) + '%';
            circle.style.width = (50 + Math.random() * 100) + 'px';
            circle.style.height = (50 + Math.random() * 100) + 'px';
            circle.style.animationDelay = (Math.random() * 3) + 's';
            circle.style.animationDuration = (Math.random() * 3 + 2) + 's';
            container.appendChild(circle);
        }
    }
    
    function createStars() {
        const container = document.querySelector('.easter-stars');
        if (!container) return;
        
        for (let i = 0; i < 50; i++) {
            const star = document.createElement('div');
            star.className = 'easter-star';
            star.style.left = Math.random() * 100 + '%';
            star.style.top = Math.random() * 100 + '%';
            star.style.width = (Math.random() * 3 + 1) + 'px';
            star.style.height = (Math.random() * 3 + 1) + 'px';
            star.style.animationDelay = (Math.random() * 2) + 's';
            star.style.animationDuration = (Math.random() * 2 + 1) + 's';
            container.appendChild(star);
        }
    }
    
    function createContentSparkles() {
        const container = document.querySelector('.content-sparkles');
        if (!container) return;
        
        for (let i = 0; i < 30; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'content-sparkle';
            sparkle.style.left = Math.random() * 100 + '%';
            sparkle.style.top = Math.random() * 100 + '%';
            sparkle.style.animationDelay = Math.random() * 2 + 's';
            sparkle.style.animationDuration = (Math.random() * 2 + 1) + 's';
            container.appendChild(sparkle);
        }
    }
    
    function createContentBubbles() {
        const container = document.querySelector('.content-bubbles');
        if (!container) return;
        
        for (let i = 0; i < 15; i++) {
            const bubble = document.createElement('div');
            bubble.className = 'content-bubble';
            bubble.style.left = Math.random() * 100 + '%';
            bubble.style.width = (Math.random() * 30 + 10) + 'px';
            bubble.style.height = (Math.random() * 30 + 10) + 'px';
            bubble.style.animationDelay = Math.random() * 3 + 's';
            bubble.style.animationDuration = (Math.random() * 3 + 2) + 's';
            container.appendChild(bubble);
        }
    }
    
    function createFallingHearts() {
        const container = document.querySelector('.content-heart-rain');
        if (!container) return;
        
        const hearts = ['❤️', '💗', '💖', '💘', '💝', '💕', '💞', '💓'];
        
        setInterval(() => {
            if (!document.querySelector('.easter-egg-overlay')) return;
            
            const heart = document.createElement('div');
            heart.className = 'falling-heart';
            heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
            heart.style.left = Math.random() * 100 + '%';
            heart.style.fontSize = (Math.random() * 20 + 12) + 'px';
            heart.style.animationDuration = (Math.random() * 3 + 2) + 's';
            heart.style.animationDelay = '0s';
            container.appendChild(heart);
            
            setTimeout(() => heart.remove(), 5000);
        }, 800);
    }
    
    function launchConfetti() {
        const colors = ['#9E2A58', '#D36797', '#FF69B4', '#FFC0CB', '#FF1493', '#C71585', '#FF00FF', '#FF66CC'];
        const confettiCount = 200;
        
        for (let i = 0; i < confettiCount; i++) {
            setTimeout(() => {
                for (let j = 0; j < 5; j++) {
                    const confetti = document.createElement('div');
                    confetti.className = 'confetti-piece';
                    confetti.style.left = Math.random() * 100 + '%';
                    confetti.style.width = (Math.random() * 10 + 4) + 'px';
                    confetti.style.height = (Math.random() * 18 + 8) + 'px';
                    confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
                    confetti.style.animationDelay = Math.random() * 2 + 's';
                    confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
                    document.body.appendChild(confetti);
                    
                    setTimeout(() => {
                        if (confetti.parentNode) confetti.remove();
                    }, 3000);
                }
            }, i * 30);
        }
    }
    
    function showEasterEgg() {
        if (easterEggActivated) return;
        easterEggActivated = true;
        
        addEasterEggStyles();
        launchConfetti();
        
        const overlay = document.createElement('div');
        overlay.className = 'easter-egg-overlay';
        overlay.innerHTML = `
            <div class="easter-bg-animation"></div>
            <div class="easter-bg-depth"></div>
            <div class="easter-particles"></div>
            <div class="easter-pulse-circles"></div>
            <div class="easter-stars"></div>
            <div class="easter-egg-content">
                <!-- Анимации внутри белого окна -->
                <div class="content-bg-animation"></div>
                <div class="content-waves">
                    <svg class="content-wave" viewBox="0 0 1200 120" preserveAspectRatio="none">
                        <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity="0.5"></path>
                        <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" opacity="0.3"></path>
                    </svg>
                </div>
                <div class="content-sparkles"></div>
                <div class="content-bubbles"></div>
                <div class="content-heart-rain"></div>
                <div class="content-glare"></div>
                
                <div class="hearts">❤️ ˚‧❤️‧˚ 💖 💘 💝 💕 💞 💓 💗 💖 ʚ❤️ɞ </div>
                <div class="easter-egg-title"> СЕКРЕТНЫЙ КОД! </div>
                <div class="easter-egg-message">
                     Поздравляем! Вы нашли пасхалку! <br><br>
                   
                    Спасибо, что пользуетесь нашим сервисом!<br>
                    Желаем вам безопасных дорог и выгодных страховок! <br><br>
                    <span style="font-size: 24px;"></span> ОСАГО56.RU — ваш надёжный страховой партнёр <span style="font-size: 24px;"></span>
                </div>
                <button class="easter-egg-close"> Закрыть</button>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        createParticles();
        createPulseCircles();
        createStars();
        createContentSparkles();
        createContentBubbles();
        createFallingHearts();
        
        let particleInterval = setInterval(() => {
            if (!document.querySelector('.easter-egg-overlay')) {
                clearInterval(particleInterval);
                return;
            }
            const particle = document.createElement('div');
            particle.className = 'easter-particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = '100%';
            particle.style.width = (Math.random() * 8 + 2) + 'px';
            particle.style.height = (Math.random() * 8 + 2) + 'px';
            particle.style.animation = 'particleFloatEaster 3s ease-out forwards';
            document.querySelector('.easter-particles')?.appendChild(particle);
            setTimeout(() => particle.remove(), 3000);
        }, 500);
        
        for (let i = 0; i < 3; i++) {
            setTimeout(() => launchConfetti(), i * 800);
        }
        
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay || e.target.classList.contains('easter-egg-close')) {
                clearInterval(particleInterval);
                overlay.style.animation = 'fadeOutEaster 0.3s ease forwards';
                setTimeout(() => overlay.remove(), 300);
                easterEggActivated = false;
                currentIndex = 0;
            }
        });
    }
    
    document.addEventListener('keydown', (event) => {
        if (easterEggActivated) return;
        
        const key = event.code;
        
        if (key === konamiCode[currentIndex]) {
            currentIndex++;
            if (currentIndex === konamiCode.length) {
                showEasterEgg();
                currentIndex = 0;
            }
        } else {
            currentIndex = 0;
        }
    });
    
    console.log(' Пасхалка Konami Code активирована! Введите: ↑ ↑ ↓ ↓ ← → ← → B A');
})();









//счет чисел аним
function animateCounters() {
    const counters = document.querySelectorAll('.stat-number');
    
    counters.forEach(counter => {
       
        counter.classList.add('counting');
        
        const target = +counter.getAttribute('data-target');
        const duration = 2000; 
        const increment = target / (duration / 16); 
        
        let current = 0;
        
        const updateCount = () => {
            current += increment;
            
            if (current < target) {
                
                counter.innerText = Math.ceil(current);
                requestAnimationFrame(updateCount);
            } else {
                counter.innerText = target;
            }
        };
        
        updateCount();
    });
}

let countersAnimated = false;
const statsSection = document.querySelector('.stats-section');

if (statsSection) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            
            if (entry.isIntersecting && !countersAnimated) {
                animateCounters();
                countersAnimated = true; 
            }
        });
    }, { threshold: 0.3 }); 

    observer.observe(statsSection);
}

// ============================================================
//  ГЛОБАЛЬНЫЙ АНИМИРОВАННЫЙ ФОН (как на timeout.html)
// ============================================================
function initGlobalBackground() {
    if (document.querySelector('.global-bg')) return;

    const bg = document.createElement('div');
    bg.className = 'global-bg';
    bg.innerHTML = `
        <div class="bg-gradient"></div>
        <div class="bg-grid"></div>
        <div class="bg-particles"></div>
        <div class="bg-pulses"></div>
        <div class="bg-stars"></div>
    `;
    document.body.appendChild(bg);

    // частицы
    const pContainer = bg.querySelector('.bg-particles');
    for (let i = 0; i < 25; i++) {
        const p = document.createElement('div');
        p.className = 'bg-particle';
        p.style.left = Math.random() * 100 + '%';
        p.style.width = p.style.height = (4 + Math.random() * 10) + 'px';
        p.style.animationDelay = Math.random() * 20 + 's';
        p.style.animationDuration = (15 + Math.random() * 10) + 's';
        pContainer.appendChild(p);
    }

    // пульсирующие круги
    const cContainer = bg.querySelector('.bg-pulses');
    for (let i = 0; i < 4; i++) {
        const c = document.createElement('div');
        c.className = 'bg-pulse';
        c.style.left = (10 + Math.random() * 80) + '%';
        c.style.top = (10 + Math.random() * 80) + '%';
        c.style.width = c.style.height = (120 + Math.random() * 200) + 'px';
        c.style.animationDelay = (i * 2) + 's';
        cContainer.appendChild(c);
    }

    // звёзды
    const sContainer = bg.querySelector('.bg-stars');
    for (let i = 0; i < 40; i++) {
        const s = document.createElement('div');
        s.className = 'bg-star';
        s.style.left = Math.random() * 100 + '%';
        s.style.top = Math.random() * 100 + '%';
        s.style.animationDelay = Math.random() * 3 + 's';
        sContainer.appendChild(s);
    }
}

document.addEventListener('DOMContentLoaded', initGlobalBackground);
