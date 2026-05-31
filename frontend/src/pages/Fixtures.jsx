import { useEffect, useState } from "react";
import api from "../api/client";
// 👇 IMPORT THE CONTEXT 👇
import { useTournament } from "../context/TournamentContext";

function Fixtures() {
  const [tournaments, setTournaments] = useState([]);
  
  // 👇 USE GLOBAL STATE INSTEAD OF LOCAL STATE 👇
  const { selectedTournament, setSelectedTournament } = useTournament();
  
  const [stages, setStages] = useState([]);
  const [stageId, setStageId] = useState("");

  const [teams, setTeams] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  
  const [teamA, setTeamA] = useState("");
  const [teamB, setTeamB] = useState("");
  const [matchDate, setMatchDate] = useState("");
  const [oversLimit, setOversLimit] = useState(20);
  
  const [matchTime, setMatchTime] = useState("");
  const [venue, setVenue] = useState("");

  // 1. Load tournament list on mount
  useEffect(() => {
    loadTournaments();
  }, []);

  // 2. 👇 AUTO-LOAD DATA WHEN SELECTED TOURNAMENT CHANGES 👇
  useEffect(() => {
    if (selectedTournament) {
      fetchFixtureData(selectedTournament);
    } else {
      setFixtures([]);
      setTeams([]);
      setStages([]);
    }
  }, [selectedTournament]);

  async function loadTournaments() {
    try {
      const response = await api.get("/tournaments/");
      setTournaments(response.data);
      
      // Auto-select first tournament ONLY if none is globally selected
      if (response.data.length > 0 && !selectedTournament) {
        setSelectedTournament(response.data[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  }

  // 3. Centralized fetch function triggered by the useEffect
  async function fetchFixtureData(tournamentId) {
    try {
      const [teamsRes, fixturesRes, stagesRes] = await Promise.all([
        api.get(`/tournaments/${tournamentId}/teams`),
        api.get(`/fixtures/${tournamentId}`),
        api.get(`/stages/${tournamentId}`)
      ]);
      setTeams(teamsRes.data);
      setFixtures(fixturesRes.data);
      setStages(stagesRes.data);
    } catch (error) {
      console.error(error);
    }
  }

  async function createFixture() {
    if (!selectedTournament) return alert("Please select a tournament.");
    if (!stageId) return alert("Please select a stage.");
    if (!teamA) return alert("Please select Team A.");
    if (!teamB) return alert("Please select Team B.");
    if (teamA === teamB) return alert("Teams cannot be the same.");
    if (!matchDate) return alert("Please select a match date.");
    if (!oversLimit) return alert("Please set the overs limit.");

    try {
      const payload = {
        tournament_id: parseInt(selectedTournament),
        stage_id: parseInt(stageId),
        team_a: teamA,
        team_b: teamB,
        match_date: matchDate,
        match_time: matchTime || null,
        venue: venue || null,
        overs_limit: parseInt(oversLimit)
      };

      await api.post("/fixtures/", payload);

      alert("Fixture created successfully!");
      // Manually trigger a refresh of the fixtures list
      fetchFixtureData(selectedTournament);
      
      setTeamA("");
      setTeamB("");
      setMatchDate("");
      setMatchTime("");
      setVenue("");

    } catch (error) {
      console.error("Creation Error:", error);
      
      if (error.response && error.response.data && error.response.data.detail) {
        const errorDetails = error.response.data.detail;
        const errorMessages = errorDetails.map(err => 
          `- ${err.loc[err.loc.length - 1]}: ${err.msg}`
        ).join("\n");
        
        alert(`FastAPI Rejected the Request:\n\n${errorMessages}`);
      } else {
        alert("Error creating fixture. Check the console for details.");
      }
    }
  }

  // HELPER TO DETECT PLAYOFF MATCHES
  function isPlayoffStage(stageName) {
    const lower = stageName.toLowerCase();
    return lower.includes("qualifier") || lower.includes("eliminator") || lower.includes("final") || lower.includes("semi");
  }

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">📅 Tournament Fixtures</h1>
      <p className="dashboard-subtitle">Schedule matches and view the tournament calendar.</p>

      <hr style={{ borderColor: "#1e293b", margin: "20px 0" }} />

      <div className="section" style={{ marginTop: "30px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", maxWidth: "1200px" }}>
          
          {/* 👇 SET GLOBAL STATE DIRECTLY ON CHANGE 👇 */}
          <select className="selector" value={selectedTournament} onChange={(e) => setSelectedTournament(e.target.value)}>
            <option value="">Select Tournament</option>
            {tournaments.map((tournament) => (
              <option key={tournament.id} value={tournament.id}>{tournament.name}</option>
            ))}
          </select>

          <select className="selector" value={stageId} onChange={(e) => setStageId(e.target.value)} disabled={!selectedTournament}>
            <option value="">Select Stage</option>
            {stages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.name} ({stage.stage_type})
              </option>
            ))}
          </select>

          <select className="selector" value={teamA} onChange={(e) => setTeamA(e.target.value)}>
            <option value="">Select Team A</option>
            {teams.map((team) => (
              <option key={team.id} value={team.name}>{team.name}</option>
            ))}
          </select>

          <select className="selector" value={teamB} onChange={(e) => setTeamB(e.target.value)}>
            <option value="">Select Team B</option>
            {teams.map((team) => (
              <option key={team.id} value={team.name}>{team.name}</option>
            ))}
          </select>

          <input className="selector" type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} />
          
          <input className="selector" type="time" value={matchTime} onChange={(e) => setMatchTime(e.target.value)} />
          <input className="selector" type="text" placeholder="Venue (Optional)" value={venue} onChange={(e) => setVenue(e.target.value)} />

          <input className="selector" type="number" placeholder="Overs Limit" value={oversLimit} onChange={(e) => setOversLimit(e.target.value)} />

          <button 
            onClick={createFixture}
            style={{ padding: "12px", background: "#2563eb", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", gridColumn: "1 / -1" }}
          >
            Create Fixture
          </button>

        </div>
      </div>

      <div className="section">
        <h2 className="section-title">📊 Fixture List</h2>

        {fixtures.length === 0 ? (
          <p style={{ color: "#94a3b8" }}>No fixtures available for this tournament.</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Stage</th>
                  <th>Match</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Venue</th>
                  <th>Overs</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {fixtures.map((fixture) => (
                  <tr key={fixture.id}>
                    <td>
                      <strong style={{ color: "#60a5fa" }}>{fixture.stage}</strong>
                    </td>
                    
                    <td style={{ fontWeight: "bold" }}>
                      <div>
                        {fixture.team_a} <span style={{ color: "#94a3b8", fontWeight: "normal" }}>vs</span> {fixture.team_b}
                      </div>
                      
                      {isPlayoffStage(fixture.stage) && fixture.team_a !== "TBD" && (
                        <div>
                          <span className="qualified-badge">
                            Qualified Teams Confirmed
                          </span>
                        </div>
                      )}
                    </td>
                    
                    <td>{fixture.match_date}</td>
                    
                    <td style={{ color: "#94a3b8" }}>{fixture.match_time || "-"}</td>
                    <td style={{ color: "#94a3b8" }}>{fixture.venue || "-"}</td>
                    
                    <td>{fixture.overs_limit}</td>
                    <td>
                      <span style={{ 
                        background: fixture.status === "completed" ? "rgba(34,197,94,0.2)" : "rgba(255,165,0,0.2)", 
                        color: fixture.status === "completed" ? "#4ade80" : "#fbbf24",
                        padding: "5px 10px", 
                        borderRadius: "20px",
                        fontSize: "12px"
                      }}>
                        {fixture.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

export default Fixtures;