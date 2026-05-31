from services.nrr_engine import (
    overs_to_decimal,
    decimal_to_overs,
    calculate_nrr,
    get_effective_overs
)

from services.simulator import (
    simulate_batting_first,
    simulate_chase_scenario,
    qualification_scenarios
)

from services.predictor import (
    required_run_rate
) 

print("\nOVERS CONVERSION TESTS")

print(
    overs_to_decimal(19.3)
)

print(
    overs_to_decimal(17.5)
)

print(
    decimal_to_overs(19.5)
)

print(
    decimal_to_overs(17.833333)
)

print("\nCHASE SIMULATOR TEST")

print(
    simulate_chase_scenario(
        current_runs_scored=700,
        current_overs_faced=100,
        current_runs_conceded=650,
        current_overs_bowled=100,
        target_score=180,
        desired_nrr=0.7
    )
)

# 👇 NEW WIN MARGIN TEST ADDED HERE 👇
print("\nWIN MARGIN TEST")

print(
    simulate_batting_first(
        current_runs_scored=700,
        current_overs_faced=100,
        current_runs_conceded=650,
        current_overs_bowled=100,
        projected_score=190,
        target_nrr=0.8
    )
)
# 👆 ------------------------------ 👆