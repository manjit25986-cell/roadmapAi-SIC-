import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import FlowLoader from "./components/FlowLoader.jsx";
import { Sidebar, TabBar, TopBar } from "./components/Nav.jsx";
import OfflineBanner from "./components/OfflineBanner.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Explore from "./pages/Explore.jsx";
import Generate from "./pages/Generate.jsx";
import Landing from "./pages/Landing.jsx";
import Roadmap from "./pages/Roadmap.jsx";
import Settings from "./pages/Settings.jsx";

const BAR_COLOR = { light: "#f4f5f9", dark: "#11131c" };

export default function App() {
  const { user, loading, error } = useAuth();
  const { pathname } = useLocation();
  const [mode, setMode] = useState(() => localStorage.getItem("theme") ?? "system");
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const theme = mode === "system" ? (systemDark ? "dark" : "light") : mode;

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const change = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", change);
    return () => mq.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", mode);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOR[theme]);
  }, [theme, mode]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  if (loading) return <div className="boot"><FlowLoader /></div>;
  const signedIn = (page) => (user ? page : <Navigate to="/login" replace state={{ from: pathname }} />);

  // the public home page has its own header and no app navigation
  if (pathname === "/" && !user) return <><OfflineBanner /><Landing theme={theme} setMode={setMode} /></>;

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <Sidebar theme={theme} setMode={setMode} />
      <div className="workspace">
        <TopBar theme={theme} setMode={setMode} />
        <OfflineBanner />
        <main id="main">
          {error && <p className="error">{error}</p>}
          <Routes>
            <Route path="/login" element={<Auth />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/dashboard" element={signedIn(<Dashboard />)} />
            <Route path="/generate" element={signedIn(<Generate />)} />
            <Route path="/roadmap/:slug" element={<Roadmap key={pathname} theme={theme} />} />
            <Route path="/settings" element={<Settings mode={mode} setMode={setMode} />} />
            <Route path="*" element={<div className="empty"><p>Page not found.</p></div>} />
          </Routes>
        </main>
      </div>
      <TabBar />
    </div>
  );
}
