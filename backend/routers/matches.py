from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import MatchResult, Fixture, Tournament, TournamentStage
from schemas import MatchResultCreate
from services.nrr_engine import recalculate_team_stats

router = APIRouter(
    prefix="/matches",
    tags=["Matches"]
)

@router.get("/recent/{tournament_id}")
def recent_matches(tournament_id: int, db: Session = Depends(get_db)):
    matches = (
        db.query(MatchResult)
        .join(Fixture, MatchResult.fixture_id == Fixture.id) 
        .filter(Fixture.tournament_id == tournament_id)      
        .order_by(MatchResult.id.desc())
        .limit(6)  
        .all()
    )
    return matches

@router.get("/history/{tournament_id}")
def match_history(tournament_id: int, db: Session = Depends(get_db)):
    results = (
        db.query(MatchResult, Fixture.match_date, TournamentStage.name)
        .join(Fixture, MatchResult.fixture_id == Fixture.id)
        .join(TournamentStage, Fixture.stage_id == TournamentStage.id)
        .filter(Fixture.tournament_id == tournament_id)
        .order_by(MatchResult.id.desc())
        .all()
    )

    response = []
    for match, match_date, stage_name in results:
        response.append({
            "id": match.id,
            "fixture_id": match.fixture_id,
            "batting_team": match.batting_team,
            "bowling_team": match.bowling_team,
            
            # 👇 INTELLIGENT SWAP: Serve the Actual Score to UI if it exists 👇
            "runs_scored": match.actual_runs_scored if match.actual_runs_scored is not None else match.runs_scored,
            "overs_faced": match.actual_overs_faced if match.actual_overs_faced is not None else match.overs_faced,
            
            "wickets_lost": match.wickets_lost,
            "result": match.result,
            "date": match_date,
            "stage": stage_name,
            
            # 👇 ADDED FLAGS FOR UI BANNERS 👇
            "is_dls": match.is_dls,
            "is_tie": match.is_tie,
            "super_over_played": match.super_over_played
        })

    return response


@router.post("/result")
def submit_match_result(
    result: MatchResultCreate,  
    db: Session = Depends(get_db) 
):
    if result.team_a_wickets < 0 or result.team_a_wickets > 10:
        raise HTTPException(status_code=400, detail="Invalid Team A wickets")
        
    if result.team_b_wickets < 0 or result.team_b_wickets > 10:
        raise HTTPException(status_code=400, detail="Invalid Team B wickets")

    existing_match = db.query(MatchResult).filter(
        MatchResult.fixture_id == result.fixture_id
    ).first()

    if existing_match:
        raise HTTPException(
            status_code=400, 
            detail="Result already entered for this fixture. You cannot submit it again."
        )

    fixture = db.query(Fixture).filter(Fixture.id == result.fixture_id).first()
    if not fixture:
        raise HTTPException(status_code=404, detail="Fixture not found")

    tournament = db.query(Tournament).filter(Tournament.id == fixture.tournament_id).first()

    if result.is_tie:
        if result.super_over_played and result.super_over_winner:
            if result.super_over_winner == result.team_a_name:
                team_a_outcome = "win"
                team_b_outcome = "loss"
            else:
                team_a_outcome = "loss"
                team_b_outcome = "win"
        else:
            team_a_outcome = "tie"
            team_b_outcome = "tie"
    else:
        if result.team_a_runs > result.team_b_runs:
            team_a_outcome = "win"
            team_b_outcome = "loss"
        elif result.team_b_runs > result.team_a_runs:
            team_a_outcome = "loss"
            team_b_outcome = "win"
        else:
            team_a_outcome = "tie"
            team_b_outcome = "tie"

    # THE DLS NRR ADJUSTMENT LOGIC
    team_a_effective_runs = result.team_a_runs
    team_a_effective_overs = result.team_a_overs
    
    if result.is_dls and result.revised_target is not None and result.revised_overs is not None:
        team_a_effective_runs = result.revised_target - 1
        team_a_effective_overs = result.revised_overs

    innings_a = MatchResult(
        fixture_id=result.fixture_id,
        batting_team=result.team_a_name,
        bowling_team=result.team_b_name,
        runs_scored=team_a_effective_runs,   
        overs_faced=team_a_effective_overs,  
        
        # 👇 PRESERVE REAL INPUTS 👇
        actual_runs_scored=result.team_a_runs,
        actual_overs_faced=result.team_a_overs,
        
        wickets_lost=result.team_a_wickets,
        innings_completed=result.innings_completed,
        result=team_a_outcome,
        is_tie=result.is_tie,
        super_over_played=result.super_over_played,
        super_over_winner=result.super_over_winner,
        is_dls=result.is_dls,
        revised_target=result.revised_target,
        revised_overs=result.revised_overs
    )

    innings_b = MatchResult(
        fixture_id=result.fixture_id,
        batting_team=result.team_b_name,
        bowling_team=result.team_a_name,
        runs_scored=result.team_b_runs,
        overs_faced=result.team_b_overs,
        
        # 👇 PRESERVE REAL INPUTS 👇
        actual_runs_scored=result.team_b_runs,
        actual_overs_faced=result.team_b_overs,
        
        wickets_lost=result.team_b_wickets,
        innings_completed=result.innings_completed,
        result=team_b_outcome,
        is_tie=result.is_tie,
        super_over_played=result.super_over_played,
        super_over_winner=result.super_over_winner,
        is_dls=result.is_dls,
        revised_target=result.revised_target,
        revised_overs=result.revised_overs
    )

    db.add(innings_a)
    db.add(innings_b)

    fixture.status = "Completed"
    db.commit()

    recalculate_team_stats(tournament.id, result.team_a_name, db, fixture.overs_limit)
    recalculate_team_stats(tournament.id, result.team_b_name, db, fixture.overs_limit)

    winner_name = None
    if result.is_tie:
        if result.super_over_played:
            winner_name = result.super_over_winner
        else:
            winner_name = "Tie"
    else:
        if result.team_a_runs > result.team_b_runs:
            winner_name = result.team_a_name
        else:
            winner_name = result.team_b_name

    return {
        "message": "Match result saved successfully",
        "winner": winner_name
    }