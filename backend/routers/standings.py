from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import TeamStats

router = APIRouter(
    prefix="/standings",
    tags=["Standings"]
)


@router.get("/{tournament_id}")
def get_standings(
    tournament_id: int,
    db: Session = Depends(get_db)
):

    standings = db.query(TeamStats).filter(
        TeamStats.tournament_id == tournament_id
    ).order_by(
        TeamStats.points.desc(),
        TeamStats.nrr.desc()
    ).all()

    return standings