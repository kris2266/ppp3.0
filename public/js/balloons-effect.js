
(function(global) {
    'use strict';

    const DEFAULTS = {
        balloonCount: 8,
        interval: 12000,
        colors: [
            '#FF69B4', '#FF1493', '#9E2A58', '#D36797',
            '#FFC0CB', '#FFB6C1', '#FF85B3', '#FFA6C9',
            '#FF6EB4', '#FF4081'
        ],
        autoStart: true
    };

    class BalloonsEffect {
        constructor(selector, options = {}) {
            this.container = typeof selector === 'string' ? document.querySelector(selector) : selector;
            if (!this.container) {
                console.warn('[BalloonsEffect] Контейнер не найден:', selector);
                return;
            }

            this.options = { ...DEFAULTS, ...options };
            this.isRunning = false;
            this.balloons = [];
            this.intervalId = null;
            this._hoverHandler = null;

            this._injectStyles();

            if (this.options.autoStart) {
                this.start();
            }
        }

        start() {
            if (this.isRunning) return this;
            
            this.isRunning = true;
            
            if (getComputedStyle(this.container).position === 'static') {
                this.container.style.position = 'relative';
            }
            this.container.style.overflow = 'visible';

            setTimeout(() => this._launchWave(), 500);

            this.intervalId = setInterval(() => {
                if (this.isRunning) this._launchWave();
            }, this.options.interval);

            this._hoverHandler = () => { if (this.isRunning) this._launchWave(); };
            this.container.addEventListener('mouseenter', this._hoverHandler);

            return this;
        }

        stop() {
            this.isRunning = false;
            if (this.intervalId) {
                clearInterval(this.intervalId);
                this.intervalId = null;
            }
            if (this._hoverHandler) {
                this.container.removeEventListener('mouseenter', this._hoverHandler);
                this._hoverHandler = null;
            }
            this._removeAllBalloons();
            return this;
        }

        launch() {
            if (this.isRunning) {
                this._launchWave();
            }
            return this;
        }

        update(options) {
            this.options = { ...this.options, ...options };
            return this;
        }

        destroy() {
            this.stop();
            this.balloons = [];
            this.container = null;
            return null;
        }

        _launchWave() {
            if (!this.isRunning || !this.container) return;

            const count = 3 + Math.floor(Math.random() * 4);
            
            for (let i = 0; i < count; i++) {
                setTimeout(() => {
                    if (!this.isRunning || !this.container) return;
                    const balloon = this._createBalloon();
                    this.container.appendChild(balloon);
                    this.balloons.push(balloon);

                    setTimeout(() => {
                        const idx = this.balloons.indexOf(balloon);
                        if (idx > -1) this.balloons.splice(idx, 1);
                        if (balloon.parentElement) balloon.remove();
                    }, 8000);
                }, i * 200);
            }
        }

        _createBalloon() {
            const balloon = document.createElement('div');
            balloon.className = 'balloon-lib';
            
            const color = this.options.colors[
                Math.floor(Math.random() * this.options.colors.length)
            ];
            const size = 35 + Math.random() * 25;
            const leftPos = Math.random() * 100;
            const duration = 4 + Math.random() * 4;
            const rotate = -15 + Math.random() * 30;
            const delay = Math.random() * 2;

            balloon.style.cssText = `
                position: absolute;
                bottom: -80px;
                left: ${leftPos}%;
                width: ${size}px;
                height: ${Math.round(size * 1.1)}px;
                background: ${color};
                border-radius: 50%;
                cursor: pointer;
                z-index: 1000;
                animation: balloonFloatLib ${duration}s ease-out ${delay}s forwards;
                box-shadow: inset -5px -5px 10px rgba(0,0,0,0.1), 0 5px 15px rgba(0,0,0,0.2);
                transform: rotate(${rotate}deg);
                transition: transform 0.3s;
            `;

            const string = document.createElement('div');
            string.style.cssText = `
                position: absolute;
                bottom: -15px;
                left: 50%;
                width: 2px;
                height: 25px;
                background: linear-gradient(135deg, #8B7355, #C4A882);
                transform: translateX(-50%);
                border-radius: 1px;
            `;

            const knot = document.createElement('div');
            knot.style.cssText = `
                position: absolute;
                bottom: -8px;
                left: 50%;
                width: 5px;
                height: 5px;
                background: #8B7355;
                border-radius: 50%;
                transform: translateX(-50%);
            `;

            const highlight = document.createElement('div');
            highlight.style.cssText = `
                position: absolute;
                top: 15%;
                left: 20%;
                width: 25%;
                height: 25%;
                background: radial-gradient(circle, rgba(255,255,255,0.7), rgba(255,255,255,0));
                border-radius: 50%;
                pointer-events: none;
            `;

            balloon.appendChild(string);
            balloon.appendChild(knot);
            balloon.appendChild(highlight);

            balloon.addEventListener('mouseenter', () => {
                balloon.style.transform = `rotate(${rotate}deg) scale(1.1)`;
            });
            
            balloon.addEventListener('mouseleave', () => {
                balloon.style.transform = `rotate(${rotate}deg) scale(1)`;
            });

            balloon.addEventListener('click', (e) => {
                e.stopPropagation();
                this._popBalloon(balloon);
            });

            return balloon;
        }

        _popBalloon(balloon) {
            balloon.style.animation = 'balloonPopLib 0.2s ease-out forwards';

            const rect = balloon.getBoundingClientRect();
            
            for (let i = 0; i < 6; i++) {
                const fragment = document.createElement('div');
                fragment.style.cssText = `
                    position: fixed;
                    left: ${rect.left + rect.width / 2}px;
                    top: ${rect.top + rect.height / 2}px;
                    width: ${5 + Math.random() * 8}px;
                    height: ${5 + Math.random() * 8}px;
                    background: ${balloon.style.background};
                    border-radius: 50%;
                    pointer-events: none;
                    z-index: 10000;
                    animation: fragmentFlyLib ${0.5 + Math.random() * 0.5}s ease-out forwards;
                `;
                document.body.appendChild(fragment);
                setTimeout(() => fragment.remove(), 500);
            }

            setTimeout(() => {
                if (balloon.parentElement) balloon.remove();
                const idx = this.balloons.indexOf(balloon);
                if (idx > -1) this.balloons.splice(idx, 1);
            }, 200);
        }

        _removeAllBalloons() {
            this.balloons.forEach(b => {
                if (b.parentElement) b.remove();
            });
            this.balloons = [];
        }

        _injectStyles() {
            if (document.getElementById('balloon-lib-styles')) return;

            const style = document.createElement('style');
            style.id = 'balloon-lib-styles';
            style.textContent = `
                @keyframes balloonFloatLib {
                    0% {
                        bottom: -80px;
                        opacity: 0;
                        transform: rotate(0deg) scale(0.5);
                    }
                    10% {
                        opacity: 1;
                        transform: rotate(5deg) scale(1);
                    }
                    100% {
                        bottom: 110%;
                        opacity: 0.8;
                        transform: rotate(15deg) scale(1.1);
                    }
                }

                @keyframes balloonPopLib {
                    0% { transform: scale(1); opacity: 1; }
                    100% { transform: scale(0); opacity: 0; }
                }

                @keyframes fragmentFlyLib {
                    0% {
                        transform: translate(0, 0) scale(1);
                        opacity: 1;
                    }
                    100% {
                        transform: translate(${Math.random() * 100 - 50}px, ${Math.random() * 100 - 50}px) scale(0);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    }

    global.BalloonsEffect = BalloonsEffect;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            global.balloonsLibraryReady = true;
        });
    } else {
        global.balloonsLibraryReady = true;
    }

})(window);

if (typeof jQuery !== 'undefined') {
    jQuery.fn.balloons = function(options) {
        return this.each(function() {
            if (!this._balloonsInstance) {
                this._balloonsInstance = new BalloonsEffect(this, options);
            }
        });
    };
}







document.addEventListener('DOMContentLoaded', function() {
    const promoBox = document.querySelector('.promo-box');
    if (promoBox) {
        const balloons = new BalloonsEffect('.promo-box', {
            interval: 12000,
            colors: ['#FF69B4', '#FF1493', '#9E2A58', '#D36797', '#FFC0CB', '#FFB6C1', '#FF85B3', '#FFA6C9', '#FF6EB4', '#FF4081']
        });
        window.balloonsEffect = balloons;
        const checkTimerComplete = setInterval(() => {
            const timerElement = document.getElementById('countdown-timer');
            if (timerElement && timerElement.innerHTML.includes('АКЦИЯ ЗАВЕРШЕНА')) {
                balloons.stop();
                clearInterval(checkTimerComplete);
            }
        }, 1000);
    }
});