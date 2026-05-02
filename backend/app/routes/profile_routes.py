from collections import Counter
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import User, Event, EventBatch
from app.schemas import ProfileResponse, CategoryStat
from app.auth import get_current_user

router = APIRouter(prefix="/me", tags=["profile"])


def _utc_iso_z(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)
    return dt.isoformat().replace("+00:00", "Z")


@router.get("/profile", response_model=ProfileResponse)
def get_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    events = db.query(Event).filter(Event.user_id == current_user.id).all()

    category_dwell: dict[str, int] = {}
    time_segment_counts: Counter = Counter()
    total_dwell = 0

    for ev in events:
        category_dwell[ev.category] = category_dwell.get(ev.category, 0) + ev.dwell_ms
        time_segment_counts[ev.time_segment] += 1
        total_dwell += ev.dwell_ms

    sorted_cats = sorted(category_dwell.items(), key=lambda x: x[1], reverse=True)[:5]
    top_categories = [CategoryStat(category=cat, total_dwell_ms=ms) for cat, ms in sorted_cats]

    peak_time = time_segment_counts.most_common(1)[0][0] if time_segment_counts else None

    last_batch = (
        db.query(func.max(EventBatch.received_at))
        .filter(EventBatch.user_id == current_user.id)
        .scalar()
    )
    last_sync = _utc_iso_z(last_batch) if last_batch else None

    return ProfileResponse(
        email=current_user.email,
        top_categories=top_categories,
        peak_time_segment=peak_time,
        total_dwell_ms=total_dwell,
        last_sync=last_sync,
    )
