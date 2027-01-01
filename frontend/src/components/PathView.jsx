import { motion } from "motion/react";

// vertical trail: easy to read and tap on a phone
export default function PathView({ map, progress, onPick }) {
  const topics = [...map.topics].sort((a, b) => (a.startWeek ?? 999) - (b.startWeek ?? 999) || a.y - b.y);
  const groups = Map.groupBy ? Map.groupBy(topics, (t) => t.startWeek ?? 0) : topics.reduce((m, t) => m.set(t.startWeek ?? 0, [...(m.get(t.startWeek ?? 0) ?? []), t]), new Map());
  return (
    <ol className="trail">
      {[...groups].map(([week, list]) => (
        <motion.li key={week} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
          <h3>{week ? `Week ${week}` : "Other topics"}</h3>
          {list.map((t) => (
            <button key={t.id} className={`stop ${progress[t.id] ?? ""} ${t.kind}`} onClick={() => onPick(t.id)}>
              <i>{progress[t.id] === "DONE" ? "✓" : ""}</i>
              <span>{t.title}<small>{[t.estimatedHours > 0 && `${t.estimatedHours} h`, t.resources.length > 0 && `${t.resources.length} resources`, progress[t.id]?.toLowerCase()].filter(Boolean).join(", ")}</small></span>
            </button>
          ))}
        </motion.li>
      ))}
    </ol>
  );
}
