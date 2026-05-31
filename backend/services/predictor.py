from services.nrr_engine import (
    calculate_nrr,
    overs_to_decimal
)

def required_run_rate(
    target: int,
    current_score: int,
    overs_remaining: float
) -> float:
    """
    Official required run rate.
    """
    # Convert cricket overs to standard decimal before math
    overs_remaining = overs_to_decimal(overs_remaining)

    if overs_remaining <= 0:
        return 0

    runs_needed = target - current_score

    # Returns 0 if the target is already reached
    if runs_needed <= 0:
        return 0

    rrr = runs_needed / overs_remaining

    return round(rrr, 2)


def predict_nrr_after_chase(
    current_runs_scored,
    current_overs_faced,
    current_runs_conceded,
    current_overs_bowled,
    target_score,
    chase_overs
):
    """
    Predict NRR after successful chase.
    """
    new_runs_scored = current_runs_scored + target_score

    new_overs_faced = (
        current_overs_faced +
        overs_to_decimal(chase_overs)
    )

    predicted_nrr = calculate_nrr(
        runs_scored=new_runs_scored,
        overs_faced=new_overs_faced,
        runs_conceded=current_runs_conceded,
        overs_bowled=current_overs_bowled
    )

    return predicted_nrr


def next_ball_over(over_value: float) -> float:
    """
    Move to next legal cricket ball.
    """
    over_str = f"{over_value:.1f}"
    full, ball = over_str.split(".")
    
    full = int(full)
    ball = int(ball)
    
    ball += 1
    
    if ball >= 6:
        full += 1
        ball = 0
        
    return float(f"{full}.{ball}")


def max_overs_to_surpass_nrr(
    current_team_nrr,
    target_team_nrr,
    current_runs_scored,
    current_overs_faced,
    current_runs_conceded,
    current_overs_bowled,
    target_score,
    max_overs=20
):
    """
    Find maximum overs allowed to surpass another team's NRR.
    """
    best_overs = None

    low = 1.0
    high = float(max_overs)
    overs = low

    while overs <= high:
        predicted_nrr = predict_nrr_after_chase(
            current_runs_scored,
            current_overs_faced,
            current_runs_conceded,
            current_overs_bowled,
            target_score,
            overs
        )

        if predicted_nrr > target_team_nrr:
            best_overs = overs

        # Move to the exact next legal cricket delivery
        overs = next_ball_over(overs)

    return best_overs


def minimum_runs_to_surpass_nrr(
    current_team_nrr,
    target_team_nrr,
    current_runs_scored,
    current_overs_faced,
    current_runs_conceded,
    current_overs_bowled,
    projected_score,
    max_overs=20
):
    """
    Find minimum win margin needed
    to surpass target NRR.
    """
    for margin in range(1, 201):

        opponent_score = projected_score - margin

        predicted_nrr = calculate_nrr(
            runs_scored=current_runs_scored + projected_score,
            overs_faced=current_overs_faced + max_overs,
            runs_conceded=current_runs_conceded + opponent_score,
            overs_bowled=current_overs_bowled + max_overs
        )

        if predicted_nrr > target_team_nrr:
            return margin

    return None