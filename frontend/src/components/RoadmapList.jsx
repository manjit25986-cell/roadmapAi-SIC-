import { motion } from "motion/react";
import { Link } from "react-router";

export default function RoadmapList({ items, empty }) {
  if (!items) return <p className="muted">Loading roadmaps…</p>;
  if (!items.length) return <p className="muted">{empty}</p>;
  return (
    <ul className="list">
      {items.map((r) => (
        <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} whileHover={{ x: 6 }}>
          <Link to={`/roadmap/${r.slug}`}>
            <h3>{r.title}</h3>
            <p>{r.description}</p>
            <small>{[r.durationWeeks && `${r.durationWeeks} weeks`, ...(r.tags ?? []).slice(0, 3)].filter(Boolean).join(", ")}</small>
          </Link>
        </motion.li>
      ))}
    </ul>
  );
}
