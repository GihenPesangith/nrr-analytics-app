import itertools
from services.nrr_engine import calculate_nrr, overs_to_decimal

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


def simulate_batting_first(
    current_runs_scored: int,
    current_overs_faced: float,
    current_runs_conceded: int,
    current_overs_bowled: float,
    projected_score: int,
    target_nrr: float,
    max_overs: int = 20
):
    """
    Simulate batting-first scenarios.
    Find minimum win margin needed.
    """
    for margin in range(1, 201):
        opponent_score = projected_score - margin

        predicted_nrr = calculate_nrr(
            runs_scored=current_runs_scored + projected_score,
            overs_faced=current_overs_faced + max_overs,
            runs_conceded=current_runs_conceded + opponent_score,
            overs_bowled=current_overs_bowled + max_overs
        )

        if predicted_nrr >= target_nrr:
            return {
                "required_margin": margin,
                "predicted_nrr": round(predicted_nrr, 3)
            }

    return None


def simulate_chase_scenario(
    current_runs_scored: int,
    current_overs_faced: float,
    current_runs_conceded: int,
    current_overs_bowled: float,
    target_score: int,
    desired_nrr: float,
    max_overs: int = 20
):
    """
    Simulate chase completion overs
    needed to achieve desired NRR.
    """
    overs = 0.1  # Start checking from the very first ball

    while overs <= max_overs:
        predicted_nrr = calculate_nrr(
            runs_scored=current_runs_scored + target_score,
            overs_faced=(
                current_overs_faced +
                overs_to_decimal(overs)
            ),
            runs_conceded=current_runs_conceded,
            overs_bowled=current_overs_bowled
        )

        if predicted_nrr >= desired_nrr:
            return {
                "required_overs": overs,
                "predicted_nrr": round(predicted_nrr, 3)
            }
            
        # Move forward using your new function
        overs = next_ball_over(overs)

    return None


def qualification_scenarios(
    team_name: str,
    remaining_matches: list
):
    """
    Generate possible qualification combinations.
    """
    scenarios = []

    outcomes = list(
        itertools.product(
            ["win", "loss"],
            repeat=len(remaining_matches)
        )
    )

    for outcome_set in outcomes:
        wins = outcome_set.count("win")
        losses = outcome_set.count("loss")

        qualification_possible = wins >= (len(remaining_matches) // 2)

        scenarios.append({
            "outcomes": outcome_set,
            "wins": wins,
            "losses": losses,
            "qualification_possible": qualification_possible
        })

    return scenarios