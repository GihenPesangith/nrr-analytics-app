import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import "./styles.css";

// 👇 NEW: IMPORT PROVIDER 👇
import { TournamentProvider } from "./context/TournamentContext";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* 👇 NEW: WRAP APP IN PROVIDER 👇 */}
    <TournamentProvider>
      <App />
    </TournamentProvider>
  </StrictMode>,
)