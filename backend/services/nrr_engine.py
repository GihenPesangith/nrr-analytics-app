def overs_to_decimal(overs) -> float:
    """
    Convert cricket overs format to true decimal overs.
    Example: 19.3 -> 19 + 3/6 = 19.5
    """
    overs_str = str(overs)

    if "." in overs_str:
        full_overs, balls = overs_str.split(".")
        full_overs = int(full_overs)
        balls = int(balls)

        if balls > 5:
            raise ValueError("Invalid cricket overs format")

        return full_overs + (balls / 6)

    return float(overs)


def decimal_to_overs(decimal_overs: float) -> str:
    """
    Convert decimal overs back to cricket overs format.
    Example: 19.5 -> 19.3
    """
    full_overs = int(decimal_overs)
    balls = round((decimal_overs - full_overs) * 6)
    return f"{full_overs}.{balls}"


def get_effective_overs(overs_batted, wickets_lost, max_overs, innings_completed=True):
    """
    Apply official cricket NRR rules.
    """
    overs_decimal = overs_to_decimal(overs_batted)

    if wickets_lost >= 10:
        return float(max_overs)

    return overs_decimal


def calculate_nrr(runs_scored, overs_faced, runs_conceded, overs_bowled):
    """
    Official Net Run Rate formula.
    """
    if overs_faced <= 0 or overs_bowled <= 0:
        return 0

    run_rate_for = (runs_scored / overs_faced)
    run_rate_against = (runs_conceded / overs_bowled)
    
    nrr = run_rate_for - run_rate_against
    return round(nrr, 3)


def calculate_points(result: str) -> int:
    """
    Return points based on match result.
    """
    result = result.lower()
    if result == "win": return 2
    if result == "tie": return 1
    if result == "nr": return 1
    return 0


def recalculate_team_stats(tournament_id: int, team_name: str, db, max_overs: int):
    """
    Recalculate full team statistics.
    """
    from models import MatchResult, TeamStats, Fixture, NRRHistory

    matches = db.query(MatchResult).filter(
        (MatchResult.batting_team == team_name) | (MatchResult.bowling_team == team_name)
    ).all()

    runs_scored = 0
    overs_faced = 0
    runs_conceded = 0
    overs_bowled = 0
    matches_played = 0
    wins = 0
    losses = 0
    ties = 0
    no_results = 0

    processed_fixtures = set()

    for match in matches:
        fixture_id = match.fixture_id

        if fixture_id not in processed_fixtures:
            processed_fixtures.add(fixture_id)
            matches_played += 1

        if match.batting_team == team_name:
            effective_overs = get_effective_overs(
                match.overs_faced, match.wickets_lost, max_overs, match.innings_completed
            )
            runs_scored += match.runs_scored
            overs_faced += effective_overs

            if match.result == "win": wins += 1
            elif match.result == "loss": losses += 1
            elif match.result == "tie": ties += 1
            elif match.result == "nr": no_results += 1

        if match.bowling_team == team_name:
            effective_overs = get_effective_overs(
                match.overs_faced, match.wickets_lost, max_overs, match.innings_completed
            )
            runs_conceded += match.runs_scored
            overs_bowled += effective_overs

    nrr = calculate_nrr(runs_scored, overs_faced, runs_conceded, overs_bowled)
    points = calculate_points("win") * wins + calculate_points("tie") * ties

    stats = db.query(TeamStats).filter(
        TeamStats.team_name == team_name,
        TeamStats.tournament_id == tournament_id
    ).first()

    if not stats:
        stats = TeamStats(tournament_id=tournament_id, team_name=team_name)
        db.add(stats)

    stats.matches = matches_played
    stats.wins = wins
    stats.losses = losses
    stats.ties = ties
    stats.no_results = no_results
    stats.points = points
    stats.runs_scored = runs_scored
    stats.overs_faced = overs_faced
    stats.runs_conceded = runs_conceded
    stats.overs_bowled = overs_bowled
    stats.nrr = nrr

    match_count = stats.matches

    history = NRRHistory(
        tournament_id=tournament_id,
        team_name=team_name,
        match_number=match_count,
        nrr=stats.nrr
    )

    db.add(history)
    db.commit()