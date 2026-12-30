export function scheduleTopics(topics, weeklyHours, durationWeeks) {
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

  const total = ordered.reduce((sum, t) => sum + t.estimatedHours, 0) || 1;
  const scale = (weeklyHours * durationWeeks) / total; // fit the time available
  let used = 0;

  for (const topic of ordered) {
    const hours = topic.estimatedHours * scale;
    topic.startWeek = Math.min(durationWeeks, Math.floor(used / weeklyHours) + 1);
    used += hours;
    topic.endWeek = Math.max(topic.startWeek, Math.ceil(used / weeklyHours - 0.001));
    topic.estimatedHours = Math.round(hours);
  }
}