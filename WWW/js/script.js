const game = document.getElementById('game');
const snowman = document.getElementById('snowman');
const fire = document.getElementById('fire');
const gift = document.getElementById('gift');
const scoreEl = document.getElementById('score');
const gameOverEl = document.getElementById('game-over');
const plusOneEl = document.getElementById('plus-one');
const soundToggleBtn = document.getElementById('sound-toggle');
const openGreetingBtn = document.getElementById('open-greeting');
const closeGreetingBtn = document.getElementById('close-greeting');
const greetingCardEl = document.getElementById('greeting-card');

const GREETING_GOAL = 5;
const STORAGE_KEY = 'ny_snowman_best_score';

let score = 0;
let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
let isGameOver = false;
let giftGrabbed = false;
let greetingUnlocked = false;
let soundEnabled = true;
let audioCtx = null;

let fireX = 0;
let giftX = 0;
let fireSpeed = 340;
let giftSpeed = 310;
let lastTime = performance.now();

function getAudioContext() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

function playTone(freq, duration, type = 'sine', gainValue = 0.08, slideToFreq = null) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
}

function playJumpSound() {
    playTone(260, 0.14, 'triangle', 0.08, 520);
}

function playGiftSound() {
    playTone(587.33, 0.1, 'sine', 0.09, 880);
    setTimeout(() => playTone(880, 0.14, 'sine', 0.08, 1174.66), 70);
}

function playGameOverSound() {
    playTone(240, 0.25, 'sawtooth', 0.07, 90);
}

function updateScoreboard() {
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    scoreEl.textContent = `Счёт: ${score} | Рекорд: ${bestScore}`;
    openGreetingBtn.textContent = greetingUnlocked
        ? 'Открыть открытку'
        : `Открытка (${Math.min(score, GREETING_GOAL)}/${GREETING_GOAL})`;

    if (!greetingUnlocked && score >= GREETING_GOAL) {
        greetingUnlocked = true;
        greetingCardEl.classList.remove('hidden');
        openGreetingBtn.textContent = 'Открыть открытку';
    }
}

function respawnFire() {
    const fieldWidth = game.clientWidth;
    fireX = fieldWidth + 40 + Math.random() * 240;
    fire.style.left = `${fireX}px`;
}

function respawnGift() {
    const fieldWidth = game.clientWidth;
    gift.classList.remove('collected');
    giftGrabbed = false;
    giftX = fieldWidth + 160 + Math.random() * 340;
    gift.style.left = `${giftX}px`;
}

function resetGame() {
    score = 0;
    isGameOver = false;
    fireSpeed = 340;
    giftSpeed = 310;
    game.classList.remove('paused');
    gameOverEl.classList.add('hidden');
    snowman.classList.remove('jump');
    updateScoreboard();
    respawnFire();
    respawnGift();
    lastTime = performance.now();
}

function triggerJump() {
    if (!snowman.classList.contains('jump')) {
        snowman.classList.add('jump');
        playJumpSound();
    }
}

function handleAction() {
    if (isGameOver) {
        resetGame();
        return;
    }
    triggerJump();
}

snowman.addEventListener('animationend', () => {
    snowman.classList.remove('jump');
});

document.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'ArrowUp') {
        event.preventDefault();
        handleAction();
    } else if (event.code === 'Enter' && isGameOver) {
        event.preventDefault();
        resetGame();
    }
});

game.addEventListener('click', handleAction);

soundToggleBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    soundEnabled = !soundEnabled;
    soundToggleBtn.textContent = soundEnabled ? 'Звук: вкл' : 'Звук: выкл';
    if (soundEnabled) {
        playTone(660, 0.08, 'sine', 0.06);
    }
});

openGreetingBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    greetingCardEl.classList.toggle('hidden');
});

closeGreetingBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    greetingCardEl.classList.add('hidden');
});

function isColliding(a, b) {
    const r1 = a.getBoundingClientRect();
    const r2 = b.getBoundingClientRect();

    const aLeft = r1.left + 8;
    const aRight = r1.right - 8;
    const aTop = r1.top + 6;
    const aBottom = r1.bottom - 6;

    const bLeft = r2.left + 6;
    const bRight = r2.right - 6;
    const bTop = r2.top + 6;
    const bBottom = r2.bottom - 6;

    return aLeft < bRight && aRight > bLeft && aTop < bBottom && aBottom > bTop;
}

function showPlusOne() {
    plusOneEl.classList.remove('hidden');
    plusOneEl.style.animation = 'none';
    void plusOneEl.offsetWidth;
    plusOneEl.style.animation = 'floatUp 0.65s ease-out forwards';
    setTimeout(() => {
        plusOneEl.classList.add('hidden');
    }, 650);
}

function gameLoop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!isGameOver) {
        const speedMultiplier = 1 + Math.min(score * 0.04, 0.9);
        fireX -= fireSpeed * speedMultiplier * dt;
        giftX -= giftSpeed * speedMultiplier * dt;

        if (Math.abs(fireX - giftX) < 75) {
            giftX += 90;
        }

        if (fireX < -45) {
            respawnFire();
        } else {
            fire.style.left = `${fireX}px`;
        }

        if (giftX < -45) {
            respawnGift();
        } else {
            gift.style.left = `${giftX}px`;
        }

        if (isColliding(snowman, fire)) {
            isGameOver = true;
            game.classList.add('paused');
            gameOverEl.classList.remove('hidden');
            playGameOverSound();
        }

        if (!giftGrabbed && isColliding(snowman, gift)) {
            giftGrabbed = true;
            gift.classList.add('collected');
            score++;
            updateScoreboard();
            showPlusOne();
            playGiftSound();
        }
    }

    requestAnimationFrame(gameLoop);
}

function createSnowflake() {
    const snowflake = document.createElement('div');
    snowflake.classList.add('snowflake');

    const symbols = ['❄', '❅', '❆', '•'];
    snowflake.innerText = symbols[Math.floor(Math.random() * symbols.length)];
    snowflake.style.left = Math.random() * 100 + 'vw';
    snowflake.style.fontSize = (Math.random() * 15 + 10) + 'px';
    snowflake.style.opacity = Math.random() * 0.6 + 0.4;

    const duration = Math.random() * 5 + 3;
    snowflake.style.animationDuration = duration + 's';

    document.body.appendChild(snowflake);

    setTimeout(() => {
        snowflake.remove();
    }, duration * 1000);
}

updateScoreboard();
respawnFire();
respawnGift();
setInterval(createSnowflake, 150);
requestAnimationFrame(gameLoop);
