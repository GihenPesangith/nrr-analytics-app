import { BrowserRouter, Routes, Route } from "react-router-dom";

// Component Imports
import Layout from "./components/Layout";

// Page Imports
import TournamentSetup from "./pages/TournamentSetup";
import Fixtures from "./pages/Fixtures";
import EnterResult from "./pages/EnterResult";
import LiveMatch from "./pages/LiveMatch";
import Simulate from "./pages/Simulate";
import Dashboard from "./pages/Dashboard";
import MatchHistory from "./pages/MatchHistory"; 

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          {/* Default Route */}
          <Route path="/" element={<Dashboard />} />
          
          {/* Sidebar Routes */}
          <Route path="/tournaments" element={<TournamentSetup />} />
          <Route path="/results" element={<EnterResult />} />

          <Route path="/fixtures" element={<Fixtures />} />
          <Route path="/live" element={<LiveMatch />} />
          <Route path="/simulate" element={<Simulate />} />
          
          <Route path="/history" element={<MatchHistory />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;