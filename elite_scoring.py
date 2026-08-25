# ==========================================
# AurumX Elite Scoring Engine V3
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
    # 25 points
    # ==========================================

    buy += add_direction_score(
        h4.get("bias"),
        "BULLISH",
        25
    )

    sell += add_direction_score(
        h4.get("bias"),
        "BEARISH",
        25
    )

    # ==========================================
    # 1H — Confirmation
    # 20 points
    # ==========================================

    buy += add_direction_score(
        h1.get("bias"),
        "BULLISH",
        20
    )

    sell += add_direction_score(
        h1.get("bias"),
        "BEARISH",
        20
    )

    # ==========================================
    # 15M — Entry Bias
    # 15 points
    # ==========================================

    buy += add_direction_score(
        m15.get("bias"),
        "BULLISH",
        15
    )

    sell += add_direction_score(
        m15.get("bias"),
        "BEARISH",
        15
    )

    # ==========================================
    # 15M — CHoCH
    # 15 points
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
    # 15M — BOS
    # 10 points
    # ==========================================

    buy += add_direction_score(
        m15.get("bos"),
        "BULLISH",
        10
    )

    sell += add_direction_score(
        m15.get("bos"),
        "BEARISH",
        10
    )

    # ==========================================
    # 15M — Liquidity Sweep
    # 5 points
    # ==========================================

    buy += add_direction_score(
        m15.get("sweep"),
        "BULLISH",
        5
    )

    sell += add_direction_score(
        m15.get("sweep"),
        "BEARISH",
        5
    )

    # ==========================================
    # 15M — Displacement
    # 5 points
    # ==========================================

    buy += add_direction_score(
        m15.get("displacement"),
        "BULLISH",
        5
    )

    sell += add_direction_score(
        m15.get("displacement"),
        "BEARISH",
        5
    )

    # ==========================================
    # 15M — FVG
    # 5 points
    # ==========================================

    buy += add_direction_score(
        m15.get("fvg"),
        "BULLISH",
        5
    )

    sell += add_direction_score(
        m15.get("fvg"),
        "BEARISH",
        5
    )

    return buy, sell


def get_signal(buy_score, sell_score, h4, h1, m15):

    difference = abs(
        buy_score - sell_score
    )

    h4_bias = h4.get("bias")
    h1_bias = h1.get("bias")

    m15_bos = m15.get("bos")
    m15_choch = m15.get("choch")

    bullish_htf = (
        h4_bias == "BULLISH"
        and h1_bias == "BULLISH"
    )

    bearish_htf = (
        h4_bias == "BEARISH"
        and h1_bias == "BEARISH"
    )

    bullish_entry = (
        (
            m15_bos == "BULLISH"
            or m15_choch == "BULLISH"
        )
        and m15.get("displacement") == "BULLISH"
    )

    bearish_entry = (
        (
            m15_bos == "BEARISH"
            or m15_choch == "BEARISH"
        )
        and m15.get("displacement") == "BEARISH"
    )

    if (
        buy_score >= MIN_SIGNAL_SCORE
        and buy_score > sell_score
        and difference >= MIN_SCORE_DIFFERENCE
        and bullish_htf
        and bullish_entry
    ):
        return "BUY"

    if (
        sell_score >= MIN_SIGNAL_SCORE
        and sell_score > buy_score
        and difference >= MIN_SCORE_DIFFERENCE
        and bearish_htf
        and bearish_entry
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
        sell_score,
        h4,
        h1,
        m15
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
