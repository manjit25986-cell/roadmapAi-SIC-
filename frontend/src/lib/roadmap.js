// Shared helpers for turning a roadmap's topics and links into something readable.

export const LEVELS = {
  BEGINNER: { label: "Beginner" },
  INTERMEDIATE: { label: "Intermediate" },
  ADVANCED: { label: "Advanced" },
};
export const LEVEL_ORDER = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

const byPosition = (a, b) =>
  (a.startWeek ?? 1e9) - (b.startWeek ?? 1e9) || a.x - b.x || a.y - b.y;

// Prerequisites first. Ties fall back to week, then the x/y the AI gave.
export function orderTopics(topics, links) {
  const parents = new Map(topics.map((t) => [t.id, []]));
  for (const l of links) parents.get(l.toTopicId)?.push(l.fromTopicId);
  const left = [...topics].sort(byPosition);
  const done = new Set();
  const out = [];
  while (left.length) {
    const i = left.findIndex((t) => parents.get(t.id).every((id) => done.has(id) || !parents.has(id)));
    const [next] = left.splice(i === -1 ? 0 : i, 1); // a cycle: take the first
    done.add(next.id);
    out.push(next);
  }
  return out;
}

export function weekRange(topics) {
  const planned = topics.filter((t) => t.startWeek != null);
  if (!planned.length) return null;
  const from = Math.min(...planned.map((t) => t.startWeek));
  const to = Math.max(...planned.map((t) => t.endWeek ?? t.startWeek));
  return { from, to, label: from === to ? `Week ${from}` : `Weeks ${from}–${to}` };
}

export const hoursOf = (topics) => topics.reduce((sum, t) => sum + (t.estimatedHours || 0), 0);

// Sections follow the MAIN headings. Each other topic joins the nearest MAIN
// above it in the prerequisite chain, or the last MAIN before it.
export function buildSections(topics, links) {
  const ordered = orderTopics(topics, links);
  const index = new Map(ordered.map((t, i) => [t.id, i]));
  const parents = new Map(topics.map((t) => [t.id, []]));
  for (const l of links) parents.get(l.toTopicId)?.push(l.fromTopicId);

  const mains = ordered.filter((t) => t.kind === "MAIN");
  const sections = mains.map((head) => ({ head, items: [] }));
  const byMain = new Map(sections.map((s) => [s.head.id, s]));
  const lead = { head: null, items: [] };

  const owner = (topic) => {
    const seen = new Set([topic.id]);
    let frontier = [topic.id];
    while (frontier.length) {
      const next = [];
      for (const id of frontier) {
        for (const p of parents.get(id) ?? []) {
          if (seen.has(p)) continue;
          seen.add(p);
          if (byMain.has(p)) return byMain.get(p);
          next.push(p);
        }
      }
      frontier = next;
    }
    const before = mains.filter((m) => index.get(m.id) < index.get(topic.id)).at(-1);
    return before ? byMain.get(before.id) : lead;
  };
  for (const t of ordered) if (t.kind !== "MAIN") owner(t).items.push(t);

  return [lead, ...sections]
    .filter((s) => s.head || s.items.length)
    .map((s) => {
      const all = s.head ? [s.head, ...s.items] : s.items;
      return {
        ...s,
        level: s.head?.level ?? s.items.find((t) => t.level)?.level ?? null,
        weeks: weekRange(all),
        hours: hoursOf(s.items),
      };
    });
}

// One entry per level that exists in the roadmap, with the weeks it covers.
export function levelSpans(topics) {
  return LEVEL_ORDER.map((level) => {
    const own = topics.filter((t) => t.level === level);
    return own.length ? { level, weeks: weekRange(own), hours: hoursOf(own) } : null;
  }).filter(Boolean);
}

export function stateOf(topic, links, progress) {
  if (progress[topic.id]) return progress[topic.id];
  const blocked = links.some(
    (l) => l.toTopicId === topic.id && !["DONE", "SKIPPED"].includes(progress[l.fromTopicId])
  );
  return blocked ? "LOCKED" : "OPEN";
}

export function nextUp(topics, links, progress) {
  const steps = orderTopics(topics, links).filter((t) => t.kind !== "MAIN");
  return (
    steps.find((t) => stateOf(t, links, progress) === "LEARNING") ??
    steps.find((t) => stateOf(t, links, progress) === "OPEN") ??
    null
  );
}

export function percentDone(topics, progress) {
  const steps = topics.filter((t) => t.kind !== "MAIN");
  const done = steps.filter((t) => progress[t.id] === "DONE").length;
  return { done, total: steps.length, percent: steps.length ? Math.round((done / steps.length) * 100) : 0 };
}
