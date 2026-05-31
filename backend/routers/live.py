from fastapi import APIRouter
from pydantic import BaseModel

from services.predictor import (
    required_run_rate,
    max_overs_to_surpass_nrr,
    minimum_runs_to_surpass_nrr
)

router = APIRouter(
    prefix="/live",
    tags=["Live Prediction"]
)

# 1. Define your expected payload structure
class PredictionRequest(BaseModel):
    target: int
    current_score: int
    overs_remaining: float
    current_team_nrr: float
    target_team_nrr: float
    current_runs_scored: int
    current_overs_faced: float
    current_runs_conceded: int
    current_overs_bowled: float

# 2. Use the model in your route
@router.post("/predict")
def live_prediction(data: PredictionRequest):
    
    rrr = required_run_rate(
        data.target,
        data.current_score,
        data.overs_remaining
    )

    max_overs = max_overs_to_surpass_nrr(
        current_team_nrr=data.current_team_nrr,
        target_team_nrr=data.target_team_nrr,
        current_runs_scored=data.current_runs_scored,
        current_overs_faced=data.current_overs_faced,
        current_runs_conceded=data.current_runs_conceded,
        current_overs_bowled=data.current_overs_bowled,
        target_score=data.target
    )

    minimum_margin = minimum_runs_to_surpass_nrr(
        current_team_nrr=data.current_team_nrr,
        target_team_nrr=data.target_team_nrr,
        current_runs_scored=data.current_runs_scored,
        current_overs_faced=data.current_overs_faced,
        current_runs_conceded=data.current_runs_conceded,
        current_overs_bowled=data.current_overs_bowled,
        projected_score=data.target
    )

    return {
        "required_run_rate": rrr,
        "maximum_overs_to_improve_nrr": max_overs,
        "minimum_runs_margin": minimum_margin
    }