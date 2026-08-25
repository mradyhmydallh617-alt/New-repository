from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, ReplyKeyboardMarkup
from telegram.ext import Application, CommandHandler, CallbackQueryHandler, MessageHandler, ContextTypes, filters
from telegram.request import HTTPXRequest
from analysis_engine import analyze_market
from elite_scoring import build_score
from entry_engine import check_entry

import urllib.request
import urllib.parse
import json


# ==================================================
# اطلاعات محرمانه
# ==================================================

TOKEN = "8834727648:AAFe41CkT4o-66q1TYo5gLSUsCXLPd5CawE"
API_KEY = "253cab9ead4742709a6a31bcb901312f"
SYMBOL = "XAU/USD"
CHANNEL_ID = "@AurumXAUUSD"

# ==================================================
# دریافت کندل از Twelve Data
# ==================================================

def get_candles(interval, outputsize=100):

    params = urllib.parse.urlencode({
        "symbol": SYMBOL,
        "interval": interval,
        "outputsize": outputsize,
        "apikey": API_KEY
    })

    url = "https://api.twelvedata.com/time_series?" + params

    try:

        with urllib.request.urlopen(url, timeout=20) as response:

            data = json.loads(
                response.read().decode()
            )

        if "values" not in data:

            return None, data.get(
                "message",
                "خطای نامشخص Twelve Data"
            )

        candles = []

        for item in data["values"]:

            candles.append({

                "datetime": item.get(
                    "datetime",
                    ""
                ),

                "open": float(
                    item["open"]
                ),

                "high": float(
                    item["high"]
                ),

                "low": float(
                    item["low"]
                ),

                "close": float(
                    item["close"]
                )
            })

        candles.reverse()

        return candles, None

    except Exception as e:

        return None, str(e)


# ==================================================
# نمایش وضعیت
# ==================================================

def icon(value):

    if value == "BULLISH":
        return "🟢 BULLISH"

    if value == "BEARISH":
        return "🔴 BEARISH"

    if value == "NONE":
        return "⚪ NONE"

    if value == "RANGE":
        return "🟡 RANGE"

    if value == "POSSIBLE":
        return "🟡 POSSIBLE"

    return f"⚪ {value}"


# ==================================================
# تحلیل چند تایم‌فریمی
# ==================================================

def build_analysis():

    # -----------------------------
    # 4H
    # -----------------------------

    h4, error = get_candles(
        "4h",
        100
    )

    if error:
        return None, f"4H: {error}"

    # -----------------------------
    # 1H
    # -----------------------------

    h1, error = get_candles(
        "1h",
        100
    )

    if error:
        return None, f"1H: {error}"

    # -----------------------------
    # 15M
    # -----------------------------

    m15, error = get_candles(
        "15min",
        100
    )

    if error:
        return None, f"15M: {error}"

    # -----------------------------
    # تحلیل
    # -----------------------------

    a4 = analyze_market(h4)

    a1 = analyze_market(h1)

    a15 = analyze_market(m15)

    price = m15[-1]["close"]

    # ==================================================
    # AurumX Elite Scoring Engine
    # ==================================================

    scoring = build_score(
        a4,
        a1,
        a15
    )

    # ==================================================
    # AurumX Entry Engine
    # ==================================================

    entry_result = check_entry(
        a4,
        a1,
        a15,
        scoring
    )

    buy_score = scoring["buy_score"]
    sell_score = scoring["sell_score"]

    final_score = scoring["elite_score"]

    if scoring["signal"] == "BUY":
        signal = "🟢 BUY"

    elif scoring["signal"] == "SELL":
        signal = "🔴 SELL"

    else:
        signal = "⚪ NO TRADE"

    result = {

        "price": price,

        "h4": a4,

        "h1": a1,

        "m15": a15,

        "buy_score": buy_score,

        "sell_score": sell_score,

        "score": final_score,

        "signal": signal,

        "entry": entry_result["entry"],

        "entry_reason": entry_result["reason"]
    }

    return result, None


# ==================================================
# /start
# ==================================================

