import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav style={{
      padding: "15px",
      background: "#111827",
      display: "flex",
      gap: "20px"
    }}>
      <Link to="/" style={{ color: "white", textDecoration: "none" }}>
        Dashboard
      </Link>

      <Link to="/tournaments" style={{ color: "white", textDecoration: "none" }}>
        Tournament Setup
      </Link>

      <Link to="/fixtures" style={{ color: "white", textDecoration: "none" }}>
        Fixtures
      </Link>

      <Link to="/results" style={{ color: "white", textDecoration: "none" }}>
        Enter Result
      </Link>
      
      <Link to="/history" style={{ color: "white", textDecoration: "none" }}>
        Match History
      </Link>

      <Link to="/live" style={{ color: "white", textDecoration: "none" }}>
        Live Predictor
      </Link>

      <Link to="/simulate" style={{ color: "white", textDecoration: "none" }}>
        Simulator
      </Link>
    </nav>
  );
}

export default Navbar;