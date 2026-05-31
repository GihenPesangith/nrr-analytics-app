from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Tournament, Team, TeamStats, TournamentStage
from schemas import TournamentCreate

router = APIRouter(
    prefix="/tournaments",
    tags=["Tournaments"]
)

@router.get("/{tournament_id}/teams")
def get_tournament_teams(
    tournament_id: int,
    db: Session = Depends(get_db)
):
    teams = db.query(Team).filter(
        Team.tournament_id == tournament_id
    ).all()
    return teams


@router.post("/")
def create_tournament(
    tournament: TournamentCreate,
    db: Session = Depends(get_db)
):
    new_tournament = Tournament(
        name=tournament.name,
        format=tournament.format_type,  
        max_overs=tournament.max_overs
    )

    db.add(new_tournament)
    db.commit()
    db.refresh(new_tournament)

    # Create tournament stages
    for stage in tournament.stages:
        db_stage = TournamentStage(
            tournament_id=new_tournament.id,
            name=stage.name,
            stage_type=stage.stage_type,
            order=stage.order,
            qualification_count=stage.qualification_count,
            qualification_position_start=stage.qualification_position_start,
            qualification_position_end=stage.qualification_position_end
        )
        db.add(db_stage)

    # Create teams + empty stats
    for team_name in tournament.teams:
        team = Team(
            tournament_id=new_tournament.id,
            name=team_name
        )
        stats = TeamStats(
            tournament_id=new_tournament.id,
            team_name=team_name
        )
        db.add(team)
        db.add(stats)

    db.commit()

    return {
        "message": "Tournament created successfully",
        "tournament_id": new_tournament.id
    }


@router.get("/")
def get_tournaments(db: Session = Depends(get_db)):
    tournaments = db.query(Tournament).all()
    return tournaments


# 👇 NEW DELETE TOURNAMENT ROUTE 👇
@router.delete("/{tournament_id}")
def delete_tournament(
    tournament_id: int,
    db: Session = Depends(get_db)
):
    tournament = (
        db.query(Tournament)
        .filter(Tournament.id == tournament_id)
        .first()
    )

    if not tournament:
        raise HTTPException(
            status_code=404,
            detail="Tournament not found"
        )

    db.delete(tournament)
    db.commit()

    return {
        "message": "Tournament deleted successfully"
    }