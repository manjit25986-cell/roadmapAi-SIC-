import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import Navbar from "./components/Navbar.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Landing from "./pages/Landing.jsx";
import Explore from "./pages/Explore.jsx";
import Generate from "./pages/Generate.jsx";
import Roadmap from "./pages/Roadmap.jsx";

export default function App() {
  const { user, loading, error } = useAuth();
  const { pathname } = useLocation();
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") ?? "dark");
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("theme", theme); }, [theme]);

  if (loading) return <p className="muted">Loading…</p>;
  const signedIn = (page) => (user ? page : <Navigate to="/login" replace state={{ from: pathname }} />);

  return (
    <>
      <div className={pathname === "/" ? "shell home" : "shell"}>
      <Navbar theme={theme} setTheme={setTheme} />
      <motion.main key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {error && <p className="error">{error}</p>}
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route path="/" element={<Landing />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/dashboard" element={signedIn(<Dashboard />)} />
          <Route path="/generate" element={signedIn(<Generate />)} />
          <Route path="/roadmap/:slug" element={<Roadmap key={pathname} theme={theme} />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </motion.main>
      </div>
    </>
  );
}
