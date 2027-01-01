import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import RoadmapList from "../components/RoadmapList.jsx";
import { TextField } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";

export default function Explore() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [page, setPage] = useState({ items: null });
  const [error, setError] = useState("");
  const load = (cursor) => api(`/roadmaps?q=${encodeURIComponent(q)}&tag=${encodeURIComponent(tag.trim())}${cursor ? `&cursor=${cursor}` : ""}`);

  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => load().then((d) => live && (setPage(d), setError(""))).catch((e) => live && setError(e.message)), 300);
    return () => { live = false; clearTimeout(timer); };
  }, [q, tag]);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Know what to learn next</h1>
          <p>Tell us your goal and weekly hours. Get a route you can follow, stop by stop.</p>
          {user ? <Link className="button" to="/generate">Create a roadmap</Link> : <Link className="button" to="/login">Sign in to create one</Link>}
        </div>
        <svg viewBox="0 0 320 220" aria-hidden="true">
          <motion.path d="M20 190 H90 Q120 190 120 160 V110 Q120 80 150 80 H210 Q240 80 240 55 V30 H300"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.8 }} />
          {[[20, 190], [120, 135], [180, 80], [300, 30]].map(([x, y], i) => (
            <motion.circle key={i} cx={x} cy={y} r="10" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.55 }} />
          ))}
        </svg>
      </section>
      <TextField type="search" placeholder="Search public roadmaps" value={q} onChange={(e) => setQ(e.target.value)} />
      <TextField className="tag" placeholder="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <RoadmapList items={page.items} empty="No public roadmaps match yet." />
      {page.nextCursor && (
        <button className="ghost" onClick={() => load(page.nextCursor).then((d) => setPage((p) => ({ ...d, items: [...p.items, ...d.items] }))).catch((e) => setError(e.message))}>Show more</button>
      )}
    </>
  );
}
