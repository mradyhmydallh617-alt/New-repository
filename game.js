const balanceEl = document.getElementById("balance");
const multiplierEl = document.getElementById("multiplier");

const rewardIcon = document.getElementById("rewardIcon");
const rewardText = document.getElementById("rewardText");
const rewardAmount = document.getElementById("rewardAmount");

const roundCostReport = document.getElementById("roundCostReport");
const roundRewardReport = document.getElementById("roundRewardReport");
const pendingRewardReport = document.getElementById("pendingRewardReport");
const balanceReport = document.getElementById("balanceReport");
const statusText = document.getElementById("statusText");

const nextButton = document.getElementById("nextButton");
const collectButton = document.getElementById("collectButton");

const ROUND_COST = 10;

let balance = 1000;
let totalReward = 0;
let lastReward = 0;
let multiplier = 1;
let playing = false;

const rewards = [
    {
        icon: "🍌",
        name: "موز طلایی",
        chance: 10,
        reward: 10
    },
    {
        icon: "👩‍🦰🍌",
        name: "جایزه ویژه",
        chance: 25,
        reward: 5
    },
    {
        icon: "🟡",
        name: "آیتم معمولی",
        chance: 20,
        reward: 2
    },
    {
        icon: "⭐",
        name: "ستاره شانس",
        chance: 30,
        reward: 15
    },
    {
        icon: "💎",
        name: "الماس نادر",
        chance: 15,
        reward: 30
    }
];

function updateUI() {
    balanceEl.textContent = `${balance} SAMIR`;

    if (balanceReport) {
        balanceReport.textContent = `${balance} SAMIR`;
    }

    if (roundCostReport) {
        roundCostReport.textContent = `${ROUND_COST} SAMIR`;
    }

    if (pendingRewardReport) {
        pendingRewardReport.textContent = `${totalReward} SAMIR`;
    }

    if (rewardAmount) {
        rewardAmount.textContent = totalReward;
    }

    if (multiplierEl) {
        multiplierEl.textContent = `x${multiplier.toFixed(2)}`;
    }
}

function randomReward() {
    const roll = Math.random() * 100;
    let total = 0;

    for (const item of rewards) {
        total += item.chance;

        if (roll < total) {
            return item;
        }
    }

    return rewards[rewards.length - 1];
}

function animate(element) {
    if (!element) return;

    element.classList.remove("animate");

    void element.offsetWidth;

    element.classList.add("animate");
}

function resetGame() {
    playing = false;
    totalReward = 0;
    lastReward = 0;
    multiplier = 1;

    rewardIcon.textContent = "🎁";
    rewardText.textContent = "برای شروع آماده‌ای؟";
    rewardAmount.textContent = "0";

    if (roundRewardReport) {
        roundRewardReport.textContent = "0 SAMIR";
    }

    if (statusText) {
        statusText.textContent = "برای شروع NEXT را بزن";
    }

    nextButton.disabled = false;
    collectButton.disabled = true;

    updateUI();

    animate(rewardIcon);
}

function gameOver() {
    playing = false;

    // تمام جایزه‌هایی که COLLECT نشده‌اند می‌سوزند.
    totalReward = 0;
    lastReward = 0;

    rewardIcon.textContent = "❌";
    rewardText.textContent = "بازی تمام شد";
    rewardAmount.textContent = "0";

    if (roundRewardReport) {
        roundRewardReport.textContent = "0 SAMIR";
    }

    if (statusText) {
        statusText.textContent =
            "❌ جایزه برداشت‌نشده از دست رفت";
    }

    nextButton.disabled = true;
    collectButton.disabled = true;

    updateUI();

    animate(rewardIcon);

    setTimeout(() => {
        resetGame();
    }, 1800);
}

function playRound() {
    // اگر همین الان چرخش در حال اجراست، کلیک اضافی نادیده گرفته شود.
    if (playing) {
        return;
    }

    // اگر موجودی برای یک دور دیگر کافی نیست،
    // جایزه‌های برداشت‌نشده می‌سوزند.
    if (balance < ROUND_COST) {
        gameOver();
        return;
    }

    // هزینه همین دور از موجودی اصلی کم می‌شود.
    balance -= ROUND_COST;

    playing = true;

    nextButton.disabled = true;
    collectButton.disabled = true;

    lastReward = 0;

    updateUI();

    rewardIcon.textContent = "🎰";
    rewardText.textContent =
        `در حال چرخش... -${ROUND_COST} SAMIR`;

    if (roundRewardReport) {
        roundRewardReport.textContent = "در حال چرخش...";
    }

    if (statusText) {
        statusText.textContent =
            `🎰 هزینه این دور: ${ROUND_COST} SAMIR`;
    }

    let spins = 0;

    const spinTimer = setInterval(() => {
        const preview =
            rewards[Math.floor(Math.random() * rewards.length)];

        rewardIcon.textContent = preview.icon;

        spins++;

        if (spins >= 10) {
            clearInterval(spinTimer);

            setTimeout(showResult, 250);
        }
    }, 90);
}

function showResult() {
    const item = randomReward();

    // جایزه این دور به جایزه‌های برداشت‌نشده اضافه می‌شود.
    lastReward = item.reward;
    totalReward += item.reward;

    multiplier += item.reward / 100;

    rewardIcon.textContent = item.icon;

    rewardText.textContent =
        `${item.name}  +${item.reward} SAMIR`;

    rewardAmount.textContent = totalReward;

    if (roundRewardReport) {
        roundRewardReport.textContent =
            `+${item.reward} SAMIR`;
    }

    if (statusText) {
        statusText.textContent =
            `🎉 ${item.name} — +${item.reward} SAMIR`;
    }

    playing = false;

    // بعد از پایان چرخش دوباره می‌توان NEXT زد.
    nextButton.disabled = false;

    // تا وقتی جایزه‌ای برای برداشت وجود دارد، COLLECT فعال است.
    collectButton.disabled = totalReward <= 0;

    updateUI();

    animate(rewardIcon);
    animate(rewardAmount);
}

function collect() {
    if (playing) {
        return;
    }

    if (totalReward <= 0) {
        return;
    }

    const collected = totalReward;

    // کل جایزه وارد موجودی اصلی می‌شود.
    balance += collected;

    // جایزه برداشت‌شده دیگر در ریسک نیست.
    totalReward = 0;
    lastReward = 0;
    multiplier = 1;

    rewardIcon.textContent = "💰";
    rewardText.textContent = "جایزه دریافت شد";
    rewardAmount.textContent = "0";

    if (roundRewardReport) {
        roundRewardReport.textContent =
            `+${collected} SAMIR`;
    }

    if (statusText) {
        statusText.textContent =
            `💰 ${collected} SAMIR به موجودی اضافه شد`;
    }

    collectButton.disabled = true;
    nextButton.disabled = false;

    updateUI();

    animate(rewardIcon);
}

nextButton.addEventListener("click", playRound);
collectButton.addEventListener("click", collect);

resetGame();
