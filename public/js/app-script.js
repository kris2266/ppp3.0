emailjs.init("n97GQtB-lnjo9zI_d");


document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('app-form');
    const generateBtn = document.getElementById('generate-btn');
    let isFormValid = false;

    function validatePhone(input) {
        let cleaned = input.value.replace(/\D/g, '');
        
        if (cleaned.length > 15) {
            cleaned = cleaned.slice(0, 15);
            input.value = cleaned;
        }
        
        if (cleaned.length === 0) {
            input.style.borderColor = '#ff0000';
            showCustomNotification('Ошибка!', 'Укажите номер телефона для связи.', 'error');
            return false;
        }
        
        if (cleaned.length < 10) {
            input.style.borderColor = '#ff0000';
            showCustomNotification('Ошибка!', 'Введите полный номер телефона (минимум 10 цифр).', 'error');
            return false;
        }
        
        input.style.borderColor = '#D36797';
        return true;
    }

    function formatPhone(input) {
        let cleaned = input.value.replace(/\D/g, '');
        
        if (cleaned.length > 15) {
            cleaned = cleaned.slice(0, 15);
        }
        
        let formatted = cleaned;
        if (cleaned.length > 0) {
            if (cleaned[0] === '7' || cleaned[0] === '8') {
                if (cleaned.length === 1) formatted = '+' + cleaned;
                else if (cleaned.length <= 4) formatted = '+' + cleaned;
                else if (cleaned.length <= 7) formatted = '+' + cleaned.slice(0, 1) + ' ' + cleaned.slice(1);
                else if (cleaned.length <= 9) formatted = '+' + cleaned.slice(0, 1) + ' ' + cleaned.slice(1, 4) + ' ' + cleaned.slice(4);
                else if (cleaned.length <= 11) formatted = '+' + cleaned.slice(0, 1) + ' ' + cleaned.slice(1, 4) + ' ' + cleaned.slice(4, 7) + '-' + cleaned.slice(7);
                else formatted = '+' + cleaned.slice(0, 1) + ' ' + cleaned.slice(1, 4) + ' ' + cleaned.slice(4, 7) + '-' + cleaned.slice(7, 9) + '-' + cleaned.slice(9, 11);
            } else {
                if (cleaned.length <= 3) formatted = cleaned;
                else if (cleaned.length <= 6) formatted = cleaned.slice(0, 3) + ' ' + cleaned.slice(3);
                else if (cleaned.length <= 9) formatted = cleaned.slice(0, 3) + ' ' + cleaned.slice(3, 6) + ' ' + cleaned.slice(6);
                else formatted = cleaned.slice(0, 3) + ' ' + cleaned.slice(3, 6) + ' ' + cleaned.slice(6, 9) + '-' + cleaned.slice(9);
            }
        }
        
        input.value = formatted;
    }

    function validateField(input, message) {
        if (!input.value.trim()) {
            input.style.borderColor = '#ff0000';
            showCustomNotification('Ошибка!', message, 'error');
            return false;
        }
        input.style.borderColor = '#D36797';
        return true;
    }

    function validateFIO(input) {
        let value = input.value.trim();
        
        if (!value) {
            input.style.borderColor = '#ff0000';
            showCustomNotification('Ошибка!', 'Пожалуйста, укажите ваше ФИО.', 'error');
            return false;
        }
        
        const regex = /^[a-zA-Zа-яА-ЯёЁ\s-]+$/;
        if (!regex.test(value)) {
            input.style.borderColor = '#ff0000';
            showCustomNotification('Ошибка!', 'ФИО должно содержать только буквы и пробелы.', 'error');
            return false;
        }
        
        if (value.length < 3) {
            input.style.borderColor = '#ff0000';
            showCustomNotification('Ошибка!', 'Введите корректное ФИО (минимум 3 символа).', 'error');
            return false;
        }
        
        input.style.borderColor = '#D36797';
        return true;
    }

    const phoneInput = document.getElementById('phone');
    
    phoneInput.addEventListener('input', function(e) {
        formatPhone(this);
    });
    
    phoneInput.addEventListener('keypress', function(e) {
        const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'];
        if (allowedKeys.includes(e.key)) return;
        
        if (!/^\d$/.test(e.key)) {
            e.preventDefault();
        }
    });

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const fio = document.getElementById('fio');
        const service = document.getElementById('service');
        const phone = document.getElementById('phone');
        const term = document.getElementById('term');
        const region = document.getElementById('region');

        let isValid = true;

        if (!validateFIO(fio)) isValid = false;
        if (!validateField(service, 'Выберите услугу из списка.')) isValid = false;
        if (!validatePhone(phone)) isValid = false;
        if (!validateField(term, 'Выберите срок страхования.')) isValid = false;
        if (!validateField(region, 'Укажите ваш регион.')) isValid = false;

        if (isValid) {
            isFormValid = true;
            generateBtn.classList.add('active');
            generateBtn.disabled = false;

            // ==== Сохранение заявки в базу (для личного кабинета) ====
            try {
                await window.OSAGO.addApplication({
                    fio: fio.value,
                    service: service.value,
                    phone: phone.value,
                    term: term.value,
                    region: region.value
                });
            } catch (err) {
                console.warn('Не удалось сохранить заявку в БД:', err.message);
            }

            emailjs.send("service_1grix68", "template_hgg4rdd", {
                fio: fio.value,
                service: service.value,
                phone: phone.value,
                term: term.value,
                region: region.value
            }).then(function(response) {
                console.log("Письмо отправлено!", response);
                showCustomNotification('Заявка принята!', 'Мы свяжемся с вами.', 'success');
            }).catch(function(error) {
                console.error("Ошибка EmailJS:", error);
                showCustomNotification('Ошибка!', 'Не удалось отправить заявку. Попробуйте позже.', 'error');
            });
        }
    });

    generateBtn.addEventListener('click', function() {
        if (!isFormValid) return;

        const fio = document.getElementById('fio').value;
        const service = document.getElementById('service').value;
        const phone = document.getElementById('phone').value;
        const term = document.getElementById('term').value;
        const region = document.getElementById('region').value;

        const content = `
ЗАЯВКА НА СТРАХОВАНИЕ

ФИО клиента: ${fio}
Выбранная услуга: ${service}
Номер телефона: ${phone}
Срок страхования: ${term}
Регион: ${region}

----------------------------------------
Спасибо за обращение в ОСАГО56.RU!
Мы свяжемся с вами в ближайшее время.
        `.trim();

        const blob = new Blob([content], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Заявка_${fio.replace(/\s+/g, '_')}.doc`;
        document.body.appendChild(a);
        a.click();
        
        setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        }, 100);
    });
}); 

//активность
let inactivityTimerApp;
let countdownIntervalApp;
let countdownValueApp = 10;
let isModalActiveApp = false;
const INACTIVITY_LIMIT_APP = 30000;

function resetInactivityTimerApp() {
    if (isModalActiveApp) return;
    
    clearTimeout(inactivityTimerApp);
    clearInterval(countdownIntervalApp);
    inactivityTimerApp = setTimeout(showInactivityModalApp, INACTIVITY_LIMIT_APP);
}

function showInactivityModalApp() {
    if (isModalActiveApp) return;
    
    const modal = document.getElementById('inactivity-modal');
    const countdownElement = document.getElementById('countdown');
    
    if (!modal) return;
    
    isModalActiveApp = true;
    modal.classList.add('active');
    countdownValueApp = 10;
    if (countdownElement) countdownElement.textContent = countdownValueApp;
    
    const timerElement = document.querySelector('.inactivity-timer');
    if (timerElement) timerElement.classList.remove('urgent');
    
    countdownIntervalApp = setInterval(() => {
        countdownValueApp--;
        if (countdownElement) countdownElement.textContent = countdownValueApp;
        
        if (countdownValueApp <= 3) {
            const timerElem = document.querySelector('.inactivity-timer');
            if (timerElem) timerElem.classList.add('urgent');
        }
        
        if (countdownValueApp <= 0) {
            clearInterval(countdownIntervalApp);
            window.location.href = 'timeout.html';
        }
    }, 1000);
}

window.confirmActivityApp = function() {
    const modal = document.getElementById('inactivity-modal');
    if (modal) modal.classList.remove('active');
    clearInterval(countdownIntervalApp);
    const timerElement = document.querySelector('.inactivity-timer');
    if (timerElement) timerElement.classList.remove('urgent');
    isModalActiveApp = false;
    resetInactivityTimerApp();
};

window.declineActivityApp = function() {
    clearInterval(countdownIntervalApp);
    window.location.href = 'timeout.html';
};

function handleUserActivityApp() {
    resetInactivityTimerApp();
}

document.addEventListener('mousemove', handleUserActivityApp);
document.addEventListener('keypress', handleUserActivityApp);
document.addEventListener('click', handleUserActivityApp);
document.addEventListener('scroll', handleUserActivityApp);
document.addEventListener('touchstart', handleUserActivityApp);

resetInactivityTimerApp();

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