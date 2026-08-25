from statistics import mean


def candle_body(c):
    return abs(c["close"] - c["open"])


def candle_range(c):
    return c["high"] - c["low"]


def find_swings(candles, lookback=2):
    swing_highs = []
    swing_lows = []

    for i in range(lookback, len(candles) - lookback):

        high = candles[i]["high"]
        low = candles[i]["low"]

        left_highs = [
            candles[j]["high"]
            for j in range(i - lookback, i)
        ]

        right_highs = [
            candles[j]["high"]
            for j in range(i + 1, i + lookback + 1)
        ]

        left_lows = [
            candles[j]["low"]
            for j in range(i - lookback, i)
        ]

        right_lows = [
            candles[j]["low"]
            for j in range(i + 1, i + lookback + 1)
        ]

        if high > max(left_highs) and high > max(right_highs):
            swing_highs.append((i, high))

        if low < min(left_lows) and low < min(right_lows):
            swing_lows.append((i, low))

    return swing_highs, swing_lows


def detect_liquidity_sweep(candles, swing_highs, swing_lows):

    if not candles:
        return "NONE"

    last = candles[-1]

    recent_highs = [x[1] for x in swing_highs[-5:]]
    recent_lows = [x[1] for x in swing_lows[-5:]]

    bullish_sweep = False
    bearish_sweep = False

    if recent_lows:
        lowest = min(recent_lows)

        if last["low"] < lowest and last["close"] > lowest:
            bullish_sweep = True

    if recent_highs:
        highest = max(recent_highs)

        if last["high"] > highest and last["close"] < highest:
            bearish_sweep = True

    if bullish_sweep and not bearish_sweep:
        return "BULLISH"

    if bearish_sweep and not bullish_sweep:
        return "BEARISH"

    return "NONE"


def detect_structure(candles, swing_highs, swing_lows):
    if len(candles) < 10:
        return {
            "bias": "UNKNOWN",
            "bos": "NONE",
            "choch": "NONE"
        }

    # فقط کندل بسته‌شده
    closed_index = len(candles) - 2
    last_close = candles[closed_index]["close"]

    confirmed_highs = [
        x for x in swing_highs
        if x[0] <= closed_index - 2
    ]

    confirmed_lows = [
        x for x in swing_lows
        if x[0] <= closed_index - 2
    ]

    if len(confirmed_highs) < 2 or len(confirmed_lows) < 2:
        return {
            "bias": "UNKNOWN",
            "bos": "NONE",
            "choch": "NONE"
        }

    h1 = confirmed_highs[-2][1]
    h2 = confirmed_highs[-1][1]

    l1 = confirmed_lows[-2][1]
    l2 = confirmed_lows[-1][1]

    if h2 > h1 and l2 > l1:
        bias = "BULLISH"

    elif h2 < h1 and l2 < l1:
        bias = "BEARISH"

    elif l2 > l1 and h2 < h1:
        bias = "BULLISH"

    elif l2 < l1 and h2 > h1:
        bias = "BEARISH"

    else:
        bias = "RANGE"

    bos = "NONE"
    choch = "NONE"

    if last_close > h2:
        bos = "BULLISH"

        if bias == "BEARISH":
            choch = "BULLISH"

    elif last_close < l2:
        bos = "BEARISH"

        if bias == "BULLISH":
            choch = "BEARISH"

    return {
        "bias": bias,
        "bos": bos,
        "choch": choch
    }


def detect_displacement(candles):
    if len(candles) < 12:
        return "NONE"

    # فقط کندل‌های بسته‌شده
    closed = candles[:-1]

    recent = closed[-11:-1]

    recent_bodies = [
        candle_body(c)
        for c in recent
        if candle_body(c) > 0
    ]

    recent_ranges = [
        candle_range(c)
        for c in recent
        if candle_range(c) > 0
    ]

    if not recent_bodies or not recent_ranges:
        return "NONE"

    average_body = mean(recent_bodies)
    average_range = mean(recent_ranges)

    if average_body <= 0 or average_range <= 0:
        return "NONE"

    for last in reversed(closed[-4:]):
        body = candle_body(last)
        full_range = candle_range(last)

        if full_range <= 0:
            continue

        body_ratio = body / full_range
        body_strength = body / average_body
        range_strength = full_range / average_range

        strong_body = (
            body_ratio >= 0.65
            and body_strength >= 1.35
        )

        strong_expansion = (
            range_strength >= 1.25
            and body_strength >= 1.15
        )

        if strong_body or strong_expansion:
            if last["close"] > last["open"]:
                return "BULLISH"

            if last["close"] < last["open"]:
                return "BEARISH"

    return "NONE"


def detect_fvg(candles):
    if len(candles) < 3:
        return "NONE"

    # Scan recent candles from newest to oldest.
    # Return the newest detected FVG.
    for i in range(len(candles) - 1, 1, -1):
        a = candles[i - 2]
        c = candles[i]

        if c["low"] > a["high"]:
            return "BULLISH"

        if c["high"] < a["low"]:
            return "BEARISH"

    return "NONE"


def calculate_score(
    bias,
    sweep,
    bos,
    choch,
    displacement,
    fvg
):

    buy = 0
    sell = 0

    if bias == "BULLISH":
        buy += 20

    elif bias == "BEARISH":
        sell += 20

    if sweep == "BULLISH":
        buy += 15

    elif sweep == "BEARISH":
        sell += 15

    if bos == "BULLISH":
        buy += 15

    elif bos == "BEARISH":
        sell += 15

    if choch == "BULLISH":
        buy += 20

    elif choch == "BEARISH":
        sell += 20

    if displacement == "BULLISH":
        buy += 20

    elif displacement == "BEARISH":
        sell += 20

    if fvg == "BULLISH":
        buy += 10

    elif fvg == "BEARISH":
        sell += 10

    if buy > sell:
        direction = "BUY"
        score = buy

    elif sell > buy:
        direction = "SELL"
        score = sell

    else:
        direction = "NO TRADE"
        score = 0

    if score < 70:
        direction = "NO TRADE"

    return {
        "buy_score": buy,
        "sell_score": sell,
        "score": score,
        "direction": direction
    }


def analyze_market(candles):

    if len(candles) < 30:

        return {
            "bias": "UNKNOWN",
            "sweep": "NONE",
            "bos": "NONE",
            "choch": "NONE",
            "displacement": "NONE",
            "fvg": "NONE",
            "score": 0,
            "direction": "NO TRADE"
        }

    swing_highs, swing_lows = find_swings(candles)

    structure = detect_structure(
        candles,
        swing_highs,
        swing_lows
    )

    sweep = detect_liquidity_sweep(
        candles,
        swing_highs,
        swing_lows
    )

    displacement = detect_displacement(candles)

    fvg = detect_fvg(candles)

    score = calculate_score(
        structure["bias"],
        sweep,
        structure["bos"],
        structure["choch"],
        displacement,
        fvg
    )

    return {
        "bias": structure["bias"],
        "sweep": sweep,
        "bos": structure["bos"],
        "choch": structure["choch"],
        "displacement": displacement,
        "fvg": fvg,
        "score": score["score"],
        "direction": score["direction"]
    }
