import { Bookmark, Compass, House, LogIn, LogOut, Map, Moon, Plus, Settings, Sun } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { logout } from "../lib/firebase.js";

export default function Navbar({ theme, setMode }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const here = pathname + search;
  const item = ([to, label, Icon, extra = ""]) => (
    <Link key={to} to={to} className={`item ${extra}`} aria-current={here === to ? "page" : undefined}>
      <Icon size={19} aria-hidden="true" /><span>{label}</span>
    </Link>
  );
  return (
    <aside className="nav">
      <Link to="/" className="brand"><img src="/logo.svg" alt="" />Pathly</Link>
      <nav aria-label="Main">
        <p className="group">Discover</p>
        {!user && item(["/", "Home", House])}
        {item(["/explore", "Explore", Compass])}
        {user && <>
          <p className="group">Library</p>
          {item(["/dashboard", "My maps", Map])}
          {item(["/dashboard?tab=saved", "Saved", Bookmark, "wide-only"])}
          {item(["/generate", "Create", Plus])}
        </>}
        <p className="group">App</p>
        {item(["/settings", "Settings", Settings])}
      </nav>
      <div className="nav-foot">
        <button className="item icon" title="Change theme" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={() => setMode(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        {user
          ? <button className="item" onClick={logout}><LogOut size={19} /><span>Sign out</span></button>
          : item(["/login", "Sign in", LogIn])}
      </div>
    </aside>
  );
}
