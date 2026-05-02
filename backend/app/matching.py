import math
from sqlalchemy.orm import Session
from app.models import Event

TIME_SEGMENTS = ["morning", "afternoon", "evening", "night"]

CAT_WEIGHT = 0.7
TIME_WEIGHT = 0.3


def _cosine_similarity(vec_a: dict | list, vec_b: dict | list) -> float:
    if isinstance(vec_a, dict) and isinstance(vec_b, dict):
        all_keys = set(vec_a) | set(vec_b)
        dot = sum(vec_a.get(k, 0) * vec_b.get(k, 0) for k in all_keys)
        mag_a = math.sqrt(sum(v ** 2 for v in vec_a.values()))
        mag_b = math.sqrt(sum(v ** 2 for v in vec_b.values()))
    else:
        dot = sum(a * b for a, b in zip(vec_a, vec_b))
        mag_a = math.sqrt(sum(a ** 2 for a in vec_a))
        mag_b = math.sqrt(sum(b ** 2 for b in vec_b))

    if mag_a == 0 or mag_b == 0:
        return 0.0
    return dot / (mag_a * mag_b)


def _build_profile(events: list[Event]) -> tuple[dict[str, int], list[int]]:
    cat_dwell: dict[str, int] = {}
    time_dwell = {seg: 0 for seg in TIME_SEGMENTS}

    for ev in events:
        cat_dwell[ev.category] = cat_dwell.get(ev.category, 0) + ev.dwell_ms
        if ev.time_segment in time_dwell:
            time_dwell[ev.time_segment] += ev.dwell_ms

    time_vec = [time_dwell[seg] for seg in TIME_SEGMENTS]
    return cat_dwell, time_vec


def _generate_explanation(
    cat_a: dict[str, int],
    cat_b: dict[str, int],
    time_a: list[int],
    time_b: list[int],
) -> str:
    shared_cats = set(cat_a) & set(cat_b)
    if shared_cats:
        top_shared = max(shared_cats, key=lambda c: cat_a.get(c, 0) + cat_b.get(c, 0))
    else:
        top_shared = None

    peak_a = TIME_SEGMENTS[time_a.index(max(time_a))] if any(time_a) else None
    peak_b = TIME_SEGMENTS[time_b.index(max(time_b))] if any(time_b) else None

    parts = []
    if top_shared:
        parts.append(f"You both spend significant time on {top_shared}")
    if peak_a and peak_a == peak_b:
        parts.append(f"mostly in the {peak_a}")
    elif peak_b:
        parts.append(f"they are most active in the {peak_b}")

    if parts:
        return ", ".join(parts) + "."
    return "You have similar browsing patterns."


def find_matches(
    current_user_id: int,
    db: Session,
    strictness: float = 0.5,
    limit: int = 5,
) -> list[dict]:
    my_events = db.query(Event).filter(Event.user_id == current_user_id).all()
    if not my_events:
        return []

    my_cats, my_time = _build_profile(my_events)

    other_user_ids = (
        db.query(Event.user_id)
        .filter(Event.user_id != current_user_id)
        .distinct()
        .all()
    )

    results = []
    for (uid,) in other_user_ids:
        their_events = db.query(Event).filter(Event.user_id == uid).all()
        their_cats, their_time = _build_profile(their_events)

        cat_sim = _cosine_similarity(my_cats, their_cats)
        time_sim = _cosine_similarity(my_time, their_time)
        score = CAT_WEIGHT * cat_sim + TIME_WEIGHT * time_sim

        if score >= strictness:
            explanation = _generate_explanation(my_cats, their_cats, my_time, their_time)
            results.append({
                "user_id": uid,
                "score": round(score, 4),
                "explanation": explanation,
            })

    results.sort(key=lambda r: r["score"], reverse=True)
    return results[:limit]
