from app.database import engine, SessionLocal, Base
from app.models import BlockedDomain

BLOCKED_DOMAINS = [
    "chase.com",
    "bankofamerica.com",
    "wellsfargo.com",
    "citibank.com",
    "capitalone.com",
    "paypal.com",
    "venmo.com",
    "mint.com",
    "schwab.com",
    "fidelity.com",
    "myhealth.va.gov",
    "mychart.com",
    "pornhub.com",
    "xvideos.com",
    "xnxx.com",
    "xhamster.com",
    "redtube.com",
    "draftkings.com",
    "fanduel.com",
    "bet365.com",
]


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        for domain in BLOCKED_DOMAINS:
            exists = db.query(BlockedDomain).filter_by(domain=domain).first()
            if not exists:
                db.add(BlockedDomain(domain=domain))
        db.commit()
        print(f"Seeded {len(BLOCKED_DOMAINS)} blocked domains.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
