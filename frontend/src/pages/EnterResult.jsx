import { useEffect, useState } from "react";
import api from "../api/client";
import { useTournament } from "../context/TournamentContext"; 

function EnterResult() {
  const [tournaments, setTournaments] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  
  const { selectedTournament, setSelectedTournament } = useTournament();
  const [selectedFixture, setSelectedFixture] = useState("");
  
  const [teamARuns, setTeamARuns] = useState("");
  const [teamAOvers, setTeamAOvers] = useState("");
  const [teamAWickets, setTeamAWickets] = useState("");
  const [teamBRuns, setTeamBRuns] = useState("");
  const [teamBOvers, setTeamBOvers] = useState("");
  const [teamBWickets, setTeamBWickets] = useState("");
  
  const [teamAName, setTeamAName] = useState("");
  const [teamBName, setTeamBName] = useState("");

  const [inningsCompleted, setInningsCompleted] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isTie, setIsTie] = useState(false);
  const [superOverPlayed, setSuperOverPlayed] = useState(false);
  const [superOverWinner, setSuperOverWinner] = useState("");

  const [isDLS, setIsDLS] = useState(false);
  const [dlsScenario, setDlsScenario] = useState("reduced"); 
  
  const [revisedTarget, setRevisedTarget] = useState("");
  const [revisedOvers, setRevisedOvers] = useState("");
  
  // 👇 REMOVED abandonedOvers STATE 👇
  const [parScore, setParScore] = useState("");

  useEffect(() => {
    fetchTournaments();
  }, []);

  useEffect(() => {
    if (selectedTournament) {
      loadFixtures(selectedTournament);
    } else {
      setFixtures([]);
    }
  }, [selectedTournament]);

  async function fetchTournaments() {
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

  async function loadFixtures(tournamentId) {
    try {
      const response = await api.get(`/fixtures/${tournamentId}`);
      setFixtures(response.data.filter(f => f.status !== "Completed"));
    } catch (error) {
      console.error(error);
    }
  }

  function isValidOvers(value) {
    if (!value) return true;
    const parts = value.toString().split(".");
    if (parts.length > 1) {
      const balls = Number(parts[1]);
      if (balls > 5) return false;
    }
    return true;
  }

  async function submitResult() {
    try {
      if (!selectedFixture) return alert("Select fixture");
      if (Number(teamAWickets) > 10 || Number(teamBWickets) > 10) return alert("Wickets cannot exceed 10");
      if (!isValidOvers(teamAOvers) || !isValidOvers(teamBOvers)) return alert("Invalid overs format. Balls cannot exceed 5.");
      if (superOverPlayed && !superOverWinner) return alert("Please select the Super Over Winner.");
      
      // 👇 UPDATED VALIDATION 👇
      if (isDLS) {
        if (dlsScenario === "reduced" && (!revisedTarget || !revisedOvers)) {
            return alert("Please provide both Revised Target and Revised Overs.");
        }
        if (dlsScenario === "washout" && !parScore) {
            return alert("Please provide the DLS Par Score.");
        }
      }

      setIsSubmitting(true);

      let finalTarget = null;
      let finalOvers = null;

      // 👇 AUTOMATIC DLS TRANSLATION ENGINE 👇
      if (isDLS) {
          if (dlsScenario === "reduced") {
              finalTarget = Number(revisedTarget);
              finalOvers = Number(revisedOvers);
          } else if (dlsScenario === "washout") {
              finalTarget = Number(parScore) + 1;
              // We smartly pull the overs directly from Team B's input!
              finalOvers = Number(teamBOvers); 
          }
      }

      await api.post("/matches/result", {
        fixture_id: Number(selectedFixture),
        team_a_name: teamAName,
        team_b_name: teamBName,
        team_a_runs: Number(teamARuns),
        team_a_overs: Number(teamAOvers),
        team_a_wickets: Number(teamAWickets),
        team_b_runs: Number(teamBRuns),
        team_b_overs: Number(teamBOvers),
        team_b_wickets: Number(teamBWickets),
        innings_completed: inningsCompleted,
        is_tie: isTie,
        super_over_played: superOverPlayed,
        super_over_winner: superOverWinner || null,
        is_dls: isDLS,
        revised_target: finalTarget,
        revised_overs: finalOvers
      });

      alert("Match result successfully submitted and standings updated!");
      
      loadFixtures(selectedTournament);

      // Reset form
      setSelectedFixture("");
      setTeamAName("");
      setTeamBName("");
      setTeamARuns("");
      setTeamAOvers("");
      setTeamAWickets("");
      setTeamBRuns("");
      setTeamBOvers("");
      setTeamBWickets("");
      setIsTie(false);
      setSuperOverPlayed(false);
      setSuperOverWinner("");
      setIsDLS(false);
      setRevisedTarget("");
      setRevisedOvers("");
      setParScore("");

    } catch (error) {
      console.error("Full error:", error);
      const backendError = error.response?.data?.detail || "Unknown error";
      if (Array.isArray(backendError)) {
        const issues = backendError.map(err => `${err.loc.join(" -> ")}: ${err.msg}`).join("\n");
        alert(`Validation Error:\n${issues}`);
      } else {
        alert(`Backend Error:\n${backendError}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="dashboard-container" style={{ maxWidth: "1000px", margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "40px" }}>
        <h1 className="dashboard-title">📝 Match Result Entry</h1>
        <p className="dashboard-subtitle">Log official scorecards to instantly update the points table and NRR.</p>
      </div>

      <div className="match-card" style={{ padding: "30px", marginBottom: "30px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
          <div>
            <label style={{ color: "#94a3b8", fontSize: "13px", fontWeight: "bold", marginBottom: "8px", display: "block" }}>
              Tournament
            </label>
            <select
              className="selector"
              style={{ width: "100%", margin: 0 }}
              value={selectedTournament}
              onChange={(e) => setSelectedTournament(e.target.value)}
            >
              <option value="">Select Tournament...</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label style={{ color: "#94a3b8", fontSize: "13px", fontWeight: "bold", marginBottom: "8px", display: "block" }}>
              Pending Fixture
            </label>
            <select
              className="selector"
              style={{ width: "100%", margin: 0 }}
              value={selectedFixture}
              onChange={(e) => {
                const fixtureId = e.target.value;
                setSelectedFixture(fixtureId);
                const selected = fixtures.find((fixture) => fixture.id === Number(fixtureId));
                if (selected) {
                  setTeamAName(selected.team_a);
                  setTeamBName(selected.team_b);
                } else {
                  setTeamAName("");
                  setTeamBName("");
                }
              }}
            >
              <option value="">Select Scheduled Match...</option>
              {fixtures.map((fixture) => (
                <option key={fixture.id} value={fixture.id}>
                  {fixture.team_a} vs {fixture.team_b} ({fixture.stage})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "30px", opacity: selectedFixture ? 1 : 0.4, pointerEvents: selectedFixture ? "auto" : "none", transition: "all 0.3s ease" }}>
        
        <div className="match-card" style={{ padding: "0", borderTop: "4px solid #3b82f6", overflow: "hidden" }}>
          <div style={{ background: "rgba(59, 130, 246, 0.1)", padding: "20px", borderBottom: "1px solid #1e293b", textAlign: "center" }}>
            <h3 style={{ color: "#60a5fa", margin: 0, fontSize: "20px" }}>
              {teamAName ? teamAName : "Team A"} Innings
            </h3>
          </div>
          <div style={{ padding: "30px" }}>
            <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold", marginBottom: "6px", display: "block" }}>Total Runs Scored</label>
            <input
              className="selector"
              style={{ width: "100%", marginBottom: "20px" }}
              type="number"
              placeholder="e.g. 185"
              value={teamARuns}
              onChange={(e) => setTeamARuns(e.target.value)}
            />
            <div style={{ display: "flex", gap: "20px" }}>
              <div style={{ flex: 1 }}>
                <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold", marginBottom: "6px", display: "block" }}>Overs Faced</label>
                <input
                  className="selector"
                  style={{ width: "100%" }}
                  type="number"
                  step="0.1"
                  placeholder="e.g. 20.0"
                  value={teamAOvers}
                  onChange={(e) => setTeamAOvers(e.target.value)}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold", marginBottom: "6px", display: "block" }}>Wickets Lost</label>
                <input
                  className="selector"
                  style={{ width: "100%" }}
                  type="number"
                  placeholder="0 - 10"
                  value={teamAWickets}
                  onChange={(e) => setTeamAWickets(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="match-card" style={{ padding: "0", borderTop: "4px solid #f43f5e", overflow: "hidden" }}>
          <div style={{ background: "rgba(244, 63, 94, 0.1)", padding: "20px", borderBottom: "1px solid #1e293b", textAlign: "center" }}>
            <h3 style={{ color: "#fb7185", margin: 0, fontSize: "20px" }}>
              {teamBName ? teamBName : "Team B"} Innings
            </h3>
          </div>
          <div style={{ padding: "30px" }}>
            <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold", marginBottom: "6px", display: "block" }}>Total Runs Scored</label>
            <input
              className="selector"
              style={{ width: "100%", marginBottom: "20px" }}
              type="number"
              placeholder="e.g. 172"
              value={teamBRuns}
              onChange={(e) => setTeamBRuns(e.target.value)}
            />
            <div style={{ display: "flex", gap: "20px" }}>
              <div style={{ flex: 1 }}>
                <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold", marginBottom: "6px", display: "block" }}>Overs Faced</label>
                <input
                  className="selector"
                  style={{ width: "100%" }}
                  type="number"
                  step="0.1"
                  placeholder="e.g. 19.4"
                  value={teamBOvers}
                  onChange={(e) => setTeamBOvers(e.target.value)}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold", marginBottom: "6px", display: "block" }}>Wickets Lost</label>
                <input
                  className="selector"
                  style={{ width: "100%" }}
                  type="number"
                  placeholder="0 - 10"
                  value={teamBWickets}
                  onChange={(e) => setTeamBWickets(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div 
        className="match-card" 
        style={{ 
          marginTop: "30px", 
          padding: "30px", 
          display: "flex", 
          flexDirection: "column",
          gap: "25px",
          opacity: selectedFixture ? 1 : 0.4, 
          pointerEvents: selectedFixture ? "auto" : "none"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "15px", borderBottom: "1px solid #1e293b", paddingBottom: "20px" }}>
          
          <label style={{ display: "flex", alignItems: "center", gap: "12px", color: "white", cursor: "pointer", fontSize: "15px" }}>
            <input
              type="checkbox"
              style={{ width: "20px", height: "20px", cursor: "pointer", accentColor: "#0ea5e9" }}
              checked={isDLS}
              onChange={(e) => {
                setIsDLS(e.target.checked);
                if (!e.target.checked) {
                  setRevisedTarget("");
                  setRevisedOvers("");
                  setParScore("");
                }
              }}
            />
            Match Affected by Rain (DLS Method Applied)
          </label>

          {isDLS && (
            <div style={{ marginLeft: "32px", display: "flex", flexDirection: "column", gap: "15px", background: "rgba(14, 165, 233, 0.05)", padding: "15px", borderRadius: "8px", borderLeft: "3px solid #0ea5e9" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                    <span style={{ color: "#e2e8f0", fontSize: "14px", fontWeight: "bold" }}>DLS Scenario:</span>
                    <select
                        className="selector"
                        style={{ width: "300px", margin: 0, borderColor: "#0ea5e9" }}
                        value={dlsScenario}
                        onChange={(e) => setDlsScenario(e.target.value)}
                    >
                        <option value="reduced">Play Resumed (Reduced Overs/Target)</option>
                        <option value="washout">Match Abandoned Mid-Innings (Washout)</option>
                    </select>
                </div>

                {dlsScenario === "reduced" ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap", marginTop: "5px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <span style={{ color: "#94a3b8", fontSize: "13px", fontWeight: "bold" }}>Revised Target Score:</span>
                            <input
                                className="selector"
                                style={{ width: "180px", borderColor: "#0ea5e9" }}
                                type="number"
                                placeholder="e.g. 151"
                                value={revisedTarget}
                                onChange={(e) => setRevisedTarget(e.target.value)}
                            />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <span style={{ color: "#94a3b8", fontSize: "13px", fontWeight: "bold" }}>Revised Max Overs:</span>
                            <input
                                className="selector"
                                style={{ width: "180px", borderColor: "#0ea5e9" }}
                                type="number"
                                step="0.1"
                                placeholder="e.g. 15.0"
                                value={revisedOvers}
                                onChange={(e) => setRevisedOvers(e.target.value)}
                            />
                        </div>
                    </div>
                ) : (
                    // 👇 CLEANER UI FOR WASHOUT 👇
                    <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap", marginTop: "5px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <span style={{ color: "#94a3b8", fontSize: "13px", fontWeight: "bold" }}>DLS Par Score:</span>
                            <input
                                className="selector"
                                style={{ width: "180px", borderColor: "#ef4444" }}
                                type="number"
                                placeholder="e.g. 80"
                                value={parScore}
                                onChange={(e) => setParScore(e.target.value)}
                            />
                        </div>
                        <div style={{ color: "#ef4444", fontSize: "13px", fontStyle: "italic", alignSelf: "flex-end", paddingBottom: "10px" }}>
                            *The engine will automatically use Team B's actual "Overs Faced" above as the stop point.
                        </div>
                    </div>
                )}
            </div>
          )}
          
          <label style={{ display: "flex", alignItems: "center", gap: "12px", color: "white", cursor: "pointer", fontSize: "15px", marginTop: "10px" }}>
            <input
              type="checkbox"
              style={{ width: "20px", height: "20px", cursor: "pointer", accentColor: "#fbbf24" }}
              checked={isTie}
              onChange={(e) => {
                setIsTie(e.target.checked);
                if (!e.target.checked) {
                  setSuperOverPlayed(false);
                  setSuperOverWinner("");
                }
              }}
            />
            Match Ended in a Tie
          </label>

          {isTie && (
            <label style={{ display: "flex", alignItems: "center", gap: "12px", color: "white", cursor: "pointer", fontSize: "15px", marginLeft: "32px" }}>
              <input
                type="checkbox"
                style={{ width: "20px", height: "20px", cursor: "pointer", accentColor: "#a855f7" }}
                checked={superOverPlayed}
                onChange={(e) => {
                  setSuperOverPlayed(e.target.checked);
                  if (!e.target.checked) setSuperOverWinner("");
                }}
              />
              Super Over Played
            </label>
          )}

          {superOverPlayed && (
            <div style={{ marginLeft: "32px", display: "flex", alignItems: "center", gap: "15px" }}>
              <span style={{ color: "#94a3b8", fontSize: "14px", fontWeight: "bold" }}>Super Over Winner:</span>
              <select
                className="selector"
                style={{ width: "250px", margin: 0, borderColor: "#a855f7" }}
                value={superOverWinner}
                onChange={(e) => setSuperOverWinner(e.target.value)}
              >
                <option value="">Select Winner...</option>
                {teamAName && <option value={teamAName}>{teamAName}</option>}
                {teamBName && <option value={teamBName}>{teamBName}</option>}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "20px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "12px", color: "white", cursor: "pointer", fontSize: "15px" }}>
            <input
              type="checkbox"
              style={{ width: "20px", height: "20px", cursor: "pointer", accentColor: "#38bdf8" }}
              checked={inningsCompleted}
              onChange={(e) => setInningsCompleted(e.target.checked)}
            />
            Match Completed Officially
          </label>

          <button 
            onClick={submitResult}
            disabled={isSubmitting}
            style={{ 
              padding: "16px 40px", 
              background: isSubmitting ? "#475569" : "#3b82f6", 
              color: "white", 
              border: "none", 
              borderRadius: "8px", 
              cursor: isSubmitting ? "not-allowed" : "pointer", 
              fontWeight: "bold",
              fontSize: "16px",
              boxShadow: isSubmitting ? "none" : "0 4px 15px rgba(59, 130, 246, 0.4)",
              transition: "all 0.2s"
            }}
          >
            {isSubmitting ? "Processing..." : "Submit Final Result"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EnterResult;