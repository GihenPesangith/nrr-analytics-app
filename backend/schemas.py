from pydantic import BaseModel
from typing import List, Optional

class StageCreate(BaseModel):
    name: str
    stage_type: str
    order: int
    qualification_count: int
    qualification_position_start: int | None = None
    qualification_position_end: int | None = None

class TournamentCreate(BaseModel):
    name: str
    format_type: str  
    max_overs: int
    teams: List[str]
    stages: List[StageCreate] 

class TournamentResponse(BaseModel):
    id: int
    name: str
    format: str
    max_overs: int

    class Config:
        from_attributes = True 

class FixtureCreate(BaseModel):
    tournament_id: int
    stage_id: int     
    team_a: str
    team_b: str
    match_date: str
    match_time: str | None = None
    venue: str | None = None
    overs_limit: int

class FixtureResponse(BaseModel):
    id: int
    tournament_id: int
    stage_id: int     
    team_a: str
    team_b: str
    match_date: str
    match_time: str | None = None
    venue: str | None = None
    overs_limit: int
    status: str

    class Config:
        from_attributes = True 

class MatchResultCreate(BaseModel):
    fixture_id: int
    
    team_a_name: str
    team_b_name: str
    
    team_a_runs: int
    team_a_overs: float
    team_a_wickets: int
    
    team_b_runs: int
    team_b_overs: float
    team_b_wickets: int

    innings_completed: bool = True
    
    is_tie: bool = False
    super_over_played: bool = False
    super_over_winner: str | None = None

    # 👇 NEW DLS FIELDS 👇
    is_dls: bool = False
    revised_target: int | None = None
    revised_overs: float | None = None

class MatchResultResponse(BaseModel):
    id: int
    fixture_id: int

    batting_team: str
    bowling_team: str

    runs_scored: int
    overs_faced: float
    wickets_lost: int

    innings_completed: bool
    result: str
    
    is_tie: bool = False
    super_over_played: bool = False
    super_over_winner: str | None = None

    # 👇 NEW DLS FIELDS 👇
    is_dls: bool = False
    revised_target: int | None = None
    revised_overs: float | None = None

    class Config:
        from_attributes = True 

class TeamStatsResponse(BaseModel):
    team_name: str
    matches: int
    wins: int
    losses: int
    ties: int
    no_results: int
    points: int
    runs_scored: int
    runs_conceded: int
    overs_faced: float
    overs_bowled: float
    nrr: float

    class Config:
        from_attributes = True