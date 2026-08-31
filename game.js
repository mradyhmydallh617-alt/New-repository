
// ---------- TELEGRAM USER ----------
const telegramWebApp =
  window.Telegram && window.Telegram.WebApp
    ? window.Telegram.WebApp
    : null;

if (telegramWebApp) {
  telegramWebApp.ready();
  telegramWebApp.expand();
}

const telegramUserId =
  telegramWebApp &&
  telegramWebApp.initDataUnsafe &&
  telegramWebApp.initDataUnsafe.user
    ? String(telegramWebApp.initDataUnsafe.user.id)
    : null;

const API_BASE = "";

async function syncServerBalance() {
  if (!telegramUserId) {
    console.log("[SAMIR] No Telegram user — local balance mode");
    return;
  }

  try {
    const response = await fetch(
      API_BASE + "/api/balance",
      {
        method: "GET",
        headers: {
          "X-Telegram-Init-Data":
            telegramWebApp.initData
        }
      }
    );

    if (!response.ok) {
      throw new Error("balance request failed");
    }

    const data = await response.json();

    if (!data.ok) {
      throw new Error(data.error || "balance sync failed");
    }

    balance = Number(data.points);
    samirBalance = Number(data.samir);

    if (!Number.isFinite(balance)) balance = 0;
    if (!Number.isFinite(samirBalance)) samirBalance = 0;

    localStorage.setItem("samir_balance", balance);
    localStorage.setItem("samir_token_balance", samirBalance);

    update();

    console.log(
      "[SAMIR] Server balance:",
      balance,
      "POINTS /",
      samirBalance,
      "SAMIR"
    );
  } catch (error) {
    console.error("[SAMIR] Balance sync error:", error);
  }
}



syncServerBalance();

console.log(
  "[SAMIR] Telegram User ID:",
  telegramUserId || "NOT_IN_TELEGRAM"
);

const ladder = document.getElementById("ladder");
const balanceEl = document.getElementById("balance");
const samirBalanceEl = document.getElementById("samirBalance");
const rewardEl = document.getElementById("reward");
const stepEl = document.getElementById("step");
const pendingEl = document.getElementById("pending");
const statusEl = document.getElementById("status");
const topMultiplier = document.getElementById("topMultiplier");
const costs = document.getElementById("costs");
const amountToggle =
  document.getElementById("amountToggle");


const start = document.getElementById("start");
const cash = document.getElementById("cash");
const cashSmall = document.getElementById("cashSmall");

const spin = document.getElementById("spin");
const bottomSpin = document.getElementById("bottomSpin");

const reel = document.getElementById("reel");
const wheelText = document.getElementById("wheelText");

const bananaCells = document.getElementById("bananaCells");
const evaCells = document.getElementById("evaCells");

const COSTS = [100, 200, 300, 400, 500, 1000, 5000];

const levels = [];

for (let i = 0; i < 120; i++) {

  const progress = i / 119;

  let multiplier;

  if (i === 0) {
    multiplier = 0.5;
  } else if (i === 119) {
    multiplier = 750;
  } else {
    multiplier =
      0.5 +
      Math.pow(progress, 2.15) * 749.5;
  }

  levels.push(
    Number(multiplier.toFixed(2))
  );
}

const symbols = [
  {
    icon: "🟢",
    name: "قرص سبز",
    weight: 55,
    steps: 1
  },
  {
    icon: "🍌",
    name: "موز",
    weight: 25,
    steps: 1
  },
  {
    icon: "👩",
    name: "Eva",
    weight: 14,
    steps: 2
  },
  {
    icon: "🔥",
    name: "سوخت",
    weight: 25,
    steps: 0
  }
];

let balance = Number(
  localStorage.getItem("samir_balance")
);

if (!Number.isFinite(balance)) {
  balance = 1000;
}

let samirBalance = Number(
  localStorage.getItem("samir_token_balance")
);

if (!Number.isFinite(samirBalance)) {
  samirBalance = 1000;
}

let step = 0;
let reward = 0;

let selectedCost = 100;
let gameCost = null;

