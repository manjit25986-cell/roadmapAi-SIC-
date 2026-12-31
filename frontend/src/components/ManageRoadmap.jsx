import { ArrowRight, Globe, Link2, Lock, Trash2 } from "lucide-react";
import { useState } from "react";
import { Form } from "./ui.jsx";

const ACCESS = [
  ["PRIVATE", "Private", "Only you can open it", Lock],
  ["UNLISTED", "Restricted", "Anyone with the link can view", Link2],
  ["PUBLIC", "Public", "Listed in Explore for everyone", Globe],
];

export default function ManageRoadmap({ map, send, remove, run, busy, topicFields, onDelete }) {
  const [copied, setCopied] = useState("");
  const name = (id) => map.topics.find((t) => t.id === id)?.title;
  const options = map.topics.map((t) => ({ value: t.id, label: t.title }));
  return (
    <section className="manage">
      <h2>Manage roadmap</h2>

      <div className="card panel">
        <h3>Who can see it</h3>
        <div className="access">
          {ACCESS.map(([value, label, hint, Icon]) => (
            <button key={value} disabled={busy} aria-pressed={map.visibility === value}
              onClick={() => run(() => send(`/roadmaps/${map.id}`, "PATCH", { visibility: value }))}>
              <Icon size={20} aria-hidden="true" /><strong>{label}</strong><small>{hint}</small>
            </button>
          ))}
        </div>
        {map.visibility !== "PRIVATE" && <button className="ghost" onClick={() => navigator.clipboard.writeText(location.href).then(() => setCopied("Link copied"), () => setCopied("Copy the address from your browser"))}>{copied || "Copy link"}</button>}
      </div>

      <div className="card panel">
        <details><summary>Title and description</summary>
          <Form fields={[["title", "Title"], ["description", "Description", "textarea"]]} initial={{ title: map.title, description: map.description ?? "" }}
            submit="Save changes" onSubmit={(v) => send(`/roadmaps/${map.id}`, "PATCH", v)} /></details>
        <details><summary>Study time</summary>
          <Form fields={[["weeklyHours", "Hours per week", "number"], ["durationWeeks", "Duration in weeks", "number"]]}
            initial={{ weeklyHours: map.weeklyHours ?? 10, durationWeeks: map.durationWeeks ?? 24 }} submit="Update schedule"
            onSubmit={(v) => send(`/roadmaps/${map.id}/schedule`, "PATCH", { weeklyHours: Number(v.weeklyHours), durationWeeks: Number(v.durationWeeks) })} /></details>
        <details><summary>Add a topic</summary><Form fields={topicFields} submit="Add topic" onSubmit={(v) => send(`/roadmaps/${map.id}/topics`, "POST", v)} /></details>
      </div>

      {options.length > 1 && <div className="card panel">
        <h3>Links between topics</h3>
        <Form key={options.length} fields={[["fromTopicId", "Learn first", options], ["toTopicId", "Then learn", options]]} submit="Add link" onSubmit={(v) => send(`/roadmaps/${map.id}/links`, "POST", v)} />
        <ul className="links">
          {map.topicLinks.map((l) => (
            <li key={l.id}>
              <span>{name(l.fromTopicId)}</span><ArrowRight size={16} aria-label="leads to" /><span>{name(l.toTopicId)}</span>
              <button className="icon danger" title="Delete link" aria-label={`Delete link from ${name(l.fromTopicId)} to ${name(l.toTopicId)}`} onClick={() => remove("link", `/links/${l.id}`)}><Trash2 size={17} /></button>
            </li>
          ))}
        </ul>
      </div>}

      <button className="danger" onClick={onDelete}>Delete roadmap</button>
    </section>
  );
}
