import { CalendarDays, Clock } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router";
import FlowLoader from "./FlowLoader.jsx";

export default function RoadmapList({ items, empty }) {
  if (!items) return <FlowLoader />;
  if (!items.length) return <p className="muted">{empty}</p>;
  return (
    <ul className="list">
      {items.map((r) => {
        const by = r.creator?.fullName || r.creator?.username;
        return (
          <motion.li key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} whileHover={{ y: -2 }}>
            <Link className="rcard" to={`/roadmap/${r.slug}`}>
              <div className="rcard-body">
                <h3>{r.title}</h3>
                {r.description && <p className="rcard-desc">{r.description}</p>}
                {r.tags?.length > 0 && <div className="rcard-tags">{r.tags.slice(0, 3).map((t) => <span key={t}>{t}</span>)}</div>}
              </div>
              <footer className="rcard-foot">
                <span><CalendarDays size={15} aria-hidden="true" />{r.durationWeeks ? `${r.durationWeeks} weeks` : "No schedule"}</span>
                {r.weeklyHours && <span><Clock size={15} aria-hidden="true" />{r.weeklyHours} h/week</span>}
                {by && <span className="rcard-by">{by}</span>}
              </footer>
            </Link>
          </motion.li>
        );
      })}
    </ul>
  );
}