let playing = false;
let spinning = false;
let autoPlaying = false;
let autoTimer = null;
let lastSymbolIndex = -1;
let sameSymbolCount = 0;

let bananaCharge =
  Number(localStorage.getItem("samir_banana")) || 0;

let evaCharge =
  Number(localStorage.getItem("samir_eva")) || 0;

const STEP_HEIGHT = 21;
const CAMERA_START_STEP = 7;
const LADDER_VISIBLE_STEPS = 16;

function fmt(n) {
  return Math.floor(n).toLocaleString("en-US");
}

function saveData() {

  localStorage.setItem(
    "samir_balance",
    balance
  );

  localStorage.setItem(
    "samir_token_balance",
    samirBalance
  );

  localStorage.setItem(
    "samir_banana",
    bananaCharge
  );

  localStorage.setItem(
    "samir_eva",
    evaCharge
  );
}

function calculateStepReward(index) {

  if (gameCost === null) {
    return 0;
  }

  return Math.floor(
    gameCost * levels[index]
  );
}

if (amountToggle && costs) {
  amountToggle.addEventListener("click", () => {
    costs.classList.toggle("amount-hidden");
  });
}

function renderCosts() {

  if (!costs) return;

  costs.innerHTML = "";

  COSTS.forEach(cost => {

    const button =
      document.createElement("button");

    button.className =
      "costBtn" +
      (
        cost === selectedCost
          ? " active"
          : ""
      );

    button.textContent =
      fmt(cost);

    button.disabled =
      gameCost !== null ||
      playing ||
      spinning ||
      autoPlaying;

    button.onclick = () => {

      if (
        gameCost !== null ||
        playing ||
        spinning ||
        autoPlaying
      ) {
        return;
      }

      selectedCost = cost;

      renderCosts();

      if (statusEl) {
        statusEl.textContent =
          "مبلغ بازی: " +
          fmt(cost) +
          " POINTS";
      }
    };

    costs.appendChild(button);
  });
}

function lockGameCost() {

  if (gameCost !== null) {
    return;
  }

  gameCost = selectedCost;

  renderCosts();
}

function unlockGameCost() {

  gameCost = null;

  renderCosts();
}

function renderCharges() {

  if (bananaCells) {

    bananaCells.innerHTML = "";

    for (let i = 0; i < 7; i++) {

      const cell =
        document.createElement("span");

      if (i < bananaCharge) {
        cell.className = "filled";
      }

      bananaCells.appendChild(cell);
    }
  }

  if (evaCells) {

    evaCells.innerHTML = "";

    for (let i = 0; i < 7; i++) {

      const cell =
        document.createElement("span");

      if (i < evaCharge) {
        cell.className = "filled";
      }

      evaCells.appendChild(cell);
    }
  }
}

function addBananaCharge() {

  bananaCharge++;

  if (bananaCharge >= 7) {

    bananaCharge = 0;

    step = Math.min(
      levels.length,
      step + 4
    );

    for (
      let i = Math.max(0, step - 4);
      i < step;
      i++
    ) {
      reward += calculateStepReward(i);
    }

    if (statusEl) {
      statusEl.textContent =
        "🍌 BONUS! +4 STEPS";
    }
  }
  renderCharges();
}

function addEvaCharge() {

  evaCharge++;

  if (evaCharge >= 7) {

    evaCharge = 0;

    step = Math.min(
      levels.length,
      step + 4
    );

    for (
      let i = Math.max(0, step - 4);
      i < step;
      i++
    ) {
      reward += calculateStepReward(i);
    }

    if (statusEl) {
      statusEl.textContent =
        "👩 BONUS! +4 STEPS";
    }
  }
  renderCharges();
}

