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

function LiveMatch() {
  const { selectedTournament, setSelectedTournament } = useTournament();
  const [tournaments, setTournaments] = useState([]);
  
  const [fixtures, setFixtures] = useState([]);
  const [standings, setStandings] = useState([]);

  const [selectedFixtureId, setSelectedFixtureId] = useState("");
  const [battingTeam, setBattingTeam] = useState("");
  const [currentScore, setCurrentScore] = useState("");
  const [currentOvers, setCurrentOvers] = useState("");
  const [wickets, setWickets] = useState("");
  const [targetScore, setTargetScore] = useState(""); 
  const [desiredRank, setDesiredRank] = useState("");

  const [isDLS, setIsDLS] = useState(false);
  const [revisedTarget, setRevisedTarget] = useState("");
  const [revisedOvers, setRevisedOvers] = useState("");

  useEffect(() => { loadTournaments(); }, []);
  
  useEffect(() => {
    if (selectedTournament) {
      loadFixtures(selectedTournament);
      loadStandings(selectedTournament);
      
      setSelectedFixtureId("");
      setBattingTeam("");
      setTargetScore("");
      setDesiredRank("");
      setIsDLS(false);
      setRevisedTarget("");
      setRevisedOvers("");
    }
  }, [selectedTournament]);

  async function loadTournaments() {
    try {
      const response = await api.get("/tournaments/");
      setTournaments(response.data);
      if (response.data.length > 0 && !selectedTournament) setSelectedTournament(response.data[0].id);
    } catch (error) { console.error(error); }
  }

  async function loadFixtures(tournamentId) {
    try {
      const response = await api.get(`/fixtures/${tournamentId}`);
      setFixtures(response.data.filter(f => f.status !== "Completed"));
    } catch (error) { console.error(error); }
  }

  async function loadStandings(tournamentId) {
    try {
      const response = await api.get(`/standings/${tournamentId}`);
      setStandings(response.data);
    } catch (error) { console.error(error); }
  }

  let predictionOutput = null;
  const activeFixture = fixtures.find(f => f.id === Number(selectedFixtureId));

  if (activeFixture && battingTeam && desiredRank && currentScore && currentOvers) {
    const isChasing = isDLS ? Number(revisedTarget) > 0 : Number(targetScore) > 0;
    const tScore = isDLS ? Number(revisedTarget) : (Number(targetScore) || 0);
    const maxOvers = isDLS ? Number(revisedOvers) : (activeFixture.overs_limit || 20);

    const cScore = Number(currentScore) || 0;
    const cOvers = toDecimal(currentOvers) || 0;
    const dRankIndex = Number(desiredRank) - 1;

    const targetTeamName = standings[dRankIndex]?.team_name || "Unknown";
    const targetNrrValue = standings[dRankIndex]?.nrr || 0;
    const reqNrr = targetNrrValue + 0.001; 

    const tStats = standings.find(s => s.team_name === battingTeam) || { runs_scored: 0, overs_faced: 0, runs_conceded: 0, overs_bowled: 0 };
    const pRs = tStats.runs_scored;
    const pOs = toDecimal(tStats.overs_faced);
    const pRc = tStats.runs_conceded;
    const pOc = toDecimal(tStats.overs_bowled);

    let reqRR = "0.00";
    let projScore = 0;
    let rankAction = "";
    let rankFeasible = true;

    if (isChasing) {
      const runsNeeded = tScore - cScore;
      const oversLeft = maxOvers - cOvers;
      reqRR = (runsNeeded > 0 && oversLeft > 0) ? (runsNeeded / oversLeft).toFixed(2) : "0.00";

      const matchConceded = tScore - 1; 
      const matchConcededOvers = maxOvers;
      
      const reqScoredRate = reqNrr + ((pRc + matchConceded) / (pOc + matchConcededOvers));
      
      if (reqScoredRate > 0) {
        const totalOsAllowed = (pRs + tScore) / reqScoredRate;
        const matchOsAllowed = totalOsAllowed - pOs;

        if (matchOsAllowed >= maxOvers) rankAction = "Any standard win achieves the desired rank.";
        else if (matchOsAllowed <= cOvers) {
          rankAction = "Not Possible. The chase is currently too slow.";
          rankFeasible = false;
        }
        else rankAction = `Must chase target in ${toCricket(matchOsAllowed)} overs or less.`;
      }

    } else {
      const currentRR = cScore / cOvers;
      projScore = Math.floor(currentRR * maxOvers);
      
      const reqConcededRate = ((pRs + projScore) / (pOs + maxOvers)) - reqNrr;
      
      if (reqConcededRate > 0) {
        const maxTotalConceded = reqConcededRate * (pOc + maxOvers);
        const maxMatchConceded = Math.floor(maxTotalConceded - pRc);
        const minMargin = projScore - maxMatchConceded;

        if (maxMatchConceded < 0) {
           rankAction = `Not Possible. Projected score (${projScore}) is too low to secure rank.`;
           rankFeasible = false;
        } else if (minMargin <= 0) {
           rankAction = "Any standard win achieves the desired rank.";
        } else {
           rankAction = `Must win by at least ${minMargin} runs (Assuming projected total of ${projScore}).`;
        }
      } else {
        rankAction = "Not Possible mathematically.";
        rankFeasible = false;
      }
    }

    predictionOutput = {
      isChasing, reqRR, projScore, targetNrrValue, rankAction, rankFeasible, targetTeamName, maxOvers,
      currentRR: (cScore / cOvers).toFixed(2)
    };
  }

  const inputStyle = {
    width: "100%", padding: "12px", margin: "5px 0", fontSize: "15px",
    background: "#0f172a", color: "white", border: "1px solid #334155", borderRadius: "8px"
  };

  return (
    <div className="dashboard-container" style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "30px" }}>
        <h1 className="dashboard-title">⚡ Live Match Prediction Engine</h1>
        <p className="dashboard-subtitle">Real-time target tracking and dynamic leaderboard ranking math.</p>
      </div>

      <select className="selector" value={selectedTournament} onChange={(e) => setSelectedTournament(e.target.value)} style={{ width: "100%", marginBottom: "20px" }}>
        <option value="">Select Tournament...</option>
        {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
        <div className="match-card" style={{ padding: "20px" }}>
          <h3 style={{ color: "white", marginTop: 0, borderBottom: "1px solid #334155", paddingBottom: "10px" }}>1. Match Configuration</h3>
          
          <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold" }}>Ongoing Match ID</label>
          <select style={inputStyle} value={selectedFixtureId} onChange={(e) => { setSelectedFixtureId(e.target.value); setBattingTeam(""); }}>
            <option value="">Select Live Fixture...</option>
            {fixtures.map(f => <option key={f.id} value={f.id}>{f.team_a} vs {f.team_b} ({f.stage})</option>)}
          </select>

          <label style={{ color: "#60a5fa", fontSize: "12px", fontWeight: "bold", display: "block", marginTop: "10px" }}>Team to Analyze (Currently Batting)</label>
          <select style={inputStyle} value={battingTeam} onChange={(e) => setBattingTeam(e.target.value)} disabled={!activeFixture}>
            <option value="">Select Team...</option>
            {activeFixture && <option value={activeFixture.team_a}>{activeFixture.team_a}</option>}
            {activeFixture && <option value={activeFixture.team_b}>{activeFixture.team_b}</option>}
          </select>

          <label style={{ color: "#4ade80", fontSize: "12px", fontWeight: "bold", display: "block", marginTop: "10px" }}>Desired Tournament Rank</label>
          <select style={inputStyle} value={desiredRank} onChange={(e) => setDesiredRank(e.target.value)}>
            <option value="">Select Target Rank...</option>
            {standings.map((s, idx) => (
              <option key={s.team_name} value={idx + 1}>Rank #{idx + 1} (Currently {s.team_name})</option>
            ))}
          </select>
        </div>

        <div className="match-card" style={{ padding: "20px" }}>
          <h3 style={{ color: "white", marginTop: 0, borderBottom: "1px solid #334155", paddingBottom: "10px" }}>2. Live Inputs</h3>
          
          <div style={{ display: "flex", gap: "10px" }}>
            <div style={{ flex: 1 }}>
              <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold" }}>Current Score</label>
              <input type="number" style={inputStyle} value={currentScore} onChange={(e) => setCurrentScore(e.target.value)} placeholder="Runs" />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold" }}>Wickets</label>
              <input type="number" style={inputStyle} value={wickets} onChange={(e) => setWickets(e.target.value)} placeholder="0-10" />
            </div>
          </div>

          <label style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold", display: "block", marginTop: "10px" }}>Current Overs (e.g., 5.3)</label>
          <input type="number" step="0.1" style={inputStyle} value={currentOvers} onChange={(e) => setCurrentOvers(e.target.value)} />

          <label style={{ color: "#fbbf24", fontSize: "12px", fontWeight: "bold", display: "block", marginTop: "10px" }}>Target Score (If Chasing Normal)</label>
          <input type="number" style={inputStyle} value={targetScore} onChange={(e) => setTargetScore(e.target.value)} placeholder="Original Target" disabled={isDLS} />
        </div>
      </div>

      <div className="match-card" style={{ padding: "20px", marginBottom: "20px", borderLeft: isDLS ? "4px solid #0ea5e9" : "4px solid transparent" }}>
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
            Apply DLS Adjustments (Rain Affected / Reduced Match)
          </label>

          {isDLS && (
            <div style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
              <div style={{ flex: 1 }}>
                <label style={{ color: "#0ea5e9", fontSize: "12px", fontWeight: "bold" }}>Revised Target Score</label>
                <input type="number" style={{...inputStyle, borderColor: "#0ea5e9"}} value={revisedTarget} onChange={(e) => setRevisedTarget(e.target.value)} placeholder="e.g. 151" />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ color: "#0ea5e9", fontSize: "12px", fontWeight: "bold" }}>Revised Max Overs</label>
                <input type="number" step="0.1" style={{...inputStyle, borderColor: "#0ea5e9"}} value={revisedOvers} onChange={(e) => setRevisedOvers(e.target.value)} placeholder="e.g. 15.0" />
              </div>
            </div>
          )}
      </div>

      {predictionOutput && (
        <div className="section" style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "10px", overflow: "hidden" }}>
          <div style={{ padding: "20px", background: "#1e293b", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ margin: 0, color: "white", fontSize: "18px" }}>
                Live Targets for <span style={{ color: "#60a5fa" }}>{battingTeam}</span>
              </h2>
              <div style={{ color: "#94a3b8", fontSize: "13px", marginTop: "4px" }}>
                Aiming for Rank #{desiredRank} (Overtaking {predictionOutput.targetTeamName})
              </div>
            </div>
            <span style={{ color: "#4ade80", fontSize: "12px", background: "rgba(74,222,128,0.1)", padding: "4px 10px", borderRadius: "12px", fontWeight: "bold" }}>
              {isDLS ? "● LIVE TRACKING (DLS ACTIVE)" : "● LIVE TRACKING"}
            </span>
          </div>

          <div style={{ padding: "20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", borderBottom: "1px solid #1e293b" }}>
            {predictionOutput.isChasing ? (
              <div style={{ textAlign: "center", background: "#1e293b", padding: "15px", borderRadius: "8px" }}>
                <div style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold" }}>Required Run Rate (In {predictionOutput.maxOvers}v)</div>
                <div style={{ color: "white", fontSize: "28px", fontWeight: "bold", marginTop: "5px" }}>{predictionOutput.reqRR}</div>
              </div>
            ) : (
              <div style={{ textAlign: "center", background: "#1e293b", padding: "15px", borderRadius: "8px" }}>
                <div style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold" }}>Projected Final Score (In {predictionOutput.maxOvers}v)</div>
                <div style={{ color: "white", fontSize: "28px", fontWeight: "bold", marginTop: "5px" }}>{predictionOutput.projScore}</div>
              </div>
            )}
            
            <div style={{ textAlign: "center", background: "#1e293b", padding: "15px", borderRadius: "8px" }}>
              <div style={{ color: "#94a3b8", fontSize: "12px", fontWeight: "bold" }}>Target NRR to Secure Rank #{desiredRank}</div>
              <div style={{ color: "#60a5fa", fontSize: "28px", fontWeight: "bold", marginTop: "5px" }}>
                {predictionOutput.targetNrrValue > 0 ? `+${predictionOutput.targetNrrValue.toFixed(3)}` : predictionOutput.targetNrrValue.toFixed(3)}
              </div>
            </div>
          </div>

          <div style={{ padding: "30px", textAlign: "center" }}>
            <div style={{ color: "#94a3b8", fontSize: "14px", fontWeight: "bold", marginBottom: "10px" }}>Required Match Action for {battingTeam}</div>
            <div style={{ 
              color: predictionOutput.rankFeasible ? "#4ade80" : "#f87171", 
              fontSize: "24px", 
              fontWeight: "bold" 
            }}>
              {predictionOutput.rankAction}
            </div>
          </div>
        </div>
      )}

      {/* 🏆 LIVE POINTS TABLE (Added to Bottom) */}
      <div className="match-card" style={{ padding: "20px", marginTop: "30px", overflowX: "auto" }}>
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

    </div>
  );
}

export default LiveMatch;