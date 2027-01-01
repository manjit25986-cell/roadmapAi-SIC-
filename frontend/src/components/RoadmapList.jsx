import { CalendarDays, Clock } from "lucide-react";
import { Link } from "react-router";

const VISIBILITY = { PRIVATE: "Private", UNLISTED: "Link only", PUBLIC: "Public" };

// Each card reads like a ticket: what it is on top, how long it takes below the dashed line.
export default function RoadmapList({ items, empty, showVisibility = false, action = null }) {
  if (!items) {
    return (
      <ul className="cards" aria-busy="true" aria-label="Loading roadmaps">
        {[0, 1, 2, 3].map((i) => <li key={i} className="rcard skeleton" />)}
      </ul>
    );
  }
  if (!items.length) return <div className="empty"><p>{empty}</p>{action}</div>;

  return (
    <ul className="cards">
      {items.map((r) => {
        const by = r.creator?.fullName || r.creator?.username;
        return (
          <li key={r.id}>
            <Link className="rcard" to={`/roadmap/${r.slug}`}>
              <div className="rcard-body">
                <h3>{r.title}</h3>
                {r.description && <p className="rcard-desc">{r.description}</p>}
                {r.tags?.length > 0 && <div className="chips">{r.tags.slice(0, 3).map((t) => <span key={t} className="chip">{t}</span>)}</div>}
              </div>
              <footer className="rcard-foot">
                <span className="fact"><CalendarDays size={15} aria-hidden="true" />{r.durationWeeks ? `${r.durationWeeks} weeks` : "No schedule"}</span>
                {r.weeklyHours && <span className="fact"><Clock size={15} aria-hidden="true" />{r.weeklyHours} h/week</span>}
                {showVisibility
                  ? <span className="badge" data-v={r.visibility}>{VISIBILITY[r.visibility]}</span>
                  : by && <span className="by">{by}</span>}
              </footer>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