function updateMysteryImage() {

  const mystery =
    document.getElementById(
      "mysteryImage"
    );

  if (!mystery) return;

  const maxStep =
    levels.length;

  const revealStart =
    maxStep - 12;

  let opacity = 0;

  if (step >= revealStart) {

    opacity =
      (
        step - revealStart + 1
      ) / 13;
  }

  opacity =
    Math.max(
      0,
      Math.min(
        1,
        opacity
      )
    );

  mystery.style.opacity =
    opacity.toFixed(2);

  mystery.style.filter =
    "blur(" +
    (
      (1 - opacity) * 7
    ).toFixed(1) +
    "px)";

  mystery.style.transform =
    "translateX(-50%) scale(" +
    (
      0.92 +
      opacity * 0.08
    ).toFixed(3) +
    ")";

  if (step >= maxStep) {
    mystery.classList.add(
      "mystery-revealed"
    );
  } else {
    mystery.classList.remove(
      "mystery-revealed"
    );
  }
}

function renderLadder() {

  if (!ladder) {
    return;
  }

  ladder.innerHTML = "";

  levels.forEach(
    (multiplier, index) => {

      const levelNumber =
        index + 1;

      const el =
        document.createElement("div");

      el.className =
        "step" +
        (
          levelNumber === step
            ? " active"
            : ""
        );

      el.dataset.level =
        levelNumber;

      el.style.setProperty(
        "--step-hue",
        (
          index * 43
        ) % 360
      );

      el.innerHTML =
        "<span class='stepNumber'>" +
        levelNumber +
        "</span>" +
        "<b>X" +
        multiplier +
        "</b>";

      ladder.appendChild(el);
    }
  );

  const mystery =
    document.createElement("div");

  mystery.id =
    "mysteryImage";

  mystery.className =
    "mysteryImage";

  mystery.innerHTML =
    '<img src="images/mystery.jpg" alt="Mystery">';

  ladder.appendChild(mystery);

  /*
    1 is physically at the bottom.
    Higher levels continue upward.
    The camera moves downward through the track
    as the current step increases.
  */

  /*
    FINAL CAMERA MODEL

    There are 120 real steps.
    Mystery is immediately after them and is 260px tall.

    At step 120 the camera must travel far enough downward
    to reveal the complete Mystery image.

    Step height remains untouched.
  */

  const requestedShift =
    Math.max(
      0,
      step - CAMERA_START_STEP
    ) * STEP_HEIGHT;

  const mysteryHeight = 260;
  const windowHeight = 350;

  const totalContentHeight =
    (levels.length * STEP_HEIGHT) +
    mysteryHeight;

  const maxShift =
    Math.max(
      0,
      totalContentHeight - windowHeight
    );

  const shift =
    step >= levels.length
      ? maxShift
      : Math.min(
          requestedShift,
          maxShift
        );

  ladder.style.transform =
    "translateY(" +
    shift +
    "px)";

  updateMysteryImage();
}


function movePlayer() {

  const player =
    document.getElementById("player");

  if (player) {
    player.style.display =
      "none";
  }
}


const TRADE_RATE = 10;
const TRADE_FEE = 0.01;

const tradeAmountEl =
  document.getElementById("tradeAmount");

const tradeDirectionEl =
  document.getElementById("tradeDirection");

const tradeButtonEl =
  document.getElementById("tradeButton");

const tradePreviewEl =
  document.getElementById("tradePreview");

function updateTradePreview() {

  if (!tradeAmountEl ||
      !tradeDirectionEl ||
      !tradePreviewEl) {
    return;
  }

  const amount =
    Number(tradeAmountEl.value);

  if (!Number.isFinite(amount) ||
      amount <= 0) {

    tradePreviewEl.textContent =
      "مقدار معامله را وارد کنید";

    return;
  }

  const direction =
    tradeDirectionEl.value;

  const fee =
    direction === "samirToPoints"
      ? amount * TRADE_RATE * TRADE_FEE
      : amount * TRADE_FEE;

  const gross =
    direction === "samirToPoints"
      ? amount * TRADE_RATE
      : amount / TRADE_RATE;

  const net =
    gross - fee;

  if (direction === "samirToPoints") {

    tradePreviewEl.textContent =
      fmt(amount) +
      " SAMIR → " +
      fmt(net) +
      " POINTS | کارمزد: " +
      fmt(fee) +
      " POINTS";

  } else {

    tradePreviewEl.textContent =
      fmt(amount) +
      " POINTS → " +
      fmt(net) +
      " SAMIR | کارمزد: " +
      fmt(fee) +
      " SAMIR";
  }
}

