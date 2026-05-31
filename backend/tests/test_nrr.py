from services.nrr_engine import (
    overs_to_decimal,
    decimal_to_overs,
    get_effective_overs,
    calculate_nrr
)


def test_overs_conversion():

    assert overs_to_decimal(19.3) == 19.5
    assert overs_to_decimal(17.2) == 17.333333333333332


def test_decimal_conversion():

    assert decimal_to_overs(19.5) == "19.3"


def test_all_out_rule():

    assert get_effective_overs(
        overs_batted=17.4,
        wickets_lost=10,
        max_overs=20
    ) == 20

    assert get_effective_overs(
        overs_batted=18.2,
        wickets_lost=5,
        max_overs=20
    ) == 18.2


def test_nrr():

    nrr = calculate_nrr(
        runs_scored=180,
        overs_faced=20,
        runs_conceded=150,
        overs_bowled=20
    )

    assert nrr == 1.5