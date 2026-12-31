import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import RoadmapGraph from "../components/RoadmapGraph.jsx";
import StudyPlan from "../components/StudyPlan.jsx";
import { Form, useAction, useLoad } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";

const KINDS = ["MAIN", "SUBTOPIC", "CHECKPOINT"];
const topicFields = [["title", "Title"], ["kind", "Kind", KINDS], ["content", "Notes", "textarea"]];
const resourceFields = [["title", "Title"], ["url", "Link", "url"], ["format", "Format", ["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"]], ["isFree", "Free", "checkbox"]];

const weeks = (t) => t.startWeek === t.endWeek ? `Week ${t.startWeek}` : `Weeks ${t.startWeek}–${t.endWeek}`;
const planned = (t) => t.kind !== "MAIN" && t.startWeek != null;

export default function Roadmap({ theme }) {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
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
  const name = (id) => map.topics.find((t) => t.id === id)?.title;
  const options = map.topics.map((t) => ({ value: t.id, label: t.title }));
  const send = async (path, method, body) => { await api(path, method, body); await reload(); };
  const remove = (what, path, after) => confirm(`Delete this ${what}?`) && action.run(async () => { await api(path, "DELETE"); after ? after() : await reload(); });
  const steps = map.topics.filter((t) => t.kind !== "MAIN");
  const percent = steps.length ? Math.round((steps.filter((t) => progress[t.id] === "DONE").length / steps.length) * 100) : 0;

  return (
    <>
      <h1>{map.title}</h1>
      <p>{map.description}</p>
      {map.tags?.length > 0 && <p><small>Tags: {map.tags.join(", ")}</small></p>}
      <p className="muted">By {map.creator.fullName || map.creator.username || "a member"}, {map.visibility.toLowerCase()}</p>
      {user && <div className="row"><div className="bar"><motion.span animate={{ width: `${percent}%` }} /></div><strong>{percent}% done</strong></div>}
      {map.durationWeeks && <p><strong>{map.durationWeeks} weeks at {map.weeklyHours} hours a week</strong> (estimate)</p>}
      {user && <button onClick={() => action.run(async () => { await api(`/roadmaps/${map.id}/save`, saved ? "DELETE" : "PUT"); await extra.reload(); })}>{saved ? "Unsave" : "Save"}</button>}
      {user && <button disabled={action.busy} onClick={() => action.run(async () => { const c = await api(`/roadmaps/${map.id}/copy`, "POST"); navigate(`/roadmap/${c.slug}`); })}>Make my own copy</button>}
      {(action.error || extra.error) && <p className="error">{action.error || extra.error}</p>}

      <div className="row">{[["map", "Flowchart"], ["plan", "Weekly plan"]].map(([id, label]) => (
        <button key={id} className={view === id ? "" : "ghost"} aria-pressed={view === id} onClick={() => show(id)}>{label}</button>
      ))}</div>

      {view === "plan" && <StudyPlan map={map} progress={progress} onPick={(id) => { pick(id); edit(null); }} />}
      {view === "map" && map.topics.length > 0 && <RoadmapGraph key={`${map.topics.length}-${map.topicLinks.length}`} roadmap={map} progress={progress} theme={theme} onSelect={(id) => { pick(id); edit(null); }} />}
      {!map.topics.length && <p>No topics yet.</p>}

      <AnimatePresence>{topic && (
        <motion.aside key={topic.id} className="drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", duration: 0.25 }}>
          <button className="ghost" onClick={() => pick(null)}>Close</button>
          {action.error && <p className="error">{action.error}</p>}
          <h2>{topic.title}</h2>
          {planned(topic) && <p>{weeks(topic)}, about {topic.estimatedHours} hours</p>}
          <p className="content">{topic.content}</p>
          {map.topicLinks.some((l) => l.toTopicId === topic.id) && <><h3>Prerequisites</h3><ul>{map.topicLinks.filter((l) => l.toTopicId === topic.id).map((l) => <li key={l.id}><button className="link" onClick={() => pick(l.fromTopicId)}>{name(l.fromTopicId)}</button></li>)}</ul></>}
          {user && <p>{["LEARNING", "DONE", "SKIPPED"].map((s) => (
            <button key={s} className={progress[topic.id] === s ? "" : "ghost"} onClick={() => action.run(async () => { await api(`/topics/${topic.id}/progress`, "PUT", { status: s }); await extra.reload(); })}>{s.toLowerCase()}</button>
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
        </motion.aside>
      )}</AnimatePresence>

      {owner && <section>
        <h2>Manage roadmap</h2>
        <details><summary>Details and visibility</summary>
          <Form fields={[["title", "Title"], ["description", "Description", "textarea"], ["visibility", "Visibility", ["PRIVATE", "UNLISTED", "PUBLIC"]]]}
            initial={{ ...map, description: map.description ?? "" }} submit="Save changes" onSubmit={(v) => send(`/roadmaps/${map.id}`, "PATCH", v)} /></details>
        <details><summary>Change study time</summary>
          <Form fields={[["weeklyHours", "Hours per week", "number"], ["durationWeeks", "Duration in weeks", "number"]]}
            initial={{ weeklyHours: map.weeklyHours ?? 10, durationWeeks: map.durationWeeks ?? 24 }} submit="Update schedule"
            onSubmit={(v) => send(`/roadmaps/${map.id}/schedule`, "PATCH", { weeklyHours: Number(v.weeklyHours), durationWeeks: Number(v.durationWeeks) })} /></details>
        <details><summary>Add topic</summary><Form fields={topicFields} submit="Add topic" onSubmit={(v) => send(`/roadmaps/${map.id}/topics`, "POST", v)} /></details>
        {options.length > 1 && <details><summary>Links between topics</summary>
          <Form key={options.length} fields={[["fromTopicId", "First learn", options], ["toTopicId", "Then learn", options]]} submit="Add link" onSubmit={(v) => send(`/roadmaps/${map.id}/links`, "POST", v)} />
          <ul>{map.topicLinks.map((l) => <li key={l.id}>{name(l.fromTopicId)} to {name(l.toTopicId)} <button onClick={() => remove("link", `/links/${l.id}`)}>Delete</button></li>)}</ul>
        </details>}
        <button onClick={() => remove("roadmap", `/roadmaps/${map.id}`, () => navigate("/dashboard"))}>Delete roadmap</button>
      </section>}
    </>
  );
}
