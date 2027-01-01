import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import RoadmapList from "../components/RoadmapList.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";

export default function Explore() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [page, setPage] = useState({ items: null });
  const [error, setError] = useState("");
  const seen = useRef(new Map());
  const [version, bump] = useState(0);

  const load = (cursor) => api(`/roadmaps?q=${encodeURIComponent(q)}&tag=${encodeURIComponent(tag)}${cursor ? `&cursor=${cursor}` : ""}`);
  const learn = (items) => { for (const r of items) seen.current.set(r.id, r.tags ?? []); bump((v) => v + 1); };

  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => load().then((d) => { if (!live) return; setPage(d); learn(d.items); setError(""); }).catch((e) => live && setError(e.message)), 250);
    return () => { live = false; clearTimeout(timer); };
  }, [q, tag]);

  // topic chips come from the roadmaps already seen, most common first
  const tags = useMemo(() => {
    const count = {};
    for (const list of seen.current.values()) for (const t of list) count[t] = (count[t] ?? 0) + 1;
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t]) => t);
    return [...new Set([tag, ...top])].filter(Boolean);
  }, [version, tag]);

  const more = () => load(page.nextCursor)
    .then((d) => { learn(d.items); setPage((p) => ({ ...d, items: [...p.items, ...d.items] })); })
    .catch((e) => setError(e.message));

  return (
    <div className="explore">
      <header className="page-head">
        <h1 className="page-title">Explore</h1>
        <p className="lede">Public roadmaps you can open, save, or copy and make your own.</p>
      </header>

      <div className="finder">
        <label className="search">
          <Search size={19} aria-hidden="true" />
          <input type="search" placeholder="Search roadmaps" aria-label="Search roadmaps" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {tags.length > 0 && (
          <div className="chips scroll" role="group" aria-label="Filter by topic">
            <button className="chip action" aria-pressed={tag === ""} onClick={() => setTag("")}>All</button>
            {tags.map((t) => <button key={t} className="chip action" aria-pressed={tag === t} onClick={() => setTag(tag === t ? "" : t)}>{t}</button>)}
          </div>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <RoadmapList
        items={page.items}
        empty={q || tag ? "Nothing matches that search yet." : "No public roadmaps yet."}
        action={<Link className="button" to={user ? "/generate" : "/login"}>{user ? "Create a roadmap" : "Sign in to create one"}</Link>}
      />
      {page.nextCursor && <button className="ghost wide" onClick={more}>Show more</button>}
    </div>
  );
}
