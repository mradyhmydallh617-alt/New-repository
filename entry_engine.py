# ==========================================
# AurumX Entry Engine V2
# ==========================================

MIN_ENTRY_SCORE = 80


def build_entry_reason(h4, h1, m15, signal):
    missing = []

    if signal == "BUY":
        if h4.get("bias") != "BULLISH":
            missing.append("4H bullish bias")

        if h1.get("bias") != "BULLISH":
            missing.append("1H bullish confirmation")

        if m15.get("bias") != "BULLISH":
            missing.append("15M bullish bias")

        if not (
            m15.get("bos") == "BULLISH"
            or m15.get("choch") == "BULLISH"
        ):
            missing.append("15M BOS/CHoCH")

        if m15.get("displacement") != "BULLISH":
            missing.append("15M bullish displacement")

        if m15.get("fvg") != "BULLISH":
            missing.append("15M bullish FVG")

    elif signal == "SELL":
        if h4.get("bias") != "BEARISH":
            missing.append("4H bearish bias")

        if h1.get("bias") != "BEARISH":
            missing.append("1H bearish confirmation")

        if m15.get("bias") != "BEARISH":
            missing.append("15M bearish bias")

        if not (
            m15.get("bos") == "BEARISH"
            or m15.get("choch") == "BEARISH"
        ):
            missing.append("15M BOS/CHoCH")

        if m15.get("displacement") != "BEARISH":
            missing.append("15M bearish displacement")

        if m15.get("fvg") != "BEARISH":
            missing.append("15M bearish FVG")

    else:
        # حتی وقتی Score Engine سیگنال را NO TRADE کرده،
        # جهت غالب را از امتیازها برای توضیح وضعیت پیدا می‌کنیم.
        return None

    if missing:
        return ", ".join(missing) + " missing"

    return "All entry conditions aligned"


def check_entry(h4, h1, m15, score_result):

    signal = score_result.get("signal")
    score = score_result.get("elite_score", 0)

    # ==========================================
    # Score Gate
    # ==========================================

    if score < MIN_ENTRY_SCORE:

        missing = []

        # Determine directional context independently from score signal.
        # This allows the engine to explain which condition is missing
        # even when the score engine returns NO TRADE.

        bullish_context = (
            h4.get("bias") == "BULLISH"
            and h1.get("bias") == "BULLISH"
            and m15.get("bias") == "BULLISH"
        )

        bearish_context = (
            h4.get("bias") == "BEARISH"
            and h1.get("bias") == "BEARISH"
            and m15.get("bias") == "BEARISH"
        )

        if signal == "BUY" or bullish_context:
            if h4.get("bias") != "BULLISH":
                missing.append("4H bullish bias")

            if h1.get("bias") != "BULLISH":
                missing.append("1H bullish confirmation")

            if m15.get("bias") != "BULLISH":
                missing.append("15M bullish bias")

            if not (
                m15.get("bos") == "BULLISH"
                or m15.get("choch") == "BULLISH"
            ):
                missing.append("15M BOS/CHoCH")

            if m15.get("displacement") != "BULLISH":
                missing.append("15M bullish displacement")

            if m15.get("fvg") != "BULLISH":
                missing.append("15M bullish FVG")

        elif signal == "SELL" or bearish_context:
            if h4.get("bias") != "BEARISH":
                missing.append("4H bearish bias")

            if h1.get("bias") != "BEARISH":
                missing.append("1H bearish confirmation")

            if m15.get("bias") != "BEARISH":
                missing.append("15M bearish bias")

            if not (
                m15.get("bos") == "BEARISH"
                or m15.get("choch") == "BEARISH"
            ):
                missing.append("15M BOS/CHoCH")

            if m15.get("displacement") != "BEARISH":
                missing.append("15M bearish displacement")

            if m15.get("fvg") != "BEARISH":
                missing.append("15M bearish FVG")

        if missing:
            return {
                "entry": False,
                "reason": (
                    f"Score {score}/100 — blocked | "
                    f"Missing: {", ".join(missing)}"
                )
            }

        return {
            "entry": False,
            "reason": (
                f"Score {score}/100 — blocked | "
                f"minimum entry score is {MIN_ENTRY_SCORE}"
            )
        }

    # ==========================================
    # BUY
    # ==========================================

    if signal == "BUY":

        if h4.get("bias") != "BULLISH":
            return {
                "entry": False,
                "reason": "4H bullish bias missing"
            }

        if h1.get("bias") != "BULLISH":
            return {
                "entry": False,
                "reason": "1H bullish confirmation missing"
            }

        if m15.get("bias") != "BULLISH":
            return {
                "entry": False,
                "reason": "15M bullish bias missing"
            }

        if not (
            m15.get("bos") == "BULLISH"
            or m15.get("choch") == "BULLISH"
        ):
            return {
                "entry": False,
                "reason": "15M bullish BOS/CHoCH missing"
            }

        if m15.get("displacement") != "BULLISH":
            return {
                "entry": False,
                "reason": "15M bullish displacement missing"
            }

        if m15.get("fvg") != "BULLISH":
            return {
                "entry": False,
                "reason": "15M bullish FVG missing"
            }

        return {
            "entry": True,
            "reason": "BUY entry confirmed — all conditions aligned"
        }

    # ==========================================
    # SELL
    # ==========================================

    if signal == "SELL":

        if h4.get("bias") != "BEARISH":
            return {
                "entry": False,
                "reason": "4H bearish bias missing"
            }

        if h1.get("bias") != "BEARISH":
            return {
                "entry": False,
                "reason": "1H bearish confirmation missing"
            }

        if m15.get("bias") != "BEARISH":
            return {
                "entry": False,
                "reason": "15M bearish bias missing"
            }

        if not (
            m15.get("bos") == "BEARISH"
            or m15.get("choch") == "BEARISH"
        ):
            return {
                "entry": False,
                "reason": "15M bearish BOS/CHoCH missing"
            }

        if m15.get("displacement") != "BEARISH":
            return {
                "entry": False,
                "reason": "15M bearish displacement missing"
            }

        if m15.get("fvg") != "BEARISH":
            return {
                "entry": False,
                "reason": "15M bearish FVG missing"
            }

        return {
            "entry": True,
            "reason": "SELL entry confirmed — all conditions aligned"
        }

    # ==========================================
    # NO SIGNAL
    # ==========================================

    return {
        "entry": False,
        "reason": "No valid directional signal"
    }
