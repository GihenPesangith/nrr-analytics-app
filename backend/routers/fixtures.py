from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
# 👇 NEW: IMPORT TOURNAMENT STAGE 👇
from models import Fixture, TournamentStage
from schemas import FixtureCreate

router = APIRouter(
    prefix="/fixtures",
    tags=["Fixtures"]
)


@router.post("/")
def create_fixture(
    fixture: FixtureCreate,
    db: Session = Depends(get_db)
):

    new_fixture = Fixture(
        tournament_id=fixture.tournament_id,
        stage_id=fixture.stage_id,  # 👇 NEW: ADDED STAGE ID 👇
        team_a=fixture.team_a,
        team_b=fixture.team_b,
        match_date=fixture.match_date,
        match_time=fixture.match_time, # 👇 NEW: ADDED MATCH TIME 👇
        venue=fixture.venue,           # 👇 NEW: ADDED VENUE 👇
        overs_limit=fixture.overs_limit
    )

    db.add(new_fixture)
    db.commit()
    db.refresh(new_fixture)

    return {
        "message": "Fixture created successfully",
        "fixture": new_fixture
    }


@router.get("/{tournament_id}")
def get_fixtures(
    tournament_id: int,
    db: Session = Depends(get_db)
):
    # 👇 NEW: JOIN FIXTURE WITH TOURNAMENT STAGE 👇
    fixtures = (
        db.query(Fixture, TournamentStage.name)
        .join(TournamentStage, Fixture.stage_id == TournamentStage.id)
        .filter(Fixture.tournament_id == tournament_id)
        .all()
    )

    # 👇 NEW: FORMAT RESPONSE WITH CORRECT FIELD NAMES 👇
    result = []
    for fixture, stage_name in fixtures:
        result.append({
            "id": fixture.id,
            "tournament_id": fixture.tournament_id,
            "stage_id": fixture.stage_id,
            "team_a": fixture.team_a,
            "team_b": fixture.team_b,
            "match_date": fixture.match_date,
            "match_time": fixture.match_time, # 👇 NEW: ADDED MATCH TIME 👇
            "venue": fixture.venue,           # 👇 NEW: ADDED VENUE 👇
            "overs_limit": fixture.overs_limit,
            "status": fixture.status,
            "stage": stage_name  # The freshly joined stage name!
        })

    return result