async def start(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):

    user = update.effective_user

    if context.args:
        ref = context.args[0]

        if ref.startswith("ref_") and ref[4:].isdigit():
            referrer_id = int(ref[4:])

            if referrer_id != user.id and is_registered(referrer_id):
                context.user_data["pending_referrer_id"] = referrer_id

    keyboard = [

        [
            InlineKeyboardButton(
                "📝 ثبت‌نام",
                callback_data="register"
            )
        ],

        [
            InlineKeyboardButton(
                "📊 تحلیل بازار",
                callback_data="symbol_menu"
            )
        ],

        [
            InlineKeyboardButton(
                "⭐ Elite Score",
                callback_data="score"
            )
        ],

        [
            InlineKeyboardButton(
                "👥 دعوت دوستان",
                callback_data="referral"
            )
        ],

        [
            InlineKeyboardButton(
                "🪙 SAMIR من",
                callback_data="samir"
            )
        ],

        [
            InlineKeyboardButton(
                "📚 قوانین سیستم",
                callback_data="rules"
            )
        ]

    ]

    text = (

        "🚀 *Elite CHoCH Trading Assistant*\n\n"

        "به دستیار ترید Elite خوش آمدید.\n\n"

        "🥇 XAUUSD\n"
        "Smart Money Concepts\n"
        "Liquidity • CHoCH • BOS\n"
        "Displacement • FVG\n\n"

        "برای شروع یکی از گزینه‌های زیر را انتخاب کنید:"
    )

    await update.message.reply_text(

        text,

        reply_markup=InlineKeyboardMarkup(
            keyboard
        ),

        parse_mode="Markdown"
    )




# ==================================================
# دریافت نماد دلخواه
# ==================================================

async def custom_symbol_message(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):

    global SYMBOL

    if not context.user_data.get("waiting_for_symbol"):
        return

    symbol = update.message.text.strip().upper()

    if "/" not in symbol:
        await update.message.reply_text(
            "❌ فرمت نماد صحیح نیست.\n\n"
            "مثال:\n"
            "ETH/USD\n"
            "SOL/USD\n"
            "EUR/USD"
        )
        return

    SYMBOL = symbol
    context.user_data["waiting_for_symbol"] = False

    await update.message.reply_text(
        f"⏳ در حال تحلیل `{SYMBOL}` ...",
        parse_mode="Markdown"
    )

    result, error = build_analysis()

    if error:
        await update.message.reply_text(
            f"❌ دریافت اطلاعات برای `{SYMBOL}` ناموفق بود.\n\n"
            f"خطا: {error}",
            parse_mode="Markdown"
        )
        return

    h4 = result["h4"]
    h1 = result["h1"]
    m15 = result["m15"]
    price = result["price"]

    text = (
        f"📊 *ELITE {SYMBOL} ANALYSIS*\n\n"
        f"🟡 Symbol: `{SYMBOL}`\n"
        f"💰 Price: `{price:.2f}`\n\n"

        "━━━━━━━━━━━━━━━━━━\n"
        "⏱ *4H — HTF BIAS*\n\n"
        f"Bias → {icon(h4['bias'])}\n"
        f"Liquidity Sweep → {icon(h4['sweep'])}\n"
        f"BOS → {icon(h4['bos'])}\n"
        f"CHoCH → {icon(h4['choch'])}\n"
        f"Displacement → {icon(h4['displacement'])}\n"
        f"FVG → {icon(h4['fvg'])}\n\n"

        "━━━━━━━━━━━━━━━━━━\n"
        "⏱ *1H — MARKET STRUCTURE*\n\n"
        f"Bias → {icon(h1['bias'])}\n"
        f"Liquidity Sweep → {icon(h1['sweep'])}\n"
        f"BOS → {icon(h1['bos'])}\n"
        f"CHoCH → {icon(h1['choch'])}\n"
        f"Displacement → {icon(h1['displacement'])}\n"
        f"FVG → {icon(h1['fvg'])}\n\n"

        "━━━━━━━━━━━━━━━━━━\n"
        "⏱ *15M — ENTRY STRUCTURE*\n\n"
        f"Bias → {icon(m15['bias'])}\n"
        f"Liquidity Sweep → {icon(m15['sweep'])}\n"
        f"BOS → {icon(m15['bos'])}\n"
        f"CHoCH → {icon(m15['choch'])}\n"
        f"Displacement → {icon(m15['displacement'])}\n"
        f"FVG → {icon(m15['fvg'])}\n\n"

        "━━━━━━━━━━━━━━━━━━\n"
        f"🟢 BUY Score: `{result['buy_score']}/100`\n"
        f"🔴 SELL Score: `{result['sell_score']}/100`\n\n"
        f"⭐ *Elite Score: {result['score']}/100*\n\n"
        f"🎯 *Signal: {result['signal']}*\n"
        f"🚪 *Entry: {'✅ CONFIRMED' if result['entry'] else '❌ BLOCKED'}*\n"
        f"📝 *Entry Reason: {result['entry_reason']}*\n\n"
        "⚠️ این سیستم الگوریتمی است و سود را تضمین نمی‌کند."
    )

    await update.message.reply_text(
        text,
        parse_mode="Markdown"
    )



# ==================================================
# سیستم دعوت
# ==================================================

REFERRALS_FILE = "referrals.txt"
SAMIR_FILE = "samir_balances.txt"
SAMIR_PER_REFERRAL = 10


def get_samir_balance(user_id):
    try:
        with open(SAMIR_FILE, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith(f"ID: {user_id} |"):
                    parts = line.strip().split("|")
                    for part in parts:
                        part = part.strip()
                        if part.startswith("SAMIR:"):
                            return int(part.split(":", 1)[1].strip())
    except (FileNotFoundError, ValueError):
        pass

    return 0


def samir_level(balance):
    if balance >= 250:
        return "👑 VIP"
    elif balance >= 100:
        return "🟣 Elite"
    elif balance >= 50:
        return "🔵 Pro"
    else:
        return "🟢 Basic"


def samir_next_level(balance):
    if balance < 50:
        return 50 - balance, "Pro"
    elif balance < 100:
        return 100 - balance, "Elite"
    elif balance < 250:
        return 250 - balance, "VIP"
    else:
        return 0, "VIP"


def add_samir(user_id, amount):
    balances = {}

    try:
        with open(SAMIR_FILE, "r", encoding="utf-8") as f:
            for line in f:
                parts = [x.strip() for x in line.strip().split("|")]

                if len(parts) >= 2 and parts[0].startswith("ID:"):
                    uid = int(parts[0].split(":", 1)[1].strip())
                    balance = int(parts[1].split(":", 1)[1].strip())
                    balances[uid] = balance
    except FileNotFoundError:
        pass

    balances[user_id] = balances.get(user_id, 0) + amount

    with open(SAMIR_FILE, "w", encoding="utf-8") as f:
        for uid, balance in balances.items():
            f.write(f"ID: {uid} | SAMIR: {balance}\n")

    return balances[user_id]


def referral_link(user_id, bot_username):
    return f"https://t.me/{bot_username}?start=ref_{user_id}"


def referral_count(user_id):
    try:
        with open(REFERRALS_FILE, "r", encoding="utf-8") as f:
            return sum(
                1 for line in f
                if f"ReferrerID: {user_id} |" in line
            )
    except FileNotFoundError:
        return 0


def referral_exists(user_id):
    try:
        with open(REFERRALS_FILE, "r", encoding="utf-8") as f:
            return any(f"UserID: {user_id} |" in line for line in f)
    except FileNotFoundError:
        return False


def save_referral(referrer_id, user_id, username, name):
    if referral_exists(user_id):
        return False

    with open(REFERRALS_FILE, "a", encoding="utf-8") as f:
        f.write(
            f"ReferrerID: {referrer_id} | "
            f"UserID: {user_id} | "
            f"Username: {username} | "
            f"Name: {name}\n"
        )

    # پاداش دعوت موفق
    add_samir(
        referrer_id,
        SAMIR_PER_REFERRAL
    )

    return True



# ==================================================
# سیستم ثبت‌نام
# ==================================================

USERS_FILE = "users.txt"


def is_registered(user_id):
    try:
        with open(USERS_FILE, "r", encoding="utf-8") as f:
            for line in f:
                if f"ID: {user_id} |" in line:
                    return True
    except FileNotFoundError:
        return False

    return False


def save_user(user):
    user_id = user.id
    username = f"@{user.username}" if user.username else "ندارد"
    name = user.full_name or "ندارد"

    with open(USERS_FILE, "a", encoding="utf-8") as f:
        f.write(
            f"ID: {user_id} | "
            f"Username: {username} | "
            f"Name: {name} | "
            f"Phone: "
        )


async def handle_contact(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):

    user = update.effective_user
    contact = update.message.contact

    if not context.user_data.get("awaiting_registration"):
        return

    # فقط شماره‌ای که خود کاربر ارسال کرده پذیرفته شود
    if contact.user_id != user.id:
        await update.message.reply_text(
            "⚠️ لطفاً با دکمه «ارسال شماره من» شماره خودت را ارسال کن."
        )
        return

    if is_registered(user.id):
        context.user_data["awaiting_registration"] = False

        await update.message.reply_text(
            "✅ شما قبلاً در AurumX Elite ثبت‌نام کرده‌اید."
        )
        return

    username = f"@{user.username}" if user.username else "ندارد"
    name = user.full_name or "ندارد"
    phone = contact.phone_number

    with open(USERS_FILE, "a", encoding="utf-8") as f:
        f.write(
            f"ID: {user.id} | "
            f"Username: {username} | "
            f"Name: {name} | "
            f"Phone: {phone}\n"
        )

    # ثبت دعوت پس از ثبت‌نام موفق
    referrer_id = context.user_data.pop(
        "pending_referrer_id",
        None
    )

    if (
        referrer_id
        and referrer_id != user.id
        and is_registered(referrer_id)
    ):
        save_referral(
            referrer_id,
            user.id,
            username,
            name
        )

    context.user_data["awaiting_registration"] = False

    await update.message.reply_text(
        "🎉 *ثبت‌نام با موفقیت انجام شد!*\n\n"
        "عضویت شما در AurumX Elite ثبت شد. ✅\n\n"
        "اکنون می‌توانید از امکانات ربات استفاده کنید.",
        parse_mode="Markdown",
        reply_markup=ReplyKeyboardMarkup(
            [],
            resize_keyboard=True
        )
    )


# ==================================================
# دکمه‌ها
# ==================================================

async def button(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):

    query = update.callback_query

    try:
        await query.answer()
    except Exception:
        pass

    # ==================================================
    # کنترل دسترسی
    # ==================================================

    user = update.effective_user

    # فقط دکمه ثبت‌نام برای کاربران ثبت‌نام‌نشده آزاد است.
    if query.data != "register" and not is_registered(user.id):
        await query.message.reply_text(
            "🔒 دسترسی محدود است.\n\n"
            "برای استفاده از امکانات AurumX Elite "
            "ابتدا روی «📝 ثبت‌نام» بزنید و ثبت‌نام خود را کامل کنید."
        )
        return

    # ==================================================
    # ثبت نام
    # ==================================================

    if query.data == "register":

        user = update.effective_user

        if is_registered(user.id):

            await query.message.reply_text(
                "✅ شما قبلاً ثبت‌نام کرده‌اید."
            )

            return

        context.user_data["awaiting_registration"] = True

        keyboard = ReplyKeyboardMarkup(
            [
                [
                    KeyboardButton(
                        "📱 ارسال شماره من",
                        request_contact=True
                    )
                ]
            ],
            resize_keyboard=True,
            one_time_keyboard=True
        )

        await query.message.reply_text(
            "📝 *ثبت‌نام AurumX Elite*\n\n"
            "برای تکمیل ثبت‌نام، شماره تلفن خود را "
            "با دکمه زیر ارسال کنید.\n\n"
            "🔒 شماره فقط برای ثبت‌نام شما استفاده می‌شود.",
            parse_mode="Markdown",
            reply_markup=keyboard
        )

    # ==================================================
    # موجودی SAMIR
    # ==================================================

    elif query.data == "samir":

        user = update.effective_user

        balance = get_samir_balance(user.id)
        referrals = referral_count(user.id)

        level = samir_level(balance)
        remaining, next_level = samir_next_level(balance)

        if remaining > 0:
            progress = (
                f"📈 تا سطح {next_level}: "
                f"{remaining} SAMIR دیگر"
            )
        else:
            progress = "🏆 شما در بالاترین سطح هستید."

        await query.message.reply_text(
            "🪙 *SAMIR Token*\n\n"
            f"💰 موجودی شما: *{balance} SAMIR*\n"
            f"🏆 سطح شما: *{level}*\n"
            f"👥 دعوت‌های موفق: *{referrals}*\n\n"
            f"{progress}\n\n"
            "🎁 هر دعوت موفق = +10 SAMIR",
            parse_mode="Markdown"
        )

    # ==================================================
    # دعوت دوستان
    # ==================================================

    elif query.data == "referral":

        user = update.effective_user
        bot_info = await context.bot.get_me()

        link = referral_link(
            user.id,
            bot_info.username
        )

        count = referral_count(user.id)

        await query.message.reply_text(
            "👥 دعوت دوستان AurumX Elite\n\n"
            "🔗 لینک اختصاصی شما:\n"
            f"{link}\n\n"
            f"🎯 دعوت‌های موفق: {count}\n\n"
            "دعوت زمانی موفق محسوب می‌شود "
            "که کاربر جدید با لینک شما وارد شود "
            "و ثبت‌نام خود را کامل کند."
        )

    # ==================================================
    # انتخاب نماد
    # ==================================================

    elif query.data == "symbol_menu":

        keyboard = [

            [
                InlineKeyboardButton(
                    "🥇 XAU/USD",
                    callback_data="symbol_XAU"
                )
            ],

            [
                InlineKeyboardButton(
                    "💶 EUR/USD",
                    callback_data="symbol_EUR"
                )
            ],

            [
                InlineKeyboardButton(
                    "💷 GBP/USD",
                    callback_data="symbol_GBP"
                )
            ],

            [
                InlineKeyboardButton(
                    "💴 USD/JPY",
                    callback_data="symbol_JPY"
                )
            ],

            [
                InlineKeyboardButton(
                    "₿ BTC/USD",
                    callback_data="symbol_BTC"
                )
            ],

            [
                InlineKeyboardButton(
                    "🔎 نماد دلخواه",
                    callback_data="custom_symbol"
                )
            ]

        ]

        await query.message.reply_text(
            "📊 *انتخاب نماد برای تحلیل*\n\n"
            "نماد موردنظر را انتخاب کنید:",
            reply_markup=InlineKeyboardMarkup(keyboard),
            parse_mode="Markdown"
        )

    # ==================================================
    # نماد دلخواه
    # ==================================================

    elif query.data == "custom_symbol":

        context.user_data["waiting_for_symbol"] = True

        await query.message.reply_text(
            "🔎 *نماد موردنظر را وارد کنید:*\n\n"
            "مثال:\n"
            "`ETH/USD`\n"
            "`SOL/USD`\n"
            "`EUR/USD`",
            parse_mode="Markdown"
        )

    # ==================================================
    # تحلیل
    # ==================================================

    elif query.data == "analysis" or query.data.startswith("symbol_"):

        global SYMBOL

        if query.data == "symbol_XAU":
            SYMBOL = "XAU/USD"

        elif query.data == "symbol_EUR":
            SYMBOL = "EUR/USD"

        elif query.data == "symbol_GBP":
            SYMBOL = "GBP/USD"

        elif query.data == "symbol_JPY":
            SYMBOL = "USD/JPY"

        elif query.data == "symbol_BTC":
            SYMBOL = "BTC/USD"


        await query.message.reply_text(

            "⏳ *در حال تحلیل بازار...*\n\n"

            "4H → HTF Bias\n"
            "1H → Structure\n"
            "15M → Entry Structure\n\n"

            "لطفاً چند ثانیه صبر کنید.",

            parse_mode="Markdown"
        )

        result, error = build_analysis()

        if error:

            await query.message.reply_text(

                "❌ *دریافت اطلاعات ناموفق بود.*\n\n"

                f"خطا:\n{error}\n\n"

                "API Key و دسترسی Twelve Data را بررسی کن.",

                parse_mode="Markdown"
            )

            return

        h4 = result["h4"]

        h1 = result["h1"]

        m15 = result["m15"]

        price = result["price"]

        # ==================================================
        # متن تحلیل
        # ==================================================

        text = (

            f"📊 *ELITE {SYMBOL} ANALYSIS*\n\n"

            f"🟡 Symbol: `{SYMBOL}`\n"
            f"💰 Price: `{price:.2f}`\n\n"

            "━━━━━━━━━━━━━━━━━━\n"

            "⏱ *4H — HTF BIAS*\n\n"

            f"Bias → {icon(h4['bias'])}\n"
            f"Liquidity Sweep → {icon(h4['sweep'])}\n"
            f"BOS → {icon(h4['bos'])}\n"
            f"CHoCH → {icon(h4['choch'])}\n"
            f"Displacement → {icon(h4['displacement'])}\n"
            f"FVG → {icon(h4['fvg'])}\n\n"

            "━━━━━━━━━━━━━━━━━━\n"

            "⏱ *1H — MARKET STRUCTURE*\n\n"

            f"Bias → {icon(h1['bias'])}\n"
            f"Liquidity Sweep → {icon(h1['sweep'])}\n"
            f"BOS → {icon(h1['bos'])}\n"
            f"CHoCH → {icon(h1['choch'])}\n"
            f"Displacement → {icon(h1['displacement'])}\n"
            f"FVG → {icon(h1['fvg'])}\n\n"

            "━━━━━━━━━━━━━━━━━━\n"

            "⏱ *15M — ENTRY STRUCTURE*\n\n"

            f"Bias → {icon(m15['bias'])}\n"
            f"Liquidity Sweep → {icon(m15['sweep'])}\n"
            f"BOS → {icon(m15['bos'])}\n"
            f"CHoCH → {icon(m15['choch'])}\n"
            f"Displacement → {icon(m15['displacement'])}\n"
            f"FVG → {icon(m15['fvg'])}\n\n"

            "━━━━━━━━━━━━━━━━━━\n"

            f"🟢 BUY Score: `{result['buy_score']}/100`\n"
            f"🔴 SELL Score: `{result['sell_score']}/100`\n\n"

            f"⭐ *Elite Score: {result['score']}/100*\n\n"

            f"🎯 *Signal: {result['signal']}*\n"
            f"🚪 *Entry: {'✅ CONFIRMED' if result['entry'] else '❌ BLOCKED'}*\n"
            f"📝 *Entry Reason: {result['entry_reason']}*\n\n"

            "⚠️ این سیستم الگوریتمی است و سود را تضمین نمی‌کند."
        )

        await query.message.reply_text(

            text,

            parse_mode="Markdown"
        )

    # ==================================================
    # Score
    # ==================================================

    elif query.data == "score":

        await query.message.reply_text(

            "⭐ *Elite Score System*\n\n"

            "90–100 → A+\n"
            "80–89 → A\n"
            "70–79 → B\n"
            "60–69 → WATCH\n"
            "زیر 60 → NO TRADE\n\n"

            "هرچه تأییدهای ساختاری بیشتر باشند، امتیاز بالاتر می‌رود.",

            parse_mode="Markdown"
        )

    # ==================================================
    # قوانین
    # ==================================================

    elif query.data == "rules":

        await query.message.reply_text(

            "📚 *Elite CHoCH Framework*\n\n"

            "HTF Bias\n"
            "↓\n"
            "Liquidity Sweep\n"
            "↓\n"
            "BOS / CHoCH\n"
            "↓\n"
            "Displacement\n"
            "↓\n"
            "FVG\n"
            "↓\n"
            "Retest\n"
            "↓\n"
            "Entry\n\n"

            "⚠️ هیچ CHoCH به‌تنهایی سیگنال ورود نیست.",

            parse_mode="Markdown"
        )


# ==================================================
# اجرای ربات
# ==================================================

def main():
    request = HTTPXRequest(
        connect_timeout=15.0,
        read_timeout=30.0,
        write_timeout=30.0,
        pool_timeout=15.0,
    )

    get_updates_request = HTTPXRequest(
        connect_timeout=15.0,
        read_timeout=30.0,
        write_timeout=30.0,
        pool_timeout=15.0,
    )

    app = (
        Application.builder()
        .token(TOKEN)
        .request(request)
        .get_updates_request(get_updates_request)
        .build()
    )

    app.add_handler(
        CommandHandler(
            "start",
            start
        )
    )

    app.add_handler(
        CallbackQueryHandler(
            button
        )
    )

    app.add_handler(
        MessageHandler(
            filters.CONTACT,
            handle_contact
        )
    )

    app.add_handler(
        MessageHandler(
            filters.TEXT & ~filters.COMMAND,
            custom_symbol_message
        )
    )

    print("Elite CHoCH Bot is running...")

    app.run_polling(
        drop_pending_updates=True
    )


if __name__ == "__main__":
    main()
