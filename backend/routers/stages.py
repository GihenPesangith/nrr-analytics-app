from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import SessionLocal
from models import TournamentStage

router = APIRouter(
    prefix="/stages",
    tags=["Stages"]
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/{tournament_id}")
def get_stages(tournament_id: int, db: Session = Depends(get_db)):
    return (
        db.query(TournamentStage)
        .filter(TournamentStage.tournament_id == tournament_id)
        .order_by(TournamentStage.order)
        .all()
    )