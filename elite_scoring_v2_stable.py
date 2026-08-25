# ==========================================
# AurumX Elite Scoring Engine V2
# ==========================================

MIN_SIGNAL_SCORE = 70
MIN_SCORE_DIFFERENCE = 15


def add_direction_score(value, direction, points):
    if value == direction:
        return points
    return 0


def calculate_scores(h4, h1, m15):

    buy = 0
    sell = 0

    # ==========================================
    # 4H — HTF Bias
    # وزن: 30
    # ==========================================

    buy += add_direction_score(
        h4.get("bias"),
        "BULLISH",
        30
    )

    sell += add_direction_score(
        h4.get("bias"),
        "BEARISH",
        30
    )

    # ==========================================
    # 1H — Confirmation
    # وزن: 25
    # ==========================================

    buy += add_direction_score(
        h1.get("bias"),
        "BULLISH",
        25
    )

    sell += add_direction_score(
        h1.get("bias"),
        "BEARISH",
        25
    )

    # ==========================================
    # 15M — Entry Bias
    # وزن: 20
    # ==========================================

    buy += add_direction_score(
        m15.get("bias"),
        "BULLISH",
        20
    )

    sell += add_direction_score(
        m15.get("bias"),
        "BEARISH",
        20
    )

    # ==========================================
    # 15M — CHoCH
    # وزن: 15
    # ==========================================

    buy += add_direction_score(
        m15.get("choch"),
        "BULLISH",
        15
    )

    sell += add_direction_score(
        m15.get("choch"),
        "BEARISH",
        15
    )

    # ==========================================
    # 15M — Displacement
    # وزن: 10
    # ==========================================

    buy += add_direction_score(
        m15.get("displacement"),
        "BULLISH",
        10
    )

    sell += add_direction_score(
        m15.get("displacement"),
        "BEARISH",
        10
    )

    return buy, sell


def get_signal(buy_score, sell_score):

    difference = abs(
        buy_score - sell_score
    )

    if (
        buy_score >= MIN_SIGNAL_SCORE
        and buy_score > sell_score
        and difference >= MIN_SCORE_DIFFERENCE
    ):
        return "BUY"

    if (
        sell_score >= MIN_SIGNAL_SCORE
        and sell_score > buy_score
        and difference >= MIN_SCORE_DIFFERENCE
    ):
        return "SELL"

    return "NO TRADE"


def get_score_label(score):

    if score >= 90:
        return "A+"

    if score >= 80:
        return "A"

    if score >= 70:
        return "B"

    if score >= 60:
        return "WATCH"

    return "NO TRADE"


def build_score(h4, h1, m15):

    buy_score, sell_score = calculate_scores(
        h4,
        h1,
        m15
    )

    signal = get_signal(
        buy_score,
        sell_score
    )

    elite_score = max(
        buy_score,
        sell_score
    )

    return {
        "buy_score": buy_score,
        "sell_score": sell_score,
        "elite_score": elite_score,
        "label": get_score_label(
            elite_score
        ),
        "signal": signal
    }
