import { useState } from "react";
import { api } from "./api";
import { Form, useAction, useLoad } from "./ui";
import StudyPlan from "./StudyPlan";

const KINDS = ["MAIN", "SUBTOPIC", "CHECKPOINT"];
const topicFields = [["title", "Title"], ["kind", "Kind", KINDS], ["content", "Notes", "textarea"]];
const resourceFields = [["title", "Title"], ["url", "Link", "url"], ["format", "Format", ["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"]], ["isFree", "Free", "checkbox"]];

const weeks = (t) => t.startWeek === t.endWeek ? `Week ${t.startWeek}` : `Weeks ${t.startWeek}–${t.endWeek}`;
const planned = (t) => t.kind !== "MAIN" && t.startWeek != null;

// column = longest chain of prerequisites (the loop cap protects against cycles)
function layout(topics, links) {
  const depth = Object.fromEntries(topics.map((t) => [t.id, 0]));
  for (let i = 0; i < topics.length; i++)
    for (const l of links) depth[l.toTopicId] = Math.min(topics.length - 1, Math.max(depth[l.toTopicId], depth[l.fromTopicId] + 1));
  const rows = {};
  return Object.fromEntries(topics.map((t) => {
    const col = depth[t.id], row = (rows[col] = (rows[col] ?? -1) + 1);
    return [t.id, { x: col * 220 + 10, y: row * 90 + 10 }];
  }));
}

