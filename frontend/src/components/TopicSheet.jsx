import { AnimatePresence, motion, useDragControls } from "motion/react";
import { BookOpen, CalendarDays, Clock, ExternalLink, FileText, GraduationCap, Library, Pencil, Trash2, Video, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DESKTOP, useMedia } from "../lib/hooks.js";
import { LEVELS, stateOf } from "../lib/roadmap.js";
import { Form } from "./ui.jsx";

const FORMAT_ICON = { ARTICLE: FileText, VIDEO: Video, COURSE: GraduationCap, DOCS: BookOpen, BOOK: Library };
const KINDS = ["MAIN", "SUBTOPIC", "CHECKPOINT"];
const topicFields = [["title", "Title"], ["kind", "Kind", KINDS], ["content", "Notes", "textarea"]];
const resourceFields = [["title", "Title"], ["url", "Link", "url"], ["format", "Format", ["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"]], ["isFree", "Free", "checkbox"]];
export { topicFields };

const weeksOf = (t) => (t.startWeek == null ? null : t.startWeek === t.endWeek ? `Week ${t.startWeek}` : `Weeks ${t.startWeek}–${t.endWeek}`);

// A bottom sheet on phones, a side panel on desktop.
export default function TopicSheet({ topic, ...rest }) {
  const desktop = useMedia(DESKTOP);
  const controls = useDragControls();
  const onClose = rest.onClose;

  useEffect(() => {
    if (!topic) return;
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    if (!desktop) document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [!!topic, desktop]);

  const from = desktop ? { x: "100%" } : { y: "100%" };
  const to = desktop ? { x: 0 } : { y: 0 };

  return (
    <AnimatePresence>
      {topic && (
        <div className="sheet-layer" key="layer">
          <motion.div className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            className="sheet" role="dialog" aria-modal="true" aria-label={topic.title}
            initial={from} animate={to} exit={from} transition={{ type: "tween", duration: 0.24, ease: "easeOut" }}
            drag={desktop ? false : "y"} dragControls={controls} dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => (info.offset.y > 110 || info.velocity.y > 600) && onClose()}
          >
            <div className="grab" onPointerDown={(e) => controls.start(e)} aria-hidden="true"><i /></div>
            <SheetBody key={topic.id} topic={topic} {...rest} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function SheetBody({ topic, map, progress, user, owner, action, onClose, onPick, onStatus, send, remove }) {
  const [editing, edit] = useState(null);
  const top = useRef(null);
  useEffect(() => { top.current?.focus(); }, []);
  const links = map.topicLinks ?? [];
  const name = (id) => map.topics.find((t) => t.id === id)?.title;
  const prereqs = links.filter((l) => l.toTopicId === topic.id);
  const current = stateOf(topic, links, progress);
  const weeks = topic.kind !== "MAIN" ? weeksOf(topic) : null;

  return (
    <div className="sheet-scroll">
      <header className="sheet-head">
        <div>
          {topic.level && <span className="level-chip" data-level={topic.level}>{LEVELS[topic.level]?.label}</span>}
          <h2 ref={top} tabIndex={-1}>{topic.title}</h2>
        </div>
        <button className="icon-btn" aria-label="Close" onClick={onClose}><X size={22} /></button>
      </header>

      {(weeks || topic.estimatedHours > 0 || topic.kind === "CHECKPOINT") && (
        <div className="facts">
          {topic.kind === "CHECKPOINT" && <span className="fact">Checkpoint: apply what you learned</span>}
          {weeks && <span className="fact"><CalendarDays size={16} aria-hidden="true" />{weeks}</span>}
          {topic.estimatedHours > 0 && <span className="fact"><Clock size={16} aria-hidden="true" />About {topic.estimatedHours} hours</span>}
        </div>
      )}

      {user && topic.kind !== "MAIN" ? (
        <div className="seg" role="group" aria-label="Your progress">
          {[["LEARNING", "Learning"], ["DONE", "Done"], ["SKIPPED", "Skip"]].map(([value, label]) => (
            <button key={value} aria-pressed={current === value} onClick={() => onStatus(topic.id, value)}>{label}</button>
          ))}
        </div>
      ) : !user && <p className="muted">Sign in to track your progress.</p>}

      {topic.content && <p className="notes">{topic.content}</p>}

      {prereqs.length > 0 && (
        <>
          <h3>Learn these first</h3>
          <div className="chips">
            {prereqs.map((l) => <button key={l.id} className="chip action" onClick={() => onPick(l.fromTopicId)}>{name(l.fromTopicId)}</button>)}
          </div>
        </>
      )}

      {topic.resources.length > 0 && <h3>Resources</h3>}
      <ul className="resources">
        {topic.resources.map((r) => {
          const Icon = FORMAT_ICON[r.format] ?? FileText;
          return (
            <li key={r.id}>
              <div className="res">
                <a href={r.url} target="_blank" rel="noreferrer">
                  <Icon size={18} aria-hidden="true" />
                  <span className="res-title">{r.title}</span>
                  <small>{r.format.toLowerCase()}, {r.isFree ? "free" : "paid"}</small>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                {owner && (
                  <span className="res-tools">
                    <button className="icon-btn" aria-label={`Edit ${r.title}`} onClick={() => edit(editing === r.id ? null : r.id)}><Pencil size={16} /></button>
                    <button className="icon-btn" aria-label={`Delete ${r.title}`} onClick={() => remove("resource", `/resources/${r.id}`)}><Trash2 size={16} /></button>
                  </span>
                )}
              </div>
              {editing === r.id && <Form fields={resourceFields} initial={r} submit="Save resource" onSubmit={async (v) => { await send(`/resources/${r.id}`, "PATCH", v); edit(null); }} />}
            </li>
          );
        })}
      </ul>

      {action.error && <p className="error" role="alert">{action.error}</p>}

      {owner && (
        <div className="owner-tools">
          <details><summary>Add a resource</summary><Form fields={resourceFields} submit="Add resource" onSubmit={(v) => send(`/topics/${topic.id}/resources`, "POST", v)} /></details>
          <details>
            <summary>Edit this topic</summary>
            <Form fields={topicFields} initial={{ ...topic, content: topic.content ?? "" }} submit="Save topic" onSubmit={(v) => send(`/topics/${topic.id}`, "PATCH", v)} />
            <button className="danger" onClick={() => remove("topic", `/topics/${topic.id}`)}>Delete topic</button>
          </details>
        </div>
      )}
    </div>
  );
}
