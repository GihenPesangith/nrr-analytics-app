from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import TeamStats

router = APIRouter()

@router.get("/{team_name}")
def get_team_stats(team_name: str, db: Session = Depends(get_db)):
    # Safely query the database
    team = db.query(TeamStats).filter(TeamStats.team_name == team_name).first()

    if not team:
        # Use FastAPI's standard HTTPException for errors
        raise HTTPException(status_code=404, detail="Team not found")

    return {
        "team_name": team.team_name,
        "runs_scored": team.runs_scored,
        "overs_faced": team.overs_faced,
        "runs_conceded": team.runs_conceded,
        "overs_bowled": team.overs_bowled,
        "nrr": team.nrr,
        "points": team.points
    }