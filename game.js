const balanceEl = document.getElementById("balance");
const rewardTotalEl = document.getElementById("rewardTotal");
const resultIcon = document.getElementById("resultIcon");
const resultName = document.getElementById("resultName");
const resultValue = document.getElementById("resultValue");
const statusText = document.getElementById("statusText");

const nextButton = document.getElementById("nextButton");
const collectButton = document.getElementById("collectButton");

const ROUND_COST = 10;

let balance = 1000;
let totalReward = 0;
let playing = false;

const rewards = [
    {
        icon: "🍌",
        name: "موز طلایی",
        chance: 10,
        reward: 10,
        text: "+10 SAMIR"
    },
    {
        icon: "👩‍🦰🍌",
        name: "جایزه ویژه",
        chance: 25,
        reward: 5,
        text: "+5 SAMIR"
    },
    {
        icon: "🟡",
        name: "آیتم معمولی",
        chance: 20,
        reward: 2,
        text: "+2 SAMIR"
    },
    {
        icon: "⭐",
        name: "ستاره شانس",
        chance: 30,
        reward: 15,
        text: "+15 SAMIR"
    },
    {
        icon: "💎",
        name: "الماس نادر",
        chance: 15,
        reward: 30,
        text: "+30 SAMIR"
    }
];

function updateBalance() {
    balanceEl.textContent = `${balance} SAMIR`;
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

function resetAnimation(element) {
    element.classList.remove("animate");
    void element.offsetWidth;
    element.classList.add("animate");
}

function resetGame() {
    // موجودی اصلی حفظ می‌شود
    // فقط جایزه جمع‌شده پاک می‌شود
    totalReward = 0;
    playing = false;

    updateBalance();

    rewardTotalEl.textContent = "0";
    resultIcon.textContent = "🎁";
    resultName.textContent = "شانس خود را امتحان کن";
    resultValue.textContent = "آماده بازی";
    statusText.textContent = "برای شروع NEXT را بزن";

    collectButton.disabled = true;
    nextButton.disabled = false;

    resetAnimation(resultIcon);
}

function gameOver() {
    playing = false;

    // جایزه‌ای که COLLECT نشده می‌سوزد
    totalReward = 0;
    rewardTotalEl.textContent = "0";

    resultIcon.textContent = "❌";
    resultName.textContent = "بازی تمام شد";
    resultValue.textContent = "جایزه از دست رفت";
    statusText.textContent = "شروع دوباره...";

    collectButton.disabled = true;
    nextButton.disabled = true;

    resetAnimation(resultIcon);

    setTimeout(() => {
        resetGame();
    }, 1800);
}

function playRound() {
    if (playing) return;

    // هر NEXT هزینه دارد
    if (balance < ROUND_COST) {
        gameOver();
        return;
    }

    // کسر هزینه از موجودی اصلی
    balance -= ROUND_COST;
    updateBalance();

    playing = true;

    nextButton.disabled = true;
    collectButton.disabled = true;

    statusText.textContent =
        `🎰 در حال چرخش... (-${ROUND_COST} SAMIR)`;

    resultName.textContent = "شانس خود را امتحان کن";
    resultValue.textContent = "•••";

    resultIcon.classList.remove("animate");

    let spins = 0;

    const spinTimer = setInterval(() => {
        const preview =
            rewards[Math.floor(Math.random() * rewards.length)];

        resultIcon.textContent = preview.icon;

        spins++;

        if (spins >= 10) {
            clearInterval(spinTimer);

            setTimeout(showResult, 250);
        }
    }, 90);
}

function showResult() {
    const item = randomReward();

    totalReward += item.reward;

    resultIcon.textContent = item.icon;
    resultName.textContent = item.name;
    resultValue.textContent = item.text;

    rewardTotalEl.textContent = totalReward;

    statusText.textContent =
        `🎉 ${item.name} — ${item.chance}%`;

    resetAnimation(resultIcon);
    resetAnimation(resultValue);

    collectButton.disabled = false;
    nextButton.disabled = false;

    playing = false;
}

function collect() {
    if (totalReward <= 0) return;

    // فقط هنگام COLLECT جایزه وارد موجودی اصلی می‌شود
    balance += totalReward;

    totalReward = 0;

    updateBalance();

    rewardTotalEl.textContent = "0";

    resultIcon.textContent = "💰";
    resultName.textContent = "جایزه دریافت شد";
    resultValue.textContent = "آماده بازی بعدی";
    statusText.textContent = "موجودی افزایش یافت";

    collectButton.disabled = true;

    resetAnimation(resultIcon);
}

nextButton.addEventListener("click", playRound);
collectButton.addEventListener("click", collect);

resetGame();
