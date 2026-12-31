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
  if (!map.weeklyHours || !topics.length) return <p>This roadmap has no schedule. Generate a new one to get a weekly plan.</p>;

  let planned = 0;
  return (
    <div className="plan">
      {buildBlocks(topics).map((block) => {
        planned += block.topics.length;
        const name = block.from === block.to ? `Week ${block.from}` : `Weeks ${block.from}–${block.to}`;
        return (
          <section key={block.from}>
            <h3>{name}: {block.hours} hours</h3>
            <ul>{block.topics.map((topic) => (
              <li key={topic.id}><button onClick={() => onPick(topic.id)}>{topic.title}</button> {topic.estimatedHours}h{progress[topic.id] === "DONE" && ", done"}</li>
            ))}</ul>
            <p>Planned by then: {planned} of {topics.length} topics ({Math.round((planned / topics.length) * 100)}%)</p>
          </section>
        );
      })}
    </div>
  );
}