async function executeTrade() {

  if (!tradeAmountEl || !tradeDirectionEl) {
    return;
  }

  if (!telegramWebApp || !telegramWebApp.initData) {
    if (statusEl) {
      statusEl.textContent =
        "❌ اتصال تلگرام معتبر نیست";
    }
    return;
  }

  const amount = Number(tradeAmountEl.value);

  if (!Number.isFinite(amount) || amount <= 0) {
    if (statusEl) {
      statusEl.textContent =
        "❌ مقدار معامله معتبر نیست";
    }
    return;
  }

  const direction = tradeDirectionEl.value;

  if (statusEl) {
    statusEl.textContent =
      "⏳ در حال انجام معامله...";
  }

  if (tradeButtonEl) {
    tradeButtonEl.disabled = true;
  }

  try {
    const response = await fetch(
      API_BASE + "/api/trade",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Telegram-Init-Data":
            telegramWebApp.initData
        },
        body: JSON.stringify({
          direction,
          amount
        })
      }
    );

    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(
        data.error || "trade failed"
      );
    }

    balance = Number(data.points);
    samirBalance = Number(data.samir);

    if (!Number.isFinite(balance)) {
      balance = 0;
    }

    if (!Number.isFinite(samirBalance)) {
      samirBalance = 0;
    }

    localStorage.setItem(
      "samir_balance",
      balance
    );

    localStorage.setItem(
      "samir_token_balance",
      samirBalance
    );

    update();
    updateTradePreview();

    if (statusEl) {
      if (direction === "samirToPoints") {
        statusEl.textContent =
          "🔄 " +
          fmt(amount) +
          " SAMIR → " +
          fmt(data.points) +
          " POINTS | کارمزد 1%";
      } else {
        statusEl.textContent =
          "🔄 " +
          fmt(amount) +
          " POINTS → " +
          fmt(data.samir) +
          " SAMIR | کارمزد 1%";
      }
    }

    tradeAmountEl.value = "";

  } catch (error) {
    console.error(
      "[SAMIR] Trade error:",
      error
    );

    if (statusEl) {
      statusEl.textContent =
        "❌ " +
        (error.message ||
          "خطا در انجام معامله");
    }

  } finally {
    if (tradeButtonEl) {
      tradeButtonEl.disabled = false;
    }
  }
}

if (tradeAmountEl) {
  tradeAmountEl.addEventListener(
    "input",
    updateTradePreview
  );
}

if (tradeDirectionEl) {
  tradeDirectionEl.addEventListener(
    "change",
    updateTradePreview
  );
}

document.querySelectorAll("[data-trade-quick]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!tradeAmountEl) return;

    tradeAmountEl.value =
      button.getAttribute("data-trade-quick");

    updateTradePreview();
    tradeAmountEl.focus();
  });
});

if (tradeButtonEl) {
  tradeButtonEl.addEventListener(
    "click",
    executeTrade
  );
}

function update() {

  if (balanceEl) {
    balanceEl.textContent =
      fmt(balance);
  }

  if (samirBalanceEl) {
    samirBalanceEl.textContent =
      fmt(samirBalance);
  }

  if (rewardEl) {
    rewardEl.textContent =
      fmt(reward);
  }

  if (stepEl) {
    stepEl.textContent =
      step;
  }

  if (pendingEl) {
    pendingEl.textContent =
      fmt(reward) +
      " POINTS";
  }

  if (topMultiplier) {

    topMultiplier.textContent =
      step > 0
        ? "X" + levels[step - 1]
        : "X750";
  }

  if (cash) {
    cash.disabled =
      playing ||
      spinning ||
      reward <= 0;
  }


}
function weightedSymbol() {

  const total =
    symbols.reduce(
      (sum, item) =>
        sum + item.weight,
      0
    );

  let random =
    Math.random() * total;

  for (const item of symbols) {

    random -= item.weight;

    if (random <= 0) {
      return item;
    }
  }

  return symbols[0];
}

function buildReel() {

  if (!reel) return;

  reel.innerHTML = "";

  const list = [];

  for (
    let round = 0;
    round < 30;
    round++
  ) {
    symbols.forEach(item => {
      list.push(item);
    });
  }

  list.forEach(item => {

    const el =
      document.createElement("div");

    el.className =
      "reelItem";

    el.innerHTML =
      "<span>" +
      item.icon +
      "</span>" +
      "<b>" +
      item.name +
      "</b>";

    reel.appendChild(el);
  });

  reel.style.transition =
    "none";

  reel.style.transform =
    "translateY(0)";
}

function advanceSteps(amount) {

  amount =
    Math.max(
      0,
      Number(amount) || 0
    );

  const oldStep =
    step;

  step =
    Math.min(
      levels.length,
      step + amount
    );

  for (
    let i = oldStep;
    i < step;
    i++
  ) {
    reward +=
      calculateStepReward(i);
  }

  renderLadder();
  update();

  if (step >= levels.length) {

    step =
      levels.length;

    renderLadder();

    stopAuto();

    if (statusEl) {
      statusEl.textContent =
        "🏆 X750 — مسیر کامل شد!";
    }

    return;
  }

  if (statusEl) {
    statusEl.textContent =
      "🎰 پله " +
      step +
      " از 120";
  }
}


function smartWeightedSymbol() {

  let result;

  for (let tries = 0; tries < 20; tries++) {

    result = weightedSymbol();

    const index = symbols.indexOf(result);

    // دو بار پشت سر هم یک نتیجه نده
    if (
      index === lastSymbolIndex &&
      sameSymbolCount >= 1
    ) {
      continue;
    }

    // Eva پشت سر هم ممنوع
    if (
      result.icon === "👩" &&
      lastSymbolIndex === index
    ) {
      continue;
    }

    break;
  }

  const index = symbols.indexOf(result);

  if (index === lastSymbolIndex) {
    sameSymbolCount++;
  } else {
    sameSymbolCount = 0;
  }

  lastSymbolIndex = index;

  return result;
}

function spinWheel() {

  if (spinning) {
    return;
  }

  if (gameCost === null) {
    lockGameCost();
  }

  if (gameCost === null) {
    return;
  }

  if (balance < gameCost) {

    stopAuto();

    if (statusEl) {
      statusEl.textContent =
        "❌ POINTS کافی نیست";
    }

    return;
  }

  if (step >= levels.length) {
    stopAuto();
    return;
  }

  balance -= gameCost;

  spinning = true;
  playing = true;

  update();

  const result =
    smartWeightedSymbol();

  const index =
    Math.max(
      0,
      symbols.indexOf(result)
    );

  if (wheelText) {
    wheelText.textContent =
      "🎰";
  }

  if (statusEl) {
    statusEl.textContent =
      "🎰 در حال چرخش...";
  }

  if (reel) {

    /*
      30 rows × 4 symbols already exist in buildReel().
      We land on a deep row so every spin visibly travels.
    */

    const itemHeight = 74;

    const landingRound = 20;

    const targetIndex =
      landingRound * symbols.length +
      index;

    reel.style.transition =
      "none";

    reel.style.transform =
      "translateY(0)";

    requestAnimationFrame(() => {

      reel.style.transition =
        "transform 950ms cubic-bezier(.12,.76,.18,1)";

      reel.style.transform =
        "translateY(-" +
        (
          targetIndex *
          itemHeight
        ) +
        "px)";
    });
  }

  setTimeout(() => {

    if (wheelText) {
      wheelText.textContent =
        result.icon;
    }

    if (result.icon === "🍌") {
      addBananaCharge();
    }

    if (result.icon === "👩") {
      addEvaCharge();
    }

    const steps =
      Number(result.steps) || 0;

    if (steps > 0) {
      advanceSteps(steps);
    } else if (result.icon === "🔥") {

      reward = 0;
      step = 0;
      lastSymbolIndex = -1;
      sameSymbolCount = 0;

      if (statusEl) {
        statusEl.textContent =
          "🔥 سوخت — پاداش صفر شد و به پله اول برگشتی";
      }
    }

    spinning = false;
    playing = false;

    renderLadder();
    renderCharges();
    update();
    saveData();

    if (
      autoPlaying &&
      step < levels.length
    ) {
      scheduleAuto();
    }

  }, 1000);
}


function play() {

  if (autoPlaying) {
    return;
  }

  if (spinning) {
    return;
  }

  lockGameCost();

  if (
    gameCost === null ||
    balance < gameCost
  ) {

    unlockGameCost();

    if (statusEl) {
      statusEl.textContent =
        "❌ POINTS کافی نیست";
    }

    return;
  }

  autoPlaying = true;
  playing = false;

  if (start) {
    start.textContent =
      "⏹ STOP AUTO";

    start.classList.add(
      "autoRunning"
    );
  }

  if (cashSmall) {
    cashSmall.textContent =
      "⏹ STOP";

    cashSmall.classList.add(
      "stopRunning"
    );
  }

  scheduleAuto();
}


function scheduleAuto() {

  clearTimeout(autoTimer);

  if (
    !autoPlaying ||
    spinning ||
    step >= levels.length
  ) {
    return;
  }

  autoTimer =
    setTimeout(() => {

      if (
        !autoPlaying ||
        spinning
      ) {
        return;
      }

      spinWheel();

    }, 450);
}


function stopAuto() {

  autoPlaying = false;
  playing = false;

  clearTimeout(autoTimer);
  autoTimer = null;

  if (start) {
    start.textContent = "▶ START AUTO";
    start.classList.remove("autoRunning");
  }

  if (cashSmall) {
    cashSmall.textContent = "■ STOP";
    cashSmall.classList.remove("stopRunning");
  }

  if (spin) {
    spin.disabled = false;
  }

  if (bottomSpin) {
    bottomSpin.disabled = false;
  }

  renderCosts();

  if (statusEl) {

    statusEl.textContent =
      reward > 0
        ? "⏹ متوقف شد — CASH OUT آماده است"
        : "⏹ بازی متوقف شد";
  }

  update();
}

function collect() {

  if (
    spinning
  ) {
    return;
  }

  if (
    reward <= 0
  ) {
    return;
  }

  stopAuto();

  const amount =
    reward;

  balance += amount;

  reward = 0;
  step = 0;

  lastSymbolIndex = -1;
  sameSymbolCount = 0;

  bananaCharge = 0;
  evaCharge = 0;
  renderCharges();

  if (wheelText) {
    wheelText.textContent =
      "آماده";
  }

  if (reel) {

    reel.style.transition =
      "none";

    reel.style.transform =
      "translateY(0)";
  }

  unlockGameCost();

  if (statusEl) {
    statusEl.textContent =
      "💰 " +
      fmt(amount) +
      " POINTS برداشت شد";
  }

  update();
}

if (start) {

  start.onclick =
    function(e) {

      e.preventDefault();

      if (autoPlaying) {
        stopAuto();
      } else {
        play();
      }
    };
}

if (cashSmall) {

  cashSmall.onclick =
    function(e) {

      e.preventDefault();

      stopAuto();
    };
}

if (cash) {

  cash.onclick =
    function(e) {

      e.preventDefault();

      collect();
    };
}

if (spin) {

  spin.onclick =
    function(e) {

      e.preventDefault();
      e.stopPropagation();

      if (!autoPlaying) {
        spinWheel();
      }
    };
}

if (bottomSpin) {

  bottomSpin.onclick =
    function(e) {

      e.preventDefault();
      e.stopPropagation();

      if (!autoPlaying) {
        spinWheel();
      }
    };
}

renderLadder();
buildReel();
renderCharges();
renderCosts();
update();

console.log(
  "SAMIR GOLDEN CLIMB - AUTO 120 FINAL"
);
