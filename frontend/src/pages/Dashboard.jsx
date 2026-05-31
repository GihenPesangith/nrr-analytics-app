import { useEffect, useState } from "react";
import api from "../api/client";
import { useTournament } from "../context/TournamentContext";

function Dashboard() {
  const [tournaments, setTournaments] = useState([]);
  
  const { selectedTournament, setSelectedTournament } = useTournament();
  
  const [standings, setStandings] = useState([]);
  const [recentMatches, setRecentMatches] = useState([]); 

  useEffect(() => {
    loadTournaments();
  }, []);

  useEffect(() => {
    if (selectedTournament) {
      fetchDashboardData(selectedTournament);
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

  async function fetchDashboardData(tournamentId) {
    try {
      const [standingsRes, recentRes] = await Promise.all([
        api.get(`/standings/${tournamentId}`),
        api.get(`/matches/recent/${tournamentId}`)
      ]);
      
      setStandings(standingsRes.data);
      setRecentMatches(recentRes.data);
    } catch (error) {
      console.error("Failed to fetch dashboard data", error);
    }
  }

  function handleTournamentChange(e) {
    const id = e.target.value;
    setSelectedTournament(id);
    if (id) {
      fetchDashboardData(id);
    } else {
      setStandings([]);
      setRecentMatches([]);
    }
  }

  // Calculate stats for the top cards (Average NRR removed)
  const totalTeams = standings.length;
  const totalMatches = standings.reduce((acc, team) => acc + team.matches, 0) / 2;
  const topTeamName = standings.length > 0 ? standings[0].team_name : "-";

  // Group innings into matches
  const groupedRecent = Object.values(
    recentMatches.reduce((acc, match) => {
      if (!acc[match.fixture_id]) {
        acc[match.fixture_id] = { id: match.fixture_id, innings: [] };
      }
      acc[match.fixture_id].innings.push(match);
      return acc;
    }, {})
  ).sort((a, b) => b.id - a.id); 

  return (
    <div className="dashboard-container">
      
      {/* HEADER & TOURNAMENT SELECTOR */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "20px" }}>
        <div>
          <h1 className="dashboard-title">🏠 Dashboard</h1>
          <p className="dashboard-subtitle">Tournament overview and full standings.</p>
        </div>
        
        <select 
          className="selector" 
          style={{ width: "300px", margin: 0 }}
          value={selectedTournament} 
          onChange={handleTournamentChange}
        >
          <option value="">Select Tournament...</option>
          {tournaments.map(t => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {/* TOP STAT CARDS (3 Cards Layout) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "20px", marginBottom: "40px" }}>
        <div className="match-card" style={{ textAlign: "center" }}>
          <div style={{ color: "#94a3b8", fontSize: "14px", marginBottom: "5px" }}>Matches Played</div>
          <div style={{ fontSize: "32px", fontWeight: "bold", color: "white" }}>{Math.floor(totalMatches)}</div>
        </div>
        <div className="match-card" style={{ textAlign: "center" }}>
          <div style={{ color: "#94a3b8", fontSize: "14px", marginBottom: "5px" }}>Total Teams</div>
          <div style={{ fontSize: "32px", fontWeight: "bold", color: "white" }}>{totalTeams}</div>
        </div>
        <div className="match-card" style={{ textAlign: "center", border: "1px solid #3b82f6" }}>
          <div style={{ color: "#60a5fa", fontSize: "14px", marginBottom: "5px", fontWeight: "bold" }}>Table Topper</div>
          <div style={{ fontSize: "32px", fontWeight: "bold", color: "white" }}>{topTeamName}</div>
        </div>
      </div>

      {/* FULL STANDINGS TABLE */}
      <div className="section" style={{ marginBottom: "40px" }}>
        <h2 className="section-title">📊 Tournament Standings</h2>
        
        {standings.length === 0 && selectedTournament ? (
          <p style={{ color: "#94a3b8" }}>No standings data available for this tournament.</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", paddingLeft: "20px" }}>Team</th>
                  <th title="Matches Played">M</th>
                  <th title="Wins">W</th>
                  <th title="Losses">L</th>
                  <th title="Ties">T</th>
                  <th title="No Results">NR</th>
                  <th title="Points">PTS</th>
                  <th title="Net Run Rate">NRR</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((team, index) => (
                  <tr key={index} style={{ background: index < 4 ? "rgba(56, 189, 248, 0.05)" : "transparent" }}>
                    <td style={{ textAlign: "left", paddingLeft: "20px", fontWeight: "bold", color: "white" }}>
                      <span style={{ color: index < 4 ? "#38bdf8" : "#64748b", marginRight: "12px", fontSize: "16px" }}>{index + 1}</span> 
                      {team.team_name}
                    </td>
                    <td>{team.matches}</td>
                    <td style={{ color: "#4ade80" }}>{team.wins}</td>
                    <td style={{ color: "#f87171" }}>{team.losses}</td>
                    <td style={{ color: "#fbbf24" }}>{team.ties}</td>
                    <td style={{ color: "#94a3b8" }}>{team.no_results}</td>
                    <td style={{ fontWeight: "bold", color: "#38bdf8", fontSize: "16px" }}>
                      {team.points}
                    </td>
                    <td style={{ 
                      fontWeight: "bold", 
                      color: team.nrr > 0 ? "#4ade80" : team.nrr < 0 ? "#f87171" : "#94a3b8" 
                    }}>
                      {team.nrr > 0 ? `+${team.nrr.toFixed(3)}` : team.nrr.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RECENT MATCHES SECTION */}
      <div className="section">
        <h2 className="section-title" style={{ fontSize: "18px", marginBottom: "15px" }}>🏏 Recent Results (Last 3)</h2>
        
        {groupedRecent.length === 0 ? (
          <p style={{ color: "#94a3b8" }}>No matches played yet.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "15px" }}>
            {groupedRecent.map(match => {
              const t1 = match.innings[0];
              const t2 = match.innings[1]; 

              // 👇 UPDATED BANNER LOGIC FOR DASHBOARD 👇
              let winnerText = "MATCH TIED";
              if (t1.result === "win") winnerText = `${t1.batting_team} WON`;
              if (t2 && t2.result === "win") winnerText = `${t2.batting_team} WON`;

              if (t1.is_dls && winnerText.includes("WON")) winnerText += " (DLS)";
              if (t1.super_over_played) winnerText += " (Super Over)";
              if (t1.is_tie && !t1.super_over_played) winnerText = "MATCH TIED";

              // 👇 INTELLIGENT ACTUAL SCORE FALLBACK 👇
              const t1Runs = t1.actual_runs_scored ?? t1.runs_scored;
              const t1Overs = t1.actual_overs_faced ?? t1.overs_faced;
              const t2Runs = t2 ? (t2.actual_runs_scored ?? t2.runs_scored) : null;
              const t2Overs = t2 ? (t2.actual_overs_faced ?? t2.overs_faced) : null;

              return (
                <div key={match.id} className="match-card" style={{ padding: "15px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <strong style={{ color: "white", fontSize: "15px" }}>{t1.batting_team}</strong>
                      <div style={{ textAlign: "right" }}>
                        {/* 👇 RENDER ACTUAL SCORES HERE 👇 */}
                        <span style={{ color: "white", fontWeight: "bold", fontSize: "15px" }}>{t1Runs}/{t1.wickets_lost}</span>
                        <span style={{ color: "#94a3b8", fontSize: "12px", marginLeft: "5px" }}>({t1Overs}v)</span>
                      </div>
                    </div>

                    {t2 && (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <strong style={{ color: "white", fontSize: "15px" }}>{t2.batting_team}</strong>
                        <div style={{ textAlign: "right" }}>
                          {/* 👇 RENDER ACTUAL SCORES HERE 👇 */}
                          <span style={{ color: "white", fontWeight: "bold", fontSize: "15px" }}>{t2Runs}/{t2.wickets_lost}</span>
                          <span style={{ color: "#94a3b8", fontSize: "12px", marginLeft: "5px" }}>({t2Overs}v)</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ 
                    textAlign: "center", 
                    fontSize: "12px", 
                    fontWeight: "bold", 
                    padding: "6px", 
                    borderRadius: "6px",
                    color: winnerText.includes("WON") ? "#4ade80" : "#fbbf24",
                    background: winnerText.includes("WON") ? "rgba(34, 197, 94, 0.15)" : "rgba(251, 191, 36, 0.15)"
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

export default Dashboard;