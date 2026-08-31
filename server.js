const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";

// فایل واقعی موجودی SAMIR ربات
const SAMIR_FILE = path.join(
  process.env.HOME || "/data/data/com.termux/files/home",
  "elite_choch_bot",
  "samir_balances.txt"
);

const TRADE_RATE = 10;
const TRADE_FEE = 0.01;

app.use(express.json());
app.use(express.static(__dirname));

function validateTelegramInitData(initData) {
  if (!TELEGRAM_BOT_TOKEN || !initData) return null;

  try {
    const params = new URLSearchParams(initData);
    const receivedHash = params.get("hash");

    if (!receivedHash) return null;

    params.delete("hash");

    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join("\n");

    const secretKey = crypto
      .createHmac("sha256", "WebAppData")
      .update(TELEGRAM_BOT_TOKEN)
      .digest();

    const calculatedHash = crypto
      .createHmac("sha256", secretKey)
      .update(dataCheckString)
      .digest("hex");

    const a = Buffer.from(calculatedHash, "hex");
    const b = Buffer.from(receivedHash, "hex");

    if (
      a.length !== b.length ||
      !crypto.timingSafeEqual(a, b)
    ) {
      return null;
    }

    const userRaw = params.get("user");

    if (!userRaw) return null;

    const user = JSON.parse(userRaw);

    if (!user || user.id === undefined || user.id === null) {
      return null;
    }

    return {
      id: String(user.id),
      user
    };
  } catch {
    return null;
  }
}

function requireTelegramUser(req, res, next) {
  const initData =
    req.get("X-Telegram-Init-Data") || "";

  const telegramUser =
    validateTelegramInitData(initData);

  if (!telegramUser) {
    return res.status(401).json({
      ok: false,
      error: "invalid Telegram authentication"
    });
  }

  req.telegramUser = telegramUser;
  next();
}


// ================================
// SAMIR WALLET
// ================================

function readSamirBalances() {
  const balances = {};

  try {
    if (!fs.existsSync(SAMIR_FILE)) {
      return balances;
    }

    const text = fs.readFileSync(
      SAMIR_FILE,
      "utf8"
    );

    for (const line of text.split(/\r?\n/)) {
      const parts = line
        .split("|")
        .map(x => x.trim());

      if (parts.length < 2) continue;

      if (!parts[0].startsWith("ID:")) continue;
      if (!parts[1].startsWith("SAMIR:")) continue;

      const id = parts[0]
        .replace("ID:", "")
        .trim();

      const amount = Number(
        parts[1]
          .replace("SAMIR:", "")
          .trim()
      );

      if (
        id &&
        Number.isFinite(amount)
      ) {
        balances[id] = amount;
      }
    }
  } catch (error) {
    console.error(
      "[SAMIR] Read error:",
      error.message
    );
  }

  return balances;
}


function writeSamirBalances(balances) {
  const lines = [];

  for (const [id, amount] of Object.entries(balances)) {
    lines.push(
      `ID: ${id} | SAMIR: ${amount}`
    );
  }

  const tempFile = SAMIR_FILE + ".tmp";

  fs.writeFileSync(
    tempFile,
    lines.join("\n") + (lines.length ? "\n" : ""),
    "utf8"
  );

  fs.renameSync(
    tempFile,
    SAMIR_FILE
  );
}


function getSamirBalance(userId) {
  const balances = readSamirBalances();
  return Number(balances[String(userId)] || 0);
}


function changeSamirBalance(userId, amount) {
  const balances = readSamirBalances();

  const id = String(userId);

  const current = Number(
    balances[id] || 0
  );

  const next = current + Number(amount);

  if (!Number.isFinite(next) || next < 0) {
    return null;
  }

  balances[id] = next;

  writeSamirBalances(balances);

  return next;
}


// ================================
// HEALTH
// ================================

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "SAMIR GAME API",
    wallet: "telegram-samir-balances",
    samirFile: SAMIR_FILE
  });
});


// ================================
// BALANCE
// ================================

app.get(
  "/api/balance",
  requireTelegramUser,
  (req, res) => {
    const userId = req.telegramUser.id;

    const samir = getSamirBalance(userId);

    res.json({
      ok: true,
      points: 0,
      samir
    });
  }
);


// ================================
// TRADE
// ================================

app.post(
  "/api/trade",
  requireTelegramUser,
  (req, res) => {
    const userId = req.telegramUser.id;

    const direction = req.body.direction;
    const amount = Number(req.body.amount);

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return res.status(400).json({
        ok: false,
        error: "invalid amount"
      });
    }

    const samir = getSamirBalance(userId);

    if (direction === "samirToPoints") {
      if (samir < amount) {
        return res.status(400).json({
          ok: false,
          error: "insufficient SAMIR"
        });
      }

      const gross = amount * TRADE_RATE;
      const fee = gross * TRADE_FEE;
      const net = gross - fee;

      const newSamir =
        changeSamirBalance(
          userId,
          -amount
        );

      if (newSamir === null) {
        return res.status(500).json({
          ok: false,
          error: "wallet update failed"
        });
      }

      return res.json({
        ok: true,
        direction,
        fee,
        points: net,
        samir: newSamir
      });
    }


    if (direction === "pointsToSamir") {
      return res.status(400).json({
        ok: false,
        error: "POINTS wallet is not connected to Telegram SAMIR wallet"
      });
    }


    return res.status(400).json({
      ok: false,
      error: "invalid direction"
    });
  }
);


// ================================
// START
// ================================

app.listen(PORT, () => {
  console.log(
    `SAMIR API running on port ${PORT}`
  );

  console.log(
    `[SAMIR] Wallet file: ${SAMIR_FILE}`
  );
});

setInterval(() => {}, 2147483647);
