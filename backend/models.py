from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from database import Base 

class Tournament(Base):
    __tablename__ = "tournaments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    format = Column(String)
    max_overs = Column(Integer)

    fixtures = relationship("Fixture", cascade="all, delete")
    team_stats = relationship("TeamStats", cascade="all, delete")
    stages = relationship("TournamentStage", cascade="all, delete")
    teams = relationship("Team", cascade="all, delete")

class TournamentStage(Base):
    __tablename__ = "tournament_stages"

    id = Column(Integer, primary_key=True, index=True)
    tournament_id = Column(Integer, ForeignKey("tournaments.id"))
    name = Column(String, nullable=False)
    stage_type = Column(String, nullable=False)
    order = Column(Integer, default=1)
    qualification_count = Column(Integer, default=0)
    
    qualification_position_start = Column(Integer, nullable=True)
    qualification_position_end = Column(Integer, nullable=True)

class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    tournament_id = Column(Integer, ForeignKey("tournaments.id"))
    name = Column(String, index=True)

class Fixture(Base):
    __tablename__ = "fixtures"

    id = Column(Integer, primary_key=True, index=True)
    tournament_id = Column(Integer, ForeignKey("tournaments.id"))
    stage_id = Column(Integer, ForeignKey("tournament_stages.id"))
    
    team_a = Column(String)
    team_b = Column(String)
    match_date = Column(String)
    match_time = Column(String, nullable=True)
    venue = Column(String, nullable=True)
    
    overs_limit = Column(Integer)
    status = Column(String, default="upcoming")

    match_results = relationship("MatchResult", cascade="all, delete")

class MatchResult(Base):
    __tablename__ = "match_results"

    id = Column(Integer, primary_key=True, index=True)
    fixture_id = Column(Integer, ForeignKey("fixtures.id"))
    
    batting_team = Column(String)
    bowling_team = Column(String)
    
    runs_scored = Column(Integer)
    overs_faced = Column(Float)
    wickets_lost = Column(Integer)
    
    # 👇 NEW COLUMNS TO PRESERVE THE REAL SCORECARD 👇
    actual_runs_scored = Column(Integer, nullable=True)
    actual_overs_faced = Column(Float, nullable=True)
    
    innings_completed = Column(Boolean, default=True)
    result = Column(String)

    is_tie = Column(Boolean, default=False)
    super_over_played = Column(Boolean, default=False)
    super_over_winner = Column(String, nullable=True)

    is_dls = Column(Boolean, default=False)
    revised_target = Column(Integer, nullable=True)
    revised_overs = Column(Float, nullable=True)

class TeamStats(Base):
    __tablename__ = "team_stats"

    id = Column(Integer, primary_key=True, index=True)
    tournament_id = Column(Integer, ForeignKey("tournaments.id"))
    team_name = Column(String, index=True)
    
    matches = Column(Integer, default=0)
    wins = Column(Integer, default=0)
    losses = Column(Integer, default=0)
    ties = Column(Integer, default=0)
    no_results = Column(Integer, default=0)
    points = Column(Integer, default=0)
    
    runs_scored = Column(Integer, default=0)
    runs_conceded = Column(Integer, default=0)
    overs_faced = Column(Float, default=0.0)
    overs_bowled = Column(Float, default=0.0)
    
    nrr = Column(Float, default=0.0)

class NRRHistory(Base):
    __tablename__ = "nrr_history"

    id = Column(Integer, primary_key=True, index=True)
    team_name = Column(String)
    tournament_id = Column(Integer)
    match_number = Column(Integer)
    nrr = Column(Float)