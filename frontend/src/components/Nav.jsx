import { ArrowLeft, Compass, House, LogIn, LogOut, Moon, Plus, Route, Settings, Sun } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { logout } from "../lib/firebase.js";

function links(user) {
  return user
    ? [
        ["/explore", "Explore", Compass],
        ["/dashboard", "My roadmaps", Route],
        ["/generate", "Create", Plus, "create"],
        ["/settings", "Settings", Settings],
      ]
    : [
        ["/", "Home", House],
        ["/explore", "Explore", Compass],
        ["/login", "Sign in", LogIn],
        ["/settings", "Settings", Settings],
      ];
}

function ThemeButton({ theme, setMode, className = "icon-btn" }) {
  const dark = theme === "dark";
  return (
    <button className={className} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} onClick={() => setMode(dark ? "light" : "dark")}>
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

// Desktop: left sidebar
export function Sidebar({ theme, setMode }) {
  const { user } = useAuth();
  return (
    <aside className="sidebar">
      <Link to={user ? "/dashboard" : "/"} className="brand"><img src="/logo.svg" alt="" width="30" height="30" />Pathly</Link>
      <nav aria-label="Main">
        {links(user).map(([to, label, Icon, extra = ""]) => (
          <NavLink key={to} to={to} end={to === "/"} className={`nav-item ${extra}`}>
            <Icon size={19} aria-hidden="true" /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-foot">
        <ThemeButton theme={theme} setMode={setMode} className="nav-item" />
        {user && <button className="nav-item" onClick={logout}><LogOut size={19} aria-hidden="true" /><span>Sign out</span></button>}
      </div>
    </aside>
  );
}

// Phone: bottom tabs
export function TabBar() {
  const { user } = useAuth();
  return (
    <nav className="tabbar" aria-label="Main">
      {links(user).map(([to, label, Icon, extra = ""]) => (
        <NavLink key={to} to={to} end={to === "/"} className={`tab ${extra}`}>
          <Icon size={22} aria-hidden="true" /><span>{label.replace("My roadmaps", "My maps")}</span>
        </NavLink>
      ))}
    </nav>
  );
}

// Phone: top bar. Back button on inner pages, logo on the main ones.
export function TopBar({ theme, setMode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const inner = pathname.startsWith("/roadmap/") || pathname === "/generate" || pathname === "/login";
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/explore"));
  return (
    <header className="topbar">
      {inner
        ? <button className="icon-btn" aria-label="Go back" onClick={back}><ArrowLeft size={22} /></button>
        : <Link to="/" className="brand"><img src="/logo.svg" alt="" width="28" height="28" />Pathly</Link>}
      <span className="spacer" />
      <ThemeButton theme={theme} setMode={setMode} />
    </header>
  );
}
