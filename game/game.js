const multipliers = [0.5, 1, 1.5, 2, 3, 5, 8, 12];

let level = 0;
let bet = 10;
let balance = 1000;
let active = false;

const player = document.getElementById("player");
const multiplierEl = document.getElementById("multiplier");
const valueEl = document.getElementById("value");
const balanceEl = document.getElementById("balance");

const startButton = document.getElementById("startButton");
const collectButton = document.getElementById("collectButton");
const nextButton = document.getElementById("nextButton");

function updateScreen() {
    const multiplier = multipliers[level];
    const value = Math.floor(bet * multiplier);

    multiplierEl.textContent = `x${multiplier}`;
    valueEl.textContent = value;
    balanceEl.textContent = balance;

    document.querySelectorAll(".step").forEach(step => {
        step.classList.remove("active");
    });

    const currentStep = document.querySelector(`.step-${level + 1}`);

    if (currentStep) {
        currentStep.classList.add("active");
    }

    const bottom = 12 + level * 10;

    player.style.bottom = `${bottom}%`;
}

function startGame() {
    if (active) return;

    if (balance < bet) {
        alert("موجودی کافی نیست.");
        return;
    }

    balance -= bet;
    level = 0;
    active = true;

    startButton.disabled = true;
    collectButton.disabled = false;
    nextButton.disabled = false;

    updateScreen();
}

function nextLevel() {
    if (!active) return;

    if (level >= multipliers.length - 1) {
        collect();
        return;
    }

    level++;

    // حرکت واقعی کاراکتر بین پله‌ها
    const playerStep = Math.min(level, 7);
    player.style.bottom = `${18 + playerStep * 11}%`;

    // حرکت نرم محیط بازی به سمت بالا
    const climbArea = document.getElementById("climbArea");
    climbArea.style.setProperty(
        "--camera-shift",
        `${Math.max(0, (level - 1) * 7)}px`
    );

    // آشکار شدن تدریجی تصویر
    for (let i = 1; i <= 6; i++) {
        climbArea.classList.remove(`reveal-${i}`);
    }

    climbArea.classList.remove("reveal-final");

    if (level >= multipliers.length - 1) {
        climbArea.classList.add("reveal-final");
    } else {
        const revealLevel = Math.min(
            6,
            Math.ceil(level * 6 / (multipliers.length - 1))
        );

        if (revealLevel > 0) {
            climbArea.classList.add(`reveal-${revealLevel}`);
        }
    }

    // انیمیشن حرکت کاراکتر
    player.classList.add("climbing");

    setTimeout(() => {
        player.classList.remove("climbing");
    }, 300);

    updateScreen();
}

function collect() {
    if (!active) return;

    const reward = Math.floor(
        bet * multipliers[level]
    );

    balance += reward;
    active = false;

    startButton.disabled = false;
    collectButton.disabled = true;
    nextButton.disabled = true;

    alert(`💰 دریافت شد: ${reward} GAME`);

    level = 0;
    updateScreen();
}

startButton.addEventListener("click", startGame);
collectButton.addEventListener("click", collect);

/*
    فعلاً برای تست:
    بعد از START، بازی خودش هر 1.5 ثانیه
    یک پله بالا می‌رود.
*/


updateScreen();


nextButton.addEventListener("click", () => {
    if (!active) return;
    nextLevel();
});
