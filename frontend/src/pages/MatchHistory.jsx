import { useEffect, useState } from "react";
import api from "../api/client";
import { useTournament } from "../context/TournamentContext";

function MatchHistory() {
  const [tournaments, setTournaments] = useState([]);
  const { selectedTournament, setSelectedTournament } = useTournament();
  const [history, setHistory] = useState([]);

  useEffect(() => {
    loadTournaments();
  }, []);

  useEffect(() => {
    if (selectedTournament) {
      loadHistory(selectedTournament);
    } else {
      setHistory([]);
    }
  }, [selectedTournament]);

  async function loadTournaments() {
    try {
      const response = await api.get("/tournaments/");
      setTournaments(response.data);
      if (response.data.length > 0 && !selectedTournament) {
        setSelectedTournament(response.data[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  }

  async function loadHistory(tournamentId) {
    try {
      const response = await api.get(`/matches/history/${tournamentId}`);
      setHistory(response.data);
    } catch (error) {
      console.error("Failed to load history", error);
    }
  }

  // The Grouping Logic (Extracts DLS and Tie flags to the match level)
  const groupedMatches = Object.values(
    history.reduce((acc, match) => {
      if (!acc[match.fixture_id]) {
        acc[match.fixture_id] = { 
          id: match.fixture_id, 
          date: match.date, 
          stage: match.stage, 
          is_dls: match.is_dls,
          is_tie: match.is_tie,
          super_over_played: match.super_over_played,
          innings: [] 
        };
      }
      acc[match.fixture_id].innings.push(match);
      return acc;
    }, {})
  ).sort((a, b) => b.id - a.id); 

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">📖 Match History</h1>
      <p className="dashboard-subtitle">Review past results and historical tournament data.</p>
      <hr style={{ borderColor: "#1e293b", margin: "20px 0" }} />

      <select
        className="selector"
        value={selectedTournament}
        onChange={(e) => setSelectedTournament(e.target.value)}
        style={{ marginBottom: "30px", maxWidth: "400px" }}
      >
        <option value="">Select Tournament...</option>
        {tournaments.map((tournament) => (
          <option key={tournament.id} value={tournament.id}>
            {tournament.name}
          </option>
        ))}
      </select>

      <div className="section">
        {selectedTournament && groupedMatches.length === 0 ? (
          <p style={{ color: "#94a3b8" }}>No matches played yet in this tournament.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))", gap: "20px" }}>
            
            {groupedMatches.map((match) => {
              const team1 = match.innings[0];
              const team2 = match.innings[1]; 

              // 👇 DYNAMIC CONTEXT BANNER LOGIC 👇
              let winnerText = "Match Abandoned / Tied";
              if (team1.result === "win") winnerText = `${team1.batting_team} WON`;
              if (team2 && team2.result === "win") winnerText = `${team2.batting_team} WON`;

              if (match.is_dls && winnerText.includes("WON")) winnerText += " (DLS Method)";
              if (match.super_over_played) winnerText += " (Super Over)";
              if (match.is_tie && !match.super_over_played) winnerText = "MATCH TIED";

              return (
                <div key={match.id} className="match-card">
                  
                  {/* Card Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #334155", paddingBottom: "10px", marginBottom: "15px" }}>
                    <span style={{ color: "#60a5fa", fontWeight: "bold", fontSize: "14px" }}>{match.stage}</span>
                    <span style={{ color: "#94a3b8", fontSize: "14px" }}>{match.date}</span>
                  </div>

                  <h3 style={{ marginTop: 0, color: "white", textAlign: "center" }}>
                    {team1.batting_team} vs {team2 ? team2.batting_team : "TBD"}
                  </h3>
                  
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "20px 0" }}>
                    
                    {/* TEAM 1 SCORE */}
                    <div style={{ textAlign: "left" }}>
                      <strong style={{ color: "#cbd5e1", fontSize: "16px" }}>{team1.batting_team}</strong>
                      <div style={{ fontSize: "22px", fontWeight: "bold", color: "white", marginTop: "5px" }}>
                        {team1.runs_scored}/{team1.wickets_lost}
                      </div>
                      <div style={{ fontSize: "13px", color: "#94a3b8" }}>({team1.overs_faced} ov)</div>
                    </div>

                    <div style={{ color: "#64748b", fontWeight: "bold", fontSize: "16px" }}>VS</div>

                    {/* TEAM 2 SCORE */}
                    {team2 ? (
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ color: "#cbd5e1", fontSize: "16px" }}>{team2.batting_team}</strong>
                        <div style={{ fontSize: "22px", fontWeight: "bold", color: "white", marginTop: "5px" }}>
                          {team2.runs_scored}/{team2.wickets_lost}
                        </div>
                        <div style={{ fontSize: "13px", color: "#94a3b8" }}>({team2.overs_faced} ov)</div>
                      </div>
                    ) : (
                       <div style={{ textAlign: "right", color: "#94a3b8", fontSize: "13px" }}>
                         Innings Pending
                       </div>
                    )}
                  </div>

                  {/* Winner Banner */}
                  <div style={{ 
                    textAlign: "center",
                    padding: "10px",
                    borderRadius: "8px",
                    background: winnerText.includes("WON") ? "rgba(34, 197, 94, 0.15)" : "rgba(251, 191, 36, 0.15)",
                    color: winnerText.includes("WON") ? "#4ade80" : "#fbbf24",
                    fontWeight: "bold",
                    marginTop: "15px",
                    letterSpacing: "1px",
                    fontSize: "14px"
                  }}>
                    {winnerText}
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default MatchHistory;