import { useEffect, useState } from "react"; 
import api from "../api/client";
// 👇 IMPORT GLOBAL CONTEXT 👇
import { useTournament } from "../context/TournamentContext";

function TournamentSetup() {
  const [name, setName] = useState("");
  const [format, setFormat] = useState("T20");
  const [maxOvers, setMaxOvers] = useState(20);
  const [teams, setTeams] = useState([""]);
  const [loading, setLoading] = useState(false);
  const [template, setTemplate] = useState("league");
  
  const [tournaments, setTournaments] = useState([]);

  // 👇 INITIALIZE GLOBAL CONTEXT 👇
  const { selectedTournament, setSelectedTournament } = useTournament();

  const [stages, setStages] = useState([
    {
      name: "League Stage",
      stage_type: "league",
      order: 1,
      qualification_count: 4,
      qualification_position_start: "",
      qualification_position_end: ""
    }
  ]);

  useEffect(() => {
    loadTournaments();
  }, []);

  async function loadTournaments() {
    try {
      const response = await api.get("/tournaments/");
      setTournaments(response.data);
    } catch (error) {
      console.error("Failed to load tournaments:", error);
    }
  }

  // 👇 UPDATED DELETE TOURNAMENT ROUTINE WITH GLOBAL RESET 👇
  async function deleteTournament(tournamentId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this tournament? This will permanently wipe all associated teams, fixtures, and match records."
    );

    if (!confirmed) {
      return;
    }

    try {
      await api.delete(`/tournaments/${tournamentId}`);
      
      // Safety check: If the deleted tournament was the one actively 
      // selected in the global app context, reset it so the app doesn't break.
      if (String(selectedTournament) === String(tournamentId)) {
        setSelectedTournament("");
      }

      loadTournaments(); // Refresh the list automatically
      alert("Tournament deleted successfully");
    } catch (error) {
      console.error(error);
      alert("Failed to delete tournament");
    }
  }

  function handleTemplateChange(value) {
    setTemplate(value);

    if (value === "league") {
      setStages([
        { name: "League Stage", stage_type: "league", order: 1, qualification_count: 0, qualification_position_start: "", qualification_position_end: "" }
      ]);
    } else if (value === "league_final") {
      setStages([
        { name: "League Stage", stage_type: "league", order: 1, qualification_count: 2, qualification_position_start: "", qualification_position_end: "" },
        { name: "Final", stage_type: "final", order: 2, qualification_count: 0, qualification_position_start: 1, qualification_position_end: 2 }
      ]);
    } else if (value === "ipl") {
      setStages([
        { name: "League Stage", stage_type: "league", order: 1, qualification_count: 4, qualification_position_start: "", qualification_position_end: "" },
        { name: "Qualifier 1", stage_type: "knockout", order: 2, qualification_count: 0, qualification_position_start: 1, qualification_position_end: 2 },
        { name: "Eliminator", stage_type: "knockout", order: 3, qualification_count: 0, qualification_position_start: 3, qualification_position_end: 4 },
        { name: "Qualifier 2", stage_type: "knockout", order: 4, qualification_count: 0, qualification_position_start: "", qualification_position_end: "" },
        { name: "Final", stage_type: "final", order: 5, qualification_count: 0, qualification_position_start: "", qualification_position_end: "" }
      ]);
    } else if (value === "world_cup") {
      setStages([
        { name: "Group A", stage_type: "league", order: 1, qualification_count: 2, qualification_position_start: "", qualification_position_end: "" },
        { name: "Group B", stage_type: "league", order: 2, qualification_count: 2, qualification_position_start: "", qualification_position_end: "" },
        { name: "Semi Final", stage_type: "knockout", order: 3, qualification_count: 0, qualification_position_start: "", qualification_position_end: "" },
        { name: "Final", stage_type: "final", order: 4, qualification_count: 0, qualification_position_start: "", qualification_position_end: "" }
      ]);
    } else if (value === "custom") {
      setStages([]);
    }
  }

  async function createTournament() {
    if (!name.trim()) {
      alert("Tournament name required");
      return;
    }

    const cleanedTeams = teams
      .map(team => team.trim())
      .filter(team => team !== "");

    if (cleanedTeams.length < 2) {
      alert("At least 2 teams required");
      return;
    }

    const uniqueTeams = new Set(cleanedTeams);

    if (uniqueTeams.size !== cleanedTeams.length) {
      alert("Duplicate teams not allowed");
      return;
    }

    try {
      setLoading(true);

      await api.post("/tournaments/", {
        name,
        format_type: format, 
        max_overs: Number(maxOvers),
        teams: cleanedTeams,
        stages: stages.map(stage => ({
          ...stage,
          qualification_count: Number(stage.qualification_count),
          qualification_position_start: stage.qualification_position_start ? Number(stage.qualification_position_start) : null,
          qualification_position_end: stage.qualification_position_end ? Number(stage.qualification_position_end) : null
        }))
      });

      alert("Tournament created successfully!");
      loadTournaments(); // Refresh the list below

      // Reset form
      setName("");
      setFormat("T20");
      setMaxOvers(20);
      setTeams([""]);
      setTemplate("league");
      setStages([
        { name: "League Stage", stage_type: "league", order: 1, qualification_count: 4, qualification_position_start: "", qualification_position_end: "" }
      ]);

    } catch (error) {
      console.error(error);
      alert("Error creating tournament");
    } finally {
      setLoading(false);
    }
  }

  function updateTeam(index, value) {
    const updatedTeams = [...teams];
    updatedTeams[index] = value;
    setTeams(updatedTeams);
  }

  function addTeamField() {
    setTeams([...teams, ""]);
  }

  function addStage() {
    setStages([
      ...stages,
      {
        name: "",
        stage_type: "league",
        order: stages.length + 1,
        qualification_count: 0,
        qualification_position_start: "",
        qualification_position_end: ""
      }
    ]);
  }

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">⚙️ Tournament Setup</h1>
      <p className="dashboard-subtitle">Configure rules, teams, and tournament stages.</p>
      <hr style={{ borderColor: "#1e293b", margin: "20px 0" }} />

      <div style={{ display: "flex", gap: "40px", flexWrap: "wrap" }}>
        
        {/* LEFT COLUMN: Basic Info & Teams */}
        <div style={{ display: "flex", flexDirection: "column", gap: "15px", flex: "1", minWidth: "300px" }}>
          <h2 className="section-title" style={{ marginTop: 0, color: "white" }}>Tournament Details</h2>
          
          <input
            className="selector"
            type="text"
            placeholder="Tournament Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <select
            className="selector"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="T20">T20</option>
            <option value="ODI">ODI</option>
            <option value="Custom">Custom</option>
          </select>

          <input
            className="selector"
            type="number"
            placeholder="Max Overs"
            value={maxOvers}
            onChange={(e) => setMaxOvers(e.target.value)}
          />

          <h2 className="section-title" style={{ marginTop: "15px", color: "white" }}>Participating Teams</h2>

          {teams.map((team, index) => (
            <input
              className="selector"
              key={index}
              type="text"
              placeholder={`Team ${index + 1}`}
              value={team}
              onChange={(e) => updateTeam(index, e.target.value)}
            />
          ))}

          <button 
            onClick={addTeamField}
            style={{ padding: "12px", background: "#334155", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" }}
          >
            + Add Team Field
          </button>
        </div>

        {/* RIGHT COLUMN: Stages Setup */}
        <div style={{ display: "flex", flexDirection: "column", gap: "15px", flex: "1", minWidth: "300px" }}>
          <h2 className="section-title" style={{ marginTop: 0, color: "white" }}>Tournament Template</h2>
          <select
            className="selector"
            value={template}
            onChange={(e) => handleTemplateChange(e.target.value)}
          >
            <option value="league">Simple League</option>
            <option value="league_final">League + Final</option>
            <option value="ipl">IPL Style Playoffs</option>
            <option value="world_cup">World Cup</option>
            <option value="custom">Custom Tournament</option>
          </select>

          <h2 className="section-title" style={{ marginTop: "15px", color: "white" }}>Tournament Stages</h2>

          {stages.map((stage, index) => (
            <div key={index} className="match-card" style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "20px" }}>
              <input
                className="selector"
                type="text"
                placeholder="Stage Name (e.g. Semi-Finals)"
                value={stage.name}
                onChange={(e) => {
                  const updated = [...stages];
                  updated[index].name = e.target.value;
                  setStages(updated);
                }}
              />

              <select
                className="selector"
                value={stage.stage_type}
                onChange={(e) => {
                  const updated = [...stages];
                  updated[index].stage_type = e.target.value;
                  setStages(updated);
                }}
              >
                <option value="league">League</option>
                <option value="knockout">Knockout</option>
                <option value="final">Final</option>
              </select>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ color: "#94a3b8", fontSize: "14px", flex: 1 }}>Qualifiers:</span>
                <input
                  className="selector"
                  type="number"
                  placeholder="Count"
                  style={{ width: "100px", margin: 0 }}
                  value={stage.qualification_count}
                  onChange={(e) => {
                    const updated = [...stages];
                    updated[index].qualification_count = e.target.value;
                    setStages(updated);
                  }}
                />
              </div>

              {stage.stage_type !== "league" && (
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <input
                    className="selector"
                    type="number"
                    placeholder="Position Start"
                    style={{ flex: 1, margin: 0 }}
                    value={stage.qualification_position_start || ""}
                    onChange={(e) => {
                      const updated = [...stages];
                      updated[index].qualification_position_start = e.target.value;
                      setStages(updated);
                    }}
                  />
                  <input
                    className="selector"
                    type="number"
                    placeholder="Position End"
                    style={{ flex: 1, margin: 0 }}
                    value={stage.qualification_position_end || ""}
                    onChange={(e) => {
                      const updated = [...stages];
                      updated[index].qualification_position_end = e.target.value;
                      setStages(updated);
                    }}
                  />
                </div>
              )}
            </div>
          ))}

          <button 
            onClick={addStage}
            style={{ padding: "12px", background: "#334155", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" }}
          >
            + Add Stage Field
          </button>
        </div>
      </div>

      <hr style={{ borderColor: "#1e293b", margin: "30px 0" }} />

      <button
        onClick={createTournament}
        disabled={loading}
        style={{ 
          padding: "15px", background: "#2563eb", color: "white", border: "none", borderRadius: "10px", 
          cursor: loading ? "not-allowed" : "pointer", fontWeight: "bold", fontSize: "16px", width: "100%", opacity: loading ? 0.7 : 1
        }}
      >
        {loading ? "Creating Tournament..." : "Create Tournament"}
      </button>

      {/* ACTIVE TOURNAMENTS MANAGEMENT */}
      <div style={{ marginTop: "50px" }}>
        <h2 className="section-title" style={{ color: "white", marginBottom: "20px" }}>🏆 Active Tournaments</h2>
        {tournaments.length === 0 ? (
          <div style={{ color: "#94a3b8", fontStyle: "italic", textAlign: "center", padding: "30px", border: "1px dashed #334155", borderRadius: "8px" }}>
            No active tournaments found. Create one above to get started.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {tournaments.map((tournament) => (
              <div 
                key={tournament.id} 
                className="match-card" 
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px" }}
              >
                <div>
                  <h4 style={{ margin: 0, color: "white", fontSize: "18px" }}>{tournament.name}</h4>
                  <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "13px" }}>
                    Format: <span style={{ color: "#38bdf8", fontWeight: "bold" }}>{tournament.format}</span> | Max Allocation: {tournament.max_overs} Overs
                  </p>
                </div>
                
                <button
                  className="delete-btn"
                  onClick={() => deleteTournament(tournament.id)}
                  style={{
                    padding: "10px 20px", background: "rgba(239, 68, 68, 0.1)", color: "#ef4444",
                    border: "1px solid rgba(239, 68, 68, 0.3)", borderRadius: "6px", fontWeight: "bold",
                    cursor: "pointer", transition: "all 0.2s"
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = "#ef4444";
                    e.target.style.color = "white";
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = "rgba(239, 68, 68, 0.1)";
                    e.target.style.color = "#ef4444";
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

export default TournamentSetup;