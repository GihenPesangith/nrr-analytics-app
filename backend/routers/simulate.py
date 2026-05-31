from fastapi import APIRouter

from services.simulator import (
    simulate_batting_first,
    simulate_chase_scenario,
    qualification_scenarios
)

router = APIRouter(
    prefix="/simulate",
    tags=["Scenario Simulation"]
)

@router.post("/batting-first")
def batting_first_simulation(data: dict):
    result = simulate_batting_first(
        current_runs_scored=data["current_runs_scored"],
        current_overs_faced=data["current_overs_faced"],
        current_runs_conceded=data["current_runs_conceded"],
        current_overs_bowled=data["current_overs_bowled"],
        projected_score=data["projected_score"],
        target_nrr=data["target_nrr"],
        max_overs=data.get("max_overs", 20)
    )
    return result


@router.post("/chasing")
def chasing_simulation(data: dict):
    result = simulate_chase_scenario(
        current_runs_scored=data["current_runs_scored"],
        current_overs_faced=data["current_overs_faced"],
        current_runs_conceded=data["current_runs_conceded"],
        current_overs_bowled=data["current_overs_bowled"],
        target_score=data["target_score"],
        desired_nrr=data["desired_nrr"],
        max_overs=data.get("max_overs", 20)
    )
    return result


@router.post("/qualify")
def qualification_prediction(data: dict):
    result = qualification_scenarios(
        team_name=data["team_name"],
        remaining_matches=data["remaining_matches"]
    )
    return result