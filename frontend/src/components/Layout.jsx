import { Link, useLocation } from "react-router-dom";

function Layout({ children }) {
  const location = useLocation();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/",
      icon: "🏠"
    },
    {
      name: "Tournament Setup",
      path: "/tournaments",
      icon: "⚙️"
    },
    {
      name: "Fixtures",
      path: "/fixtures",
      icon: "📅"
    },
    {
      name: "Enter Result",
      path: "/results",
      icon: "📝"
    },
    {
      name: "Match History",
      path: "/history",
      icon: "📖"
    },
    {
      name: "Live Predictor",
      path: "/live",
      icon: "🏏"
    },
    {
      name: "Simulator",
      path: "/simulate",
      icon: "🔮"
    }
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h1 className="logo">
          🏏 NRR Analytics
        </h1>
        <nav>
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={
                location.pathname === item.path
                  ? "nav-link active"
                  : "nav-link"
              }
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;