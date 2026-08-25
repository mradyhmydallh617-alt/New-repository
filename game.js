const balanceEl = document.getElementById("balance");
const multiplierEl = document.getElementById("multiplier");
const rewardIcon = document.getElementById("rewardIcon");
const rewardText = document.getElementById("rewardText");
const rewardAmount = document.getElementById("rewardAmount");

const nextButton = document.getElementById("nextButton");
const collectButton = document.getElementById("collectButton");

let balance = 1000;
let totalReward = 0;
let multiplier = 1;

const rewards = [
    {
        icon: "🍌",
        text: "موز",
        chance: 10,
        reward: 10
    },
    {
        icon: "🟡",
        text: "آیتم ویژه",
        chance: 15,
        reward: 5
    },
    {
        icon: "👩‍🦰🍌",
        text: "جایزه ویژه",
        chance: 25,
        reward: 25
    },
    {
        icon: "⭐",
        text: "ستاره",
        chance: 30,
        reward: 15
    },
    {
        icon: "💎",
        text: "الماس نادر",
        chance: 20,
        reward: 30
    }
];

function randomReward() {

    const roll = Math.random() * 100;

    let total = 0;

    for (const item of rewards) {

        total += item.chance;

        if (roll <= total) {
            return item;
        }
    }

    return rewards[0];
}

function nextRound() {

    const item = randomReward();

    totalReward += item.reward;

    multiplier += item.reward / 100;

    rewardIcon.classList.remove("pop", "reward-win");
    rewardAmount.classList.remove("reward-value");

    void rewardIcon.offsetWidth;
    void rewardAmount.offsetWidth;

    rewardIcon.textContent = item.icon;

    rewardIcon.classList.add("pop", "reward-win");
    rewardAmount.classList.add("reward-value");

    rewardText.textContent =
        `${item.text}  +${item.reward}%`;

    rewardAmount.textContent =
        totalReward;

    multiplierEl.textContent =
        `x${multiplier.toFixed(2)}`;

    collectButton.disabled = false;
}

function collect() {

    balance += totalReward;

    balanceEl.textContent =
        `${balance} SAMIR`;

    totalReward = 0;

    rewardAmount.textContent = "0";

    rewardText.textContent =
        "جایزه دریافت شد";

    collectButton.disabled = true;
}

nextButton.addEventListener("click", nextRound);

collectButton.addEventListener("click", collect);
