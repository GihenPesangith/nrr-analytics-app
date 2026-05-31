from fastapi import APIRouter

from database import SessionLocal

from models import NRRHistory

router = APIRouter()

@router.get("/{team_name}")

def get_history(
    team_name: str
):

    db = SessionLocal()

    history = db.query(

        NRRHistory

    ).filter(

        NRRHistory.team_name
        == team_name

    ).order_by(

        NRRHistory.match_number

    ).all()

    return history