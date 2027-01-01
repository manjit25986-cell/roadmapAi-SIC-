import { motion } from "motion/react";
import InstallCard from "./components/InstallCard.jsx";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import ContextHeader from "./components/ContextHeader.jsx";
import Navbar from "./components/Navbar.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Landing from "./pages/Landing.jsx";
import Explore from "./pages/Explore.jsx";
import Generate from "./pages/Generate.jsx";
import Settings from "./pages/Settings.jsx";
import FlowLoader from "./components/FlowLoader.jsx";
import Roadmap from "./pages/Roadmap.jsx";
import InstallButton from "./components/InstallButton.jsx";

export default function App() {
  const { user, loading, error } = useAuth();
  const { pathname } = useLocation();
  const [mode, setMode] = useState(() => localStorage.getItem("theme") ?? "system");
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  const [systemDark, setSystemDark] = useState(dark.matches);
  const theme = mode === "system" ? (systemDark ? "dark" : "light") : mode;
  useEffect(() => {
    const change = (e) => setSystemDark(e.matches);
    dark.addEventListener("change", change);
    return () => dark.removeEventListener("change", change);
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("theme", mode); }, [theme, mode]);

  if (loading) return <div className="boot"><FlowLoader /></div>;
  const signedIn = (page) => (user ? page : <Navigate to="/login" replace state={{ from: pathname }} />);
  const home = pathname === "/";

  return (
    <div className={home ? "shell home" : "shell"}>
      <Navbar theme={theme} setMode={setMode} />
      <InstallButton />
      <div className="workspace">
        {!home && !pathname.startsWith("/roadmap/") && <ContextHeader />}
        <motion.main key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
          {error && <p className="error">{error}</p>}
          {pathname !== "/settings" && !pathname.startsWith("/roadmap/") && <InstallCard compact />}
          <Routes>
            <Route path="/login" element={<Auth />} />
            <Route path="/" element={user ? <Navigate to="/explore" replace /> : <Landing />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/dashboard" element={signedIn(<Dashboard />)} />
            <Route path="/generate" element={signedIn(<Generate />)} />
            <Route path="/roadmap/:slug" element={<Roadmap key={pathname} theme={theme} />} />
            <Route path="/settings" element={<Settings mode={mode} setMode={setMode} />} />
            <Route path="*" element={<p>Page not found.</p>} />
          </Routes>
        </motion.main>
      </div>
    </div>
  );
}
