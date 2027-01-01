import { Check } from "lucide-react";

// groups topics by the weeks the backend gave them (topics must be sorted by startWeek)
function buildBlocks(topics) {
  const blocks = [];
  for (const topic of topics) {
    let block = blocks.at(-1);
    if (!block || topic.startWeek > block.to) {
      block = { from: topic.startWeek, to: topic.endWeek, hours: 0, topics: [] };
      blocks.push(block);
    }
    block.to = Math.max(block.to, topic.endWeek);
    block.hours += topic.estimatedHours;
    block.topics.push(topic);
  }
  return blocks;
}

export default function StudyPlan({ map, progress, onPick }) {
  const topics = map.topics
    .filter((t) => t.kind !== "MAIN" && t.startWeek != null && t.estimatedHours > 0)
    .sort((a, b) => a.startWeek - b.startWeek || a.endWeek - b.endWeek);
  if (!map.weeklyHours || !topics.length) {
    return <p className="empty">This roadmap has no weekly schedule yet. The owner can set one under Manage.</p>;
  }

  let planned = 0;
  return (
    <div className="plan">
      {buildBlocks(topics).map((block) => {
        planned += block.topics.length;
        const pct = Math.round((planned / topics.length) * 100);
        const name = block.from === block.to ? `Week ${block.from}` : `Weeks ${block.from}–${block.to}`;
        return (
          <section key={block.from} className="week">
            <header><h3>{name}</h3><span>{block.hours} hours</span></header>
            <ul>
              {block.topics.map((t) => (
                <li key={t.id}>
                  <button className="week-row" data-done={progress[t.id] === "DONE"} onClick={() => onPick(t.id)}>
                    <span className="tick">{progress[t.id] === "DONE" && <Check size={13} strokeWidth={3} aria-hidden="true" />}</span>
                    <span className="week-title">{t.title}</span>
                    <small>{t.estimatedHours}h</small>
                  </button>
                </li>
              ))}
            </ul>
            <footer>
              <div className="bar"><span style={{ width: `${pct}%` }} /></div>
              <small>{pct}% of the roadmap planned by the end of this block</small>
            </footer>
          </section>
        );
      })}
    </div>
  );
}
