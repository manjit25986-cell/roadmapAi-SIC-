import { Check, ChevronDown, Lock, Minus } from "lucide-react";
import { useMemo, useState } from "react";
import { LEVELS, buildSections, levelSpans, stateOf } from "../lib/roadmap.js";

// The roadmap as one line with stops, like a transit line. Reads well on a phone.
export default function RoadmapPath({ map, progress = {}, canTrack = false, onPick = () => {}, onStatus = () => {}, openAll = false }) {
  const sections = useMemo(() => buildSections(map.topics, map.topicLinks ?? []), [map]);
  const spans = useMemo(() => levelSpans(map.topics), [map]);
  const [open, setOpen] = useState(() => new Set(openAll ? sections.map((_, i) => i) : [0]));
  const allOpen = open.size === sections.length;

  const toggle = (i) => setOpen((prev) => { const next = new Set(prev); next.has(i) ? next.delete(i) : next.add(i); return next; });
  const links = map.topicLinks ?? [];
  let lastLevel = null;

  return (
    <div className="path">
      {spans.length > 0 && (
        <div className="levels" aria-label="Levels in this roadmap">
          {spans.map((s) => (
            <div key={s.level} className="levels-seg" data-level={s.level} style={{ flexGrow: Math.max(s.hours, 1) }}>
              <strong>{LEVELS[s.level].label}</strong>
              {s.weeks && <small>{s.weeks.label}</small>}
            </div>
          ))}
        </div>
      )}

      {sections.length > 1 && (
        <button className="link small" onClick={() => setOpen(new Set(allOpen ? [] : sections.map((_, i) => i)))}>
          {allOpen ? "Collapse all" : "Expand all"}
        </button>
      )}

      {sections.map((s, i) => {
        const isOpen = open.has(i);
        const doneCount = s.items.filter((t) => progress[t.id] === "DONE").length;
        const breakHere = s.level && s.level !== lastLevel;
        if (s.level) lastLevel = s.level;
        return (
          <div key={s.head?.id ?? "lead"}>
            {breakHere && <p className="level-break" data-level={s.level}><span>{LEVELS[s.level].label} starts here</span></p>}
            <section className="leg" data-level={s.level ?? undefined}>
              <button className="leg-head" aria-expanded={isOpen} onClick={() => toggle(i)}>
                <span className="leg-name">{s.head?.title ?? "Start here"}</span>
                <span className="leg-sub">
                  {s.weeks?.label}{s.weeks && s.hours > 0 ? ", " : ""}{s.hours > 0 && `${s.hours} hours`}
                </span>
                {canTrack && <span className="leg-count">{doneCount}/{s.items.length}</span>}
                <ChevronDown className="chev" size={20} aria-hidden="true" />
              </button>

              {isOpen && (
                <ol className="stops">
                  {s.items.map((t) => {
                    const state = stateOf(t, links, progress);
                    return (
                      <li key={t.id} className="stop" data-state={state} data-kind={t.kind}>
                        <button
                          className="dot"
                          disabled={!canTrack}
                          aria-label={state === "DONE" ? `${t.title}: done. Tap to undo` : `Mark ${t.title} as done`}
                          onClick={() => onStatus(t.id, state === "DONE" ? "LEARNING" : "DONE")}
                        >
                          {state === "DONE" && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                          {state === "SKIPPED" && <Minus size={14} strokeWidth={3} aria-hidden="true" />}
                          {state === "LOCKED" && <Lock size={11} aria-hidden="true" />}
                        </button>
                        <button className="stop-main" onClick={() => onPick(t.id)}>
                          <span className="stop-title">{t.title}</span>
                          <span className="stop-meta">
                            {t.kind === "CHECKPOINT" && <em>Checkpoint</em>}
                            {state === "LEARNING" && <em className="now">In progress</em>}
                            {t.estimatedHours > 0 && <span>{t.estimatedHours}h</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        );
      })}
    </div>
  );
}