export default function Roadmap({ slug, user }) {
  const { data: map, error, reload } = useLoad(() => api(`/roadmaps/${slug}`), [slug, user?.id]);
  const extra = useLoad(async () => {
    if (!user || !map) return { progress: {}, saved: false };
    const [p, s] = await Promise.all([api(`/roadmaps/${map.id}/progress`), api("/me/saved")]);
    return { progress: Object.fromEntries(p.map((r) => [r.topicId, r.status])), saved: s.some((r) => r.roadmapId === map.id) };
  }, [map?.id, user?.id]);
  const [picked, pick] = useState(null);
  const [editing, edit] = useState(null);
  const action = useAction();
  const [view, show] = useState("map");

  if (error) return <p className="error">{error}</p>;
  if (!map) return <p>Loading…</p>;

  const owner = user?.id === map.creatorId;
  const { progress = {}, saved } = extra.data ?? {};
  const topic = map.topics.find((t) => t.id === picked);
  const at = layout(map.topics, map.topicLinks);
  const name = (id) => map.topics.find((t) => t.id === id)?.title;
  const options = map.topics.map((t) => ({ value: t.id, label: t.title }));
  const send = async (path, method, body) => { await api(path, method, body); await reload(); };
  const remove = (what, path, after) => confirm(`Delete this ${what}?`) && action.run(async () => { await api(path, "DELETE"); after ? after() : await reload(); });
  const width = Math.max(600, ...Object.values(at).map((p) => p.x + 200));
  const height = Math.max(200, ...Object.values(at).map((p) => p.y + 80));

  return (
    <>
      <h1>{map.title}</h1>
      <p>{map.description}</p>
      <p>By {map.creator.fullName || map.creator.username || "a member"}. {map.visibility.toLowerCase()}.
        {user && ` ${Object.values(progress).filter((s) => s === "DONE").length} of ${map.topics.length} done.`}</p>
      {map.durationWeeks && <p><strong>{map.durationWeeks} weeks at {map.weeklyHours} hours a week</strong> (estimate)</p>}
      {user && <button onClick={() => action.run(async () => { await api(`/roadmaps/${map.id}/save`, saved ? "DELETE" : "PUT"); await extra.reload(); })}>{saved ? "Unsave" : "Save"}</button>}
      {(action.error || extra.error) && <p className="error">{action.error || extra.error}</p>}

      <p>{[["map", "Flowchart"], ["plan", "Weekly plan"]].map(([id, label]) => (
        <button key={id} className={view === id ? "on" : ""} aria-pressed={view === id} onClick={() => show(id)}>{label}</button>
      ))}</p>

      {view === "plan" && <StudyPlan map={map} progress={progress} onPick={(id) => { pick(id); edit(null); }} />}
      <div className="map" hidden={view !== "map"}><div style={{ width, height }}>
        <svg width={width} height={height}>
          {map.topicLinks.map((l) => {
            const a = at[l.fromTopicId], b = at[l.toTopicId];
            return <path key={l.id} d={`M${a.x + 180} ${a.y + 30} C${a.x + 210} ${a.y + 30} ${b.x - 30} ${b.y + 30} ${b.x} ${b.y + 30}`} />;
          })}
        </svg>
        {map.topics.map((t) => (
          <button key={t.id} className={`node ${t.kind} ${progress[t.id] ?? ""} ${picked === t.id ? "on" : ""}`}
            style={{ left: at[t.id].x, top: at[t.id].y }} onClick={() => { pick(t.id); edit(null); }}>{t.title}</button>
        ))}
      </div></div>
      {!map.topics.length && <p>No topics yet.</p>}

      {topic && (
        <section key={topic.id}>
          <h2>{topic.title}</h2>
          {planned(topic) && <p>{weeks(topic)}, about {topic.estimatedHours} hours</p>}
          <p className="notes">{topic.content}</p>
          {user && <p>{["LEARNING", "DONE", "SKIPPED"].map((s) => (
            <button key={s} className={progress[topic.id] === s ? "on" : ""} onClick={() => action.run(async () => { await api(`/topics/${topic.id}/progress`, "PUT", { status: s }); await extra.reload(); })}>{s.toLowerCase()}</button>
          ))}</p>}
          <ul>{topic.resources.map((r) => (
            <li key={r.id}><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a> ({r.format.toLowerCase()}, {r.isFree ? "free" : "paid"})
              {owner && <> <button onClick={() => edit(r.id)}>Edit</button><button onClick={() => remove("resource", `/resources/${r.id}`)}>Delete</button></>}
              {editing === r.id && <Form fields={resourceFields} initial={r} submit="Save resource" onSubmit={async (v) => { await send(`/resources/${r.id}`, "PATCH", v); edit(null); }} />}
            </li>
          ))}</ul>
          {owner && <>
            <details><summary>Add resource</summary><Form fields={resourceFields} submit="Add resource" onSubmit={(v) => send(`/topics/${topic.id}/resources`, "POST", v)} /></details>
            <details><summary>Edit topic</summary><Form fields={topicFields} initial={{ ...topic, content: topic.content ?? "" }} submit="Save topic" onSubmit={(v) => send(`/topics/${topic.id}`, "PATCH", v)} />
              <button onClick={() => remove("topic", `/topics/${topic.id}`)}>Delete topic</button></details>
          </>}
        </section>
      )}

      {owner && <section>
        <h2>Manage roadmap</h2>
        <details><summary>Details and visibility</summary>
          <Form fields={[["title", "Title"], ["description", "Description", "textarea"], ["visibility", "Visibility", ["PRIVATE", "UNLISTED", "PUBLIC"]]]}
            initial={{ ...map, description: map.description ?? "" }} submit="Save changes" onSubmit={(v) => send(`/roadmaps/${map.id}`, "PATCH", v)} /></details>
        <details><summary>Add topic</summary><Form fields={topicFields} submit="Add topic" onSubmit={(v) => send(`/roadmaps/${map.id}/topics`, "POST", v)} /></details>
        {options.length > 1 && <details><summary>Links between topics</summary>
          <Form key={options.length} fields={[["fromTopicId", "First learn", options], ["toTopicId", "Then learn", options]]} submit="Add link" onSubmit={(v) => send(`/roadmaps/${map.id}/links`, "POST", v)} />
          <ul>{map.topicLinks.map((l) => <li key={l.id}>{name(l.fromTopicId)} to {name(l.toTopicId)} <button onClick={() => remove("link", `/links/${l.id}`)}>Delete</button></li>)}</ul>
        </details>}
        <button onClick={() => remove("roadmap", `/roadmaps/${map.id}`, () => (location.hash = "#/mine"))}>Delete roadmap</button>
      </section>}
    </>
  );
}
