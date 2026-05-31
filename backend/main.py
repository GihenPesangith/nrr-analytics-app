from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine
from models import Base

from routers import (
    tournaments,
    fixtures,
    matches,
    standings,
    live,
    simulate,
    history,
    team_stats,
    stages 
)

app = FastAPI(
    title="Cricket NRR API",
    version="1.0.0"
)

# Automatically generate database tables if they don't exist
Base.metadata.create_all(bind=engine)

# CORS configuration to allow Vercel frontend to communicate with Render backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all router modules
app.include_router(tournaments.router)
app.include_router(fixtures.router)
app.include_router(matches.router)
app.include_router(standings.router)
app.include_router(live.router)
app.include_router(simulate.router)
app.include_router(stages.router)

app.include_router(
    history.router,
    prefix="/history",
    tags=["History"]
)

app.include_router(
    team_stats.router,
    prefix="/team-stats",
    tags=["Team Stats"]
)

@app.get("/")
def home():
    return {
        "message": "Cricket NRR API Running successfully on the cloud!"
    }