import tldextract
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Event, EventBatch, BlockedDomain
from app.schemas import EventBatchIn, EventBatchResponse
from app.auth import get_current_user
from app.domain_categories import get_category

router = APIRouter(prefix="/events", tags=["events"])

VALID_TIME_SEGMENTS = {"morning", "afternoon", "evening", "night"}


def extract_domain(raw_domain: str) -> str:
    ext = tldextract.extract(raw_domain)
    if ext.domain and ext.suffix:
        return f"{ext.domain}.{ext.suffix}"
    return raw_domain.lower().strip()


@router.post("/batch", response_model=EventBatchResponse)
def ingest_batch(
    body: EventBatchIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = db.query(EventBatch).filter(EventBatch.batch_id == body.batch_id).first()
    if existing:
        return EventBatchResponse(status="duplicate", ingested=0)

    blocked = {bd.domain for bd in db.query(BlockedDomain).all()}

    ingested = 0
    for ev in body.events:
        domain = extract_domain(ev.domain)

        if domain in blocked:
            continue

        if ev.time_segment not in VALID_TIME_SEGMENTS:
            continue

        if ev.dwell_ms <= 0:
            continue

        category = get_category(domain)
        event = Event(
            user_id=current_user.id,
            domain=domain,
            category=category,
            dwell_ms=ev.dwell_ms,
            time_segment=ev.time_segment,
            session_id=ev.session_id,
        )
        db.add(event)
        ingested += 1

    batch = EventBatch(batch_id=body.batch_id, user_id=current_user.id)
    db.add(batch)
    db.commit()

    return EventBatchResponse(status="ok", ingested=ingested)
