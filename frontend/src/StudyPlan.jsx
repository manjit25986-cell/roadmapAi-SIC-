// fills each week up to the weekly hours, topic by topic, in schedule order
function buildWeeks(topics, weeklyHours) {
  const weeks = [];
  let free = 0;
  for (const topic of topics) {
    let left = topic.estimatedHours;
    while (left > 0) {
      if (free <= 0) { weeks.push([]); free = weeklyHours; }
      const hours = Math.min(left, free);
      left -= hours;
      free -= hours;
      weeks.at(-1).push({ topic, hours, finishes: left <= 0 });
    }
  }
  return weeks;
}

export default function StudyPlan({ map, progress, onPick }) {
  const topics = map.topics
    .filter((t) => t.kind !== "MAIN" && t.startWeek != null && t.estimatedHours > 0)
    .sort((a, b) => a.startWeek - b.startWeek || a.endWeek - b.endWeek);
  if (!map.weeklyHours || !topics.length) return <p>This roadmap has no schedule. Generate a new one to get a weekly plan.</p>;

  let completed = 0;
  const list = (title, items) => items.length > 0 && <>
    <h4>{title}</h4>
    <ul>{items.map(({ topic, hours }) => (
      <li key={topic.id}><button onClick={() => onPick(topic.id)}>{topic.title}</button> {hours}h
        {hours < topic.estimatedHours && ` of ${topic.estimatedHours}h`}{progress[topic.id] === "DONE" && ", done"}</li>
    ))}</ul>
  </>;

  return (
    <div className="plan">
      {buildWeeks(topics, map.weeklyHours).map((items, w) => {
        const finish = items.filter((i) => i.finishes);
        completed += finish.length;
        return (
          <section key={w}>
            <h3>Week {w + 1}: {items.reduce((sum, i) => sum + i.hours, 0)} hours</h3>
            {list("Finish this week", finish)}
            {list("Work on, finish later", items.filter((i) => !i.finishes))}
            <p>By the end of this week: {completed} of {topics.length} topics ({Math.round((completed / topics.length) * 100)}%)</p>
            <progress value={completed} max={topics.length} />
          </section>
        );
      })}
    </div>
  );
}
