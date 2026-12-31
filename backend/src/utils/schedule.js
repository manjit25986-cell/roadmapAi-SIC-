// minHours is the least the learner studies per week; the AI's hours are never cut
export function scheduleTopics(topics, minHours, durationWeeks) {
  const byKey = new Map(topics.map((t) => [t.key, t]));
  const seen = new Set();
  const ordered = [];

  // prerequisites come first
  function visit(topic) {
    if (seen.has(topic.key)) return;
    seen.add(topic.key);
    topic.dependencies.forEach((key) => visit(byKey.get(key)));
    ordered.push(topic);
  }
  topics.forEach(visit);

  // too little content: give topics more time, never less
  const total = ordered.reduce((sum, t) => sum + t.estimatedHours, 0) || 1;
  const scale = Math.max(1, (minHours * durationWeeks) / total);
  for (const t of ordered) t.estimatedHours = Math.ceil(t.estimatedHours * scale);

  // lots of content: the weekly pace goes above the minimum to finish on time
  const planned = ordered.reduce((sum, t) => sum + t.estimatedHours, 0);
  const pace = Math.max(minHours, planned / durationWeeks);

  const blocks = [];
  let block = { hours: 0, topics: [] };
  for (const topic of ordered) {
    block.topics.push(topic);
    block.hours += topic.estimatedHours;
    if (block.hours >= pace) {
      blocks.push(block);
      block = { hours: 0, topics: [] };
    }
  }

  // a short leftover joins the last block
  if (block.topics.length) {
    const last = blocks.at(-1);
    if (last) {
      last.hours += block.hours;
      last.topics.push(...block.topics);
    } else blocks.push(block);
  }

  let week = 1;
  for (const { hours, topics: group } of blocks) {
    const length = Math.max(1, Math.floor(hours / pace));
    for (const topic of group) {
      topic.startWeek = week;
      topic.endWeek = week + length - 1;
    }
    week += length;
  }
}
