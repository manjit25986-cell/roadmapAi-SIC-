import { motion } from "motion/react";

export default function TopicDrawer({ topic, status, canTrack, onStatus, onClose }) {
  return (
    <motion.aside className="drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", duration: 0.25 }}>
      <button className="ghost" onClick={onClose}>Close</button>
      <h2>{topic.title}</h2>
      {topic.estimatedHours > 0 && <p className="muted">About {topic.estimatedHours} hours</p>}
      <p className="content">{topic.content}</p>
      {canTrack ? (
        <div className="row">
          {[["LEARNING", "Learning"], ["DONE", "Done"], ["SKIPPED", "Skip"]].map(([value, label]) => (
            <button key={value} className={status === value ? "" : "ghost"} onClick={() => onStatus(value)}>{label}</button>
          ))}
        </div>
      ) : <p className="muted">Sign in to track your progress.</p>}
      {topic.resources.length > 0 && <h3>Resources</h3>}
      {topic.resources.map((r) => (
        <p key={r.id}><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a> <small className="muted">{r.format.toLowerCase()}</small></p>
      ))}
    </motion.aside>
  );
}
