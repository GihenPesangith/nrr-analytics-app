import { useEffect, useState } from "react";
import api from "../api/client";
import { useTournament } from "../context/TournamentContext";

const toDecimal = (cricketOvers) => {
  if (!cricketOvers && cricketOvers !== 0) return 0;
  const [overs, balls] = cricketOvers.toString().split('.').map(Number);
  return (overs || 0) + ((balls || 0) / 6);
};

const toCricket = (decimalOvers) => {
  if (decimalOvers <= 0) return "0.0";
  const overs = Math.floor(decimalOvers);
  const balls = Math.floor((decimalOvers - overs) * 6 + 0.0001); 
  if (balls >= 6) return `${overs + 1}.0`;
  return `${overs}.${balls}`;
};

function Simulate() {
  const { selectedTournament, setSelectedTournament } = useTournament();
  const [tournaments, setTournaments] = useState([]);
  const [teams, setTeams] = useState([]);
  
  const [selectedTeam, setSelectedTeam] = useState(() => localStorage.getItem("sim_team") || "");
  const [activeTab, setActiveTab] = useState("batting"); 
  const [matchFormat, setMatchFormat] = useState("20");
  
  const [standings, setStandings] = useState([]);
  const [teamStats, setTeamStats] = useState(null);

  const [desiredRank, setDesiredRank] = useState("");
  const [targetScore, setTargetScore] = useState("");
  const [opponents, setOpponents] = useState("");

  const [isDLS, setIsDLS] = useState(false);
  const [revisedTarget, setRevisedTarget] = useState("");
  const [revisedOvers, setRevisedOvers] = useState("");

  const [qualificationResult, setQualificationResult] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { localStorage.setItem("sim_team", selectedTeam); }, [selectedTeam]);

  useEffect(() => { loadTournaments(); }, []);

  useEffect(() => {
    if (selectedTournament) {
      loadTeams(selectedTournament);
      loadStandings(selectedTournament);
    }
  }, [selectedTournament]);

  useEffect(() => {
    if (standings.length > 0 && selectedTeam) {
      const stats = standings.find(t => t.team_name === selectedTeam);
      setTeamStats(stats || null);
    } else {
      setTeamStats(null);
    }
  }, [standings, selectedTeam]);

  async function loadTournaments() {
    try {
      const response = await api.get("/tournaments/");
      setTournaments(response.data);
      if (response.data.length > 0 && !selectedTournament) setSelectedTournament(response.data[0].id);
    } catch (error) { console.error(error); }
  }

  async function loadTeams(tournamentId) {
    try {
      const response = await api.get(`/tournaments/${tournamentId}/teams`);
      setTeams(response.data);
    } catch (error) { console.error(error); }
  }

  async function loadStandings(tournamentId) {
    try {
      const response = await api.get(`/standings/${tournamentId}`);
      setStandings(response.data);
    } catch (error) { console.error(error); }
  }

  async function simulateQualification() {
    if (!selectedTeam || !opponents) return alert("Select a team and enter opponents.");
    setLoading(true);
    try {
      const matchList = opponents.split(",").map(o => o.trim()).filter(o => o !== "");
      const response = await api.post("/simulate/qualify", {
        team_name: selectedTeam,
        remaining_matches: matchList
      });
      setQualificationResult(response.data);
    } catch (error) {
      console.error(error);
      alert("Qualification simulation failed.");
    }
    setLoading(false);
  }

  let reqNrr = 0;
  let targetTeamName = "";
  if (desiredRank && standings.length > 0) {
    const dRankIndex = Number(desiredRank) - 1;
    targetTeamName = standings[dRankIndex]?.team_name || "Unknown";
    reqNrr = (standings[dRankIndex]?.nrr || 0) + 0.001; 
  }

  let battingScenarios = [];
  let chaseScenarios = [];

  if (teamStats && reqNrr !== 0) {
    const pRs = teamStats.runs_scored;
    const pOs = toDecimal(teamStats.overs_faced);
    const pRc = teamStats.runs_conceded;
    const pOc = toDecimal(teamStats.overs_bowled);
    
    const totalMatchOvers = isDLS && revisedOvers ? Number(revisedOvers) : Number(matchFormat);

    if (activeTab === "batting") {
      const testScores = totalMatchOvers <= 20 ? [140, 160, 180, 200, 220, 240] : [200, 250, 300, 350, 400];
      
      battingScenarios = testScores.map(pScore => {
        const reqConcededRate = ((pRs + pScore) / (pOs + totalMatchOvers)) - reqNrr;
        
        if (reqConcededRate > 0) {
          const maxTotalConceded = reqConcededRate * (pOc + totalMatchOvers);
          const maxMatchConceded = Math.floor(maxTotalConceded - pRc);
          const minMargin = pScore - maxMatchConceded;
          
          if (maxMatchConceded < 0) return { score: pScore, margin: "Not Possible", restrict: "-" };
          if (minMargin <= 0) return { score: pScore, margin: "Any Win Works", restrict: "N/A" };
          return { score: pScore, margin: `Win by ${minMargin} runs`, restrict: `Max ${maxMatchConceded} runs` };
        }
        return { score: pScore, margin: "Not Possible", restrict: "-" };
      });
    }

    if (activeTab === "chasing") {
      const tScore = isDLS && revisedTarget ? Number(revisedTarget) : Number(targetScore);
      
      if (tScore) {
        const matchConceded = tScore - 1; 
        const reqScoredRate = reqNrr + ((pRc + matchConceded) / (pOc + totalMatchOvers));

        if (reqScoredRate > 0) {
          const finishes = [
            { label: "Standard Single", score: tScore, color: "#94a3b8" },
            { label: "Boundary Four Finish", score: tScore - 1 + 4, color: "#3b82f6" },
            { label: "Boundary Six Finish", score: tScore - 1 + 6, color: "#4ade80" }
          ];

          chaseScenarios = finishes.map(finish => {
            const totalOsAllowed = (pRs + finish.score) / reqScoredRate;
            const matchOsAllowed = totalOsAllowed - pOs;
            
            let resultOvers = "";
            if (matchOsAllowed >= totalMatchOvers) resultOvers = "Anytime (Easy Win)";
            else if (matchOsAllowed <= 0) resultOvers = "Not Possible";
            else resultOvers = `Before ${toCricket(matchOsAllowed)} overs`;

            return { ...finish, requiredOvers: resultOvers };
          });
        }
      }
    }
  }

  const inputStyle = {
    width: "100%", padding: "12px", margin: "8px 0 20px 0", fontSize: "15px",
    background: "#1e293b", color: "white", border: "1px solid #334155", borderRadius: "8px"
  };

  const btnStyle = {
    padding: "15px", background: "#8b5cf6", color: "white", border: "none", 
    borderRadius: "8px", fontWeight: "bold", cursor: "pointer", width: "100%", fontSize: "16px"
  };

  return (
    <div className="dashboard-container" style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "30px" }}>
        <h1 className="dashboard-title">🔮 NRR Scenario Simulator</h1>
        <p className="dashboard-subtitle">Simulate target chases, victory margins, and qualification pathways.</p>
      </div>

      {/* GLOBAL CONTROLS */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <select className="selector" value={selectedTournament} onChange={(e) => setSelectedTournament(e.target.value)} style={{ flex: 1, margin: 0 }}>
          <option value="">Tournament...</option>
          {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select className="selector" value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)} style={{ flex: 1, margin: 0 }}>
          <option value="">Select Target Team...</option>
          {teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
        </select>
        <select className="selector" value={matchFormat} onChange={(e) => setMatchFormat(e.target.value)} style={{ width: "120px", margin: 0 }} disabled={isDLS}>
          <option value="20">T20 (20v)</option>
          <option value="50">ODI (50v)</option>
        </select>
      </div>

      {teamStats && (
        <div style={{ background: "rgba(59, 130, 246, 0.1)", border: "1px solid #3b82f6", padding: "15px", borderRadius: "8px", marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <span style={{ color: "#94a3b8", fontSize: "14px" }}>Current {selectedTeam} NRR:</span>
            <strong style={{ color: "white", marginLeft: "10px", fontSize: "16px" }}>{teamStats.nrr > 0 ? `+${teamStats.nrr.toFixed(3)}` : teamStats.nrr.toFixed(3)}</strong>
          </div>
        </div>
      )}

      {/* 🏆 LIVE POINTS TABLE (Added for quick reference during simulation) */}
      <div className="match-card" style={{ padding: "20px", marginBottom: "30px", overflowX: "auto" }}>
        <h3 style={{ color: "white", marginTop: 0, borderBottom: "1px solid #334155", paddingBottom: "15px" }}>
          🏆 Official Points Table
        </h3>
        {standings.length > 0 ? (
          <table style={{ width: "100%", textAlign: "center", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ color: "#94a3b8", borderBottom: "2px solid #334155", fontSize: "14px" }}>
                <th style={{ padding: "15px 10px", textAlign: "left" }}>Team</th>
                <th style={{ padding: "15px 10px" }}>M</th>
                <th style={{ padding: "15px 10px" }}>W</th>
                <th style={{ padding: "15px 10px" }}>L</th>
                <th style={{ padding: "15px 10px" }}>T</th>
                <th style={{ padding: "15px 10px" }}>NR</th>
                <th style={{ padding: "15px 10px" }}>Pts</th>
                <th style={{ padding: "15px 10px" }}>NRR</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((team, index) => (
                <tr key={team.team_name} style={{ borderBottom: "1px solid #1e293b", color: "white", background: index < 4 ? "rgba(56, 189, 248, 0.05)" : "transparent" }}>
                  <td style={{ padding: "15px 10px", textAlign: "left", fontWeight: "bold" }}>
                    <span style={{ color: index < 4 ? "#38bdf8" : "#64748b", marginRight: "12px", fontSize: "16px" }}>{index + 1}</span> 
                    {team.team_name}
                  </td>
                  <td style={{ padding: "15px 10px" }}>{team.matches}</td>
                  <td style={{ padding: "15px 10px", color: "#4ade80" }}>{team.wins}</td>
                  <td style={{ padding: "15px 10px", color: "#f87171" }}>{team.losses}</td>
                  <td style={{ padding: "15px 10px", color: "#fbbf24" }}>{team.ties}</td>
                  <td style={{ padding: "15px 10px", color: "#94a3b8" }}>{team.no_results}</td>
                  <td style={{ padding: "15px 10px", fontWeight: "bold", color: "#38bdf8", fontSize: "16px" }}>{team.points}</td>
                  <td style={{ padding: "15px 10px", fontWeight: "bold", color: team.nrr >= 0 ? "#4ade80" : "#f87171" }}>
                    {team.nrr > 0 ? `+${team.nrr.toFixed(3)}` : team.nrr.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ color: "#94a3b8", textAlign: "center", padding: "30px", fontStyle: "italic" }}>
            No standings available. Select a tournament or enter match results.
          </div>
        )}
      </div>

      {/* DLS SIMULATOR CONTROLS */}
      {(activeTab === "batting" || activeTab === "chasing") && (
        <div className="match-card" style={{ padding: "15px", marginBottom: "20px", borderLeft: isDLS ? "4px solid #0ea5e9" : "4px solid transparent" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "12px", color: "white", cursor: "pointer", fontSize: "15px", fontWeight: "bold" }}>
            <input
              type="checkbox"
              style={{ width: "20px", height: "20px", cursor: "pointer", accentColor: "#0ea5e9" }}
              checked={isDLS}
              onChange={(e) => {
                setIsDLS(e.target.checked);
                if (!e.target.checked) {
                  setRevisedTarget("");
                  setRevisedOvers("");
                }
              }}
            />
            Simulate DLS / Reduced Match
          </label>

          {isDLS && (
            <div style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
              {activeTab === "chasing" && (
                <div style={{ flex: 1 }}>
                  <label style={{ color: "#0ea5e9", fontSize: "12px", fontWeight: "bold" }}>DLS Revised Target</label>
                  <input type="number" style={{...inputStyle, borderColor: "#0ea5e9"}} value={revisedTarget} onChange={(e) => setRevisedTarget(e.target.value)} placeholder="e.g. 151" />
                </div>
              )}
              <div style={{ flex: 1 }}>
                <label style={{ color: "#0ea5e9", fontSize: "12px", fontWeight: "bold" }}>Revised Max Overs</label>
                <input type="number" step="0.1" style={{...inputStyle, borderColor: "#0ea5e9"}} value={revisedOvers} onChange={(e) => setRevisedOvers(e.target.value)} placeholder="e.g. 15.0" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODULE NAVIGATION */}
      <div style={{ display: "flex", borderBottom: "1px solid #334155", marginBottom: "30px" }}>
        <button onClick={() => setActiveTab("batting")} style={{ flex: 1, padding: "15px", background: "none", border: "none", borderBottom: activeTab === "batting" ? "3px solid #3b82f6" : "3px solid transparent", color: activeTab === "batting" ? "white" : "#94a3b8", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }}>
          🏏 A. Batting First
        </button>
        <button onClick={() => setActiveTab("chasing")} style={{ flex: 1, padding: "15px", background: "none", border: "none", borderBottom: activeTab === "chasing" ? "3px solid #3b82f6" : "3px solid transparent", color: activeTab === "chasing" ? "white" : "#94a3b8", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }}>
          🏃‍♂️ B. Chasing
        </button>
        <button onClick={() => setActiveTab("qualify")} style={{ flex: 1, padding: "15px", background: "none", border: "none", borderBottom: activeTab === "qualify" ? "3px solid #3b82f6" : "3px solid transparent", color: activeTab === "qualify" ? "white" : "#94a3b8", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }}>
          🏆 C. Qualification
        </button>
      </div>

      {/* DYNAMIC TARGET RANK SELECTOR */}
      {(activeTab === "batting" || activeTab === "chasing") && (
        <div style={{ marginBottom: "20px" }}>
          <label style={{ color: "#4ade80", fontWeight: "bold", fontSize: "14px" }}>Select Goal: Desired Tournament Rank</label>
          <select style={inputStyle} value={desiredRank} onChange={(e) => setDesiredRank(e.target.value)}>
            <option value="">Select Target Rank...</option>
            {standings.map((s, idx) => (
              <option key={s.team_name} value={idx + 1}>Overtake Rank #{idx + 1} ({s.team_name})</option>
            ))}
          </select>
        </div>
      )}

      {/* MODULE A: BATTING FIRST */}
      {activeTab === "batting" && (
        <div className="match-card" style={{ padding: "30px", background: "#0f172a" }}>
          <h2 style={{ marginTop: 0, color: "white", fontSize: "20px" }}>Simulate Victory Margins</h2>
          <p style={{ color: "#94a3b8", fontSize: "14px", marginBottom: "25px" }}>See exactly how many runs {selectedTeam || "Team A"} needs to win by to secure Rank #{desiredRank || "?"}.</p>
          
          {desiredRank ? (
            <div style={{ marginTop: "20px" }}>
              <h3 style={{ color: "white", fontSize: "16px", marginBottom: "15px" }}>📊 Required Victory Margins {isDLS && <span style={{color: "#0ea5e9"}}>(In {revisedOvers} Overs)</span>}</h3>
              
              <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse", background: "#1e293b", borderRadius: "8px", overflow: "hidden" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #334155", background: "#0f172a" }}>
                    <th style={{ padding: "15px", color: "#94a3b8" }}>If you score...</th>
                    <th style={{ padding: "15px", color: "#94a3b8" }}>Required Win Margin</th>
                    <th style={{ padding: "15px", color: "#94a3b8", textAlign: "right" }}>Restrict Opponent To</th>
                  </tr>
                </thead>
                <tbody>
                  {battingScenarios.map((scen, idx) => (
                    <tr key={idx} style={{ borderBottom: "1px solid #0f172a" }}>
                      <td style={{ padding: "15px", color: "white", fontWeight: "bold" }}>
                        {scen.score} runs
                      </td>
                      <td style={{ padding: "15px", color: scen.margin.includes("Not Possible") ? "#f87171" : "#4ade80", fontWeight: "bold" }}>
                        {scen.margin}
                      </td>
                      <td style={{ padding: "15px", textAlign: "right", color: "#cbd5e1" }}>
                        {scen.restrict}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: "30px", textAlign: "center", border: "1px dashed #334155", borderRadius: "8px", color: "#94a3b8" }}>
              Please select a Desired Tournament Rank above to generate the victory matrix.
            </div>
          )}
        </div>
      )}

      {/* MODULE B: CHASING */}
      {activeTab === "chasing" && (
        <div className="match-card" style={{ padding: "30px", background: "#0f172a" }}>
          <h2 style={{ marginTop: 0, color: "white", fontSize: "20px" }}>Simulate Target Chase (Over Limits)</h2>
          <p style={{ color: "#94a3b8", fontSize: "14px", marginBottom: "25px" }}>What over must {selectedTeam || "Team B"} finish the chase to secure Rank #{desiredRank || "?"}?</p>
          
          <label style={{ color: "#cbd5e1", fontWeight: "bold", fontSize: "14px" }}>Target Score to Chase</label>
          <input type="number" style={inputStyle} placeholder="e.g. 292" value={targetScore} onChange={(e) => setTargetScore(e.target.value)} disabled={isDLS} />
          {isDLS && <p style={{color: "#0ea5e9", fontSize: "12px", marginTop: "-15px"}}>*Using DLS Revised Target above</p>}
          
          {chaseScenarios.length > 0 && desiredRank && (targetScore || isDLS) && (
            <div style={{ marginTop: "20px" }}>
              <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse", background: "#1e293b", borderRadius: "8px", overflow: "hidden" }}>
                <tbody>
                  {chaseScenarios.map((scen, idx) => (
                    <tr key={idx} style={{ borderBottom: "1px solid #0f172a" }}>
                      <td style={{ padding: "15px", color: scen.color, fontWeight: "bold" }}>
                        {scen.label} <span style={{ color: "#64748b", fontSize: "12px", marginLeft: "10px" }}>(End Score: {scen.score})</span>
                      </td>
                      <td style={{ padding: "15px", textAlign: "right" }}>
                        <span style={{ 
                          background: scen.requiredOvers.includes("Not Possible") ? "rgba(248,113,113,0.1)" : "rgba(59,130,246,0.1)",
                          color: scen.requiredOvers.includes("Not Possible") ? "#f87171" : "#3b82f6",
                          padding: "6px 12px", borderRadius: "6px", fontWeight: "bold"
                        }}>
                          {scen.requiredOvers}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODULE C: QUALIFICATION */}
      {activeTab === "qualify" && (
        <div className="match-card" style={{ padding: "30px", background: "#0f172a" }}>
          <h2 style={{ marginTop: 0, color: "white", fontSize: "20px" }}>Qualification Predictor</h2>
          <p style={{ color: "#94a3b8", fontSize: "14px", marginBottom: "25px" }}>What combinations of wins/losses will secure qualification for {selectedTeam || "Team C"}?</p>
          
          <label style={{ color: "#cbd5e1", fontWeight: "bold", fontSize: "14px" }}>Remaining Opponents (Comma Separated)</label>
          <input type="text" style={inputStyle} placeholder="e.g. IND, PAK, AUS" value={opponents} onChange={(e) => setOpponents(e.target.value)} />
          
          <button style={btnStyle} onClick={simulateQualification} disabled={loading}>
            {loading ? "Simulating Database Outcomes..." : "Generate Qualification Scenarios"}
          </button>

          {qualificationResult.length > 0 && (
            <div style={{ marginTop: "25px", border: "1px solid #334155", borderRadius: "8px", overflow: "hidden" }}>
              <table style={{ width: "100%", textAlign: "center", borderCollapse: "collapse" }}>
                <thead style={{ background: "#1e293b" }}>
                  <tr>
                    <th style={{ padding: "15px", color: "white" }}>Match Outcomes</th>
                    <th style={{ padding: "15px", color: "white" }}>Final Record</th>
                    <th style={{ padding: "15px", color: "white" }}>Qualifies?</th>
                  </tr>
                </thead>
                <tbody style={{ background: "#0f172a" }}>
                  {qualificationResult.map((scenario, index) => (
                    <tr key={index} style={{ borderBottom: "1px solid #1e293b" }}>
                      <td style={{ padding: "15px", color: "#cbd5e1", fontSize: "14px" }}>
                        {scenario.outcomes.length > 0 ? scenario.outcomes.join(" → ") : "No Matches"}
                      </td>
                      <td style={{ padding: "15px", color: "white", fontWeight: "bold" }}>{scenario.wins}W - {scenario.losses}L</td>
                      <td style={{ padding: "15px", fontWeight: "bold", color: scenario.qualification_possible ? "#4ade80" : "#f87171" }}>
                        {scenario.qualification_possible ? "YES" : "NO"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

export default Simulate;