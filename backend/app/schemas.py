from pydantic import BaseModel, EmailStr
from typing import Optional


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class AuthResponse(BaseModel):
    token: str
    email: str


class EventIn(BaseModel):
    domain: str
    dwell_ms: int
    time_segment: str
    session_id: str

class EventBatchIn(BaseModel):
    batch_id: str
    events: list[EventIn]

class EventBatchResponse(BaseModel):
    status: str
    ingested: int


class CategoryStat(BaseModel):
    category: str
    total_dwell_ms: int

class ProfileResponse(BaseModel):
    email: str
    top_categories: list[CategoryStat]
    peak_time_segment: Optional[str] = None
    total_dwell_ms: int
    last_sync: Optional[str] = None


class MatchResult(BaseModel):
    user_id: int
    email: str
    score: float
    explanation: str

class MatchesResponse(BaseModel):
    matches: list[MatchResult]
