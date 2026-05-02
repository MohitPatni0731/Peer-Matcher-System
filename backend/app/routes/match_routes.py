from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Event, EventBatch
from app.schemas import MatchResult, MatchesResponse
from app.auth import get_current_user
from app.matching import find_matches

router = APIRouter(prefix="/me", tags=["matching"])


@router.get("/matches", response_model=MatchesResponse)
def get_matches(
    strictness: float = Query(default=0.5, ge=0.0, le=1.0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    raw_matches = find_matches(current_user.id, db, strictness=strictness)

    results = []
    for m in raw_matches:
        matched_user = db.query(User).filter(User.id == m["user_id"]).first()
        email = matched_user.email if matched_user else "unknown"
        results.append(
            MatchResult(
                user_id=m["user_id"],
                email=email,
                score=m["score"],
                explanation=m["explanation"],
            )
        )

    return MatchesResponse(matches=results)


@router.delete("/data")
def delete_my_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.query(Event).filter(Event.user_id == current_user.id).delete()
    db.query(EventBatch).filter(EventBatch.user_id == current_user.id).delete()
    db.query(User).filter(User.id == current_user.id).delete()
    db.commit()
    return {"status": "deleted"}
