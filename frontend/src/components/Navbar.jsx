import { motion } from "motion/react";
import { Link, NavLink, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { logout } from "../lib/firebase.js";

export default function Navbar({ theme, setTheme }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const links = [["/explore", "Explore"], ...(user ? [["/dashboard", "My roadmaps"], ["/generate", "Create"]] : [])];
  return (
    <aside className="nav">
      <Link to="/" className="brand">Roadmap AI</Link>
      <nav>
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} end>
            {pathname === to && <motion.i layoutId="marker" />}
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <button className="ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "☀ Light" : "☾ Dark"}</button>
      {user ? <><small className="muted who">{user.email}</small><button onClick={logout}>Sign out</button></> : <Link className="button" to="/login">Sign in</Link>}
    </aside>
  );
}
