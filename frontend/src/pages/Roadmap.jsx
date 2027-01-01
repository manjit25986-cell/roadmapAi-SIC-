import { Bookmark, CalendarDays, Clock, Copy, Globe, Link2, Lock, Share2 } from "lucide-react";
import { useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import FlowLoader from "../components/FlowLoader.jsx";
import ManageRoadmap from "../components/ManageRoadmap.jsx";
import RoadmapGraph from "../components/RoadmapGraph.jsx";
import RoadmapPath from "../components/RoadmapPath.jsx";
import StudyPlan from "../components/StudyPlan.jsx";
import TopicSheet, { topicFields } from "../components/TopicSheet.jsx";
import { useAction, useLoad } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { DESKTOP } from "../lib/hooks.js";
import { nextUp, percentDone } from "../lib/roadmap.js";

const VISIBILITY = { PRIVATE: ["Private", Lock], UNLISTED: ["Link only", Link2], PUBLIC: ["Public", Globe] };

// shown once after creating a roadmap, when the AI thinks the time is short
function Feasibility({ info, map, owner, busy, onStretch }) {
  const [hidden, setHidden] = useState(false);
  if (!info || hidden || info.status === "REALISTIC") return null;
  const hard = info.status === "UNREALISTIC";
  const weeks = Math.min(104, Math.round(info.suggestedWeeks || 0));
  return (
    <aside className="note" data-tone={hard ? "warn" : "info"} role="status">
      <strong>{hard ? "This is a lot for the time you gave it" : "This will be a tight fit"}</strong>
      <p>{info.message}</p>
      <div className="note-actions">
        {owner && weeks > (map.durationWeeks ?? 0) && <button disabled={busy} onClick={() => onStretch(weeks).then(() => setHidden(true))}>Stretch to {weeks} weeks</button>}
        <button className="ghost" onClick={() => setHidden(true)}>Keep as is</button>
      </div>
    </aside>
  );
}

function Describe({ text }) {
  const [more, setMore] = useState(false);
  const long = text.length > 150;
  return (
    <p className={`desc ${long && !more ? "clamp" : ""}`}>
      {text}{long && <> <button className="link" onClick={() => setMore(!more)}>{more ? "Less" : "More"}</button></>}
    </p>
  );
}

export default function Roadmap({ theme }) {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { state: navState } = useLocation();
  const { data: map, error, reload } = useLoad(() => api(`/roadmaps/${slug}`), [slug, user?.id]);
  const extra = useLoad(async () => {
    if (!user || !map) return { progress: {}, saved: false };
    const [p, s] = await Promise.all([api(`/roadmaps/${map.id}/progress`), api("/me/saved")]);
    return { progress: Object.fromEntries(p.map((r) => [r.topicId, r.status])), saved: s.some((r) => r.roadmapId === map.id) };
  }, [map?.id, user?.id]);
  const [picked, pick] = useState(null);
  const [view, show] = useState(() => (matchMedia(DESKTOP).matches ? "map" : "path"));
  const [optimistic, setOptimistic] = useState({});
  const [flash, setFlash] = useState("");
  const action = useAction();
  const tabsRef = useRef(null);

  if (error) return <div className="empty"><p className="error">{error}</p></div>;
  if (!map) return <div className="boot inline"><FlowLoader /></div>;

  const owner = user?.id === map.creatorId;
  const { progress: serverProgress = {}, saved } = extra.data ?? {};
  const progress = { ...serverProgress, ...optimistic };
  const topic = map.topics.find((t) => t.id === picked);
  const { done, total, percent } = percentDone(map.topics, progress);
  const next = user ? nextUp(map.topics, map.topicLinks ?? [], progress) : null;
  const [visLabel, VisIcon] = VISIBILITY[map.visibility] ?? VISIBILITY.PRIVATE;
  const by = map.creator?.fullName || map.creator?.username || "a member";

  const send = async (path, method, body) => { await api(path, method, body); await reload(); };
  const remove = (what, path, after) => confirm(`Delete this ${what}?`) && action.run(async () => { await api(path, "DELETE"); after ? after() : await reload(); });
  const say = (text) => { setFlash(text); setTimeout(() => setFlash(""), 2200); };

  // tick boxes respond at once; the server catches up behind
  const setStatus = async (topicId, status) => {
    setOptimistic((o) => ({ ...o, [topicId]: status }));
    const ok = await action.run(async () => { await api(`/topics/${topicId}/progress`, "PUT", { status }); await extra.reload(); });
    setOptimistic((o) => { const n = { ...o }; delete n[topicId]; return n; });
    return ok;
  };
  const stretch = (weeks) => action.run(async () => {
    await api(`/roadmaps/${map.id}/schedule`, "PATCH", { weeklyHours: map.weeklyHours ?? 10, durationWeeks: weeks });
    await reload();
  });
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: map.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); say("Link copied"); }
    } catch { /* closed the share sheet */ }
  };

  const tabs = [["path", "Path"], ["map", "Flowchart"], ["plan", "Weekly plan"], ...(owner ? [["manage", "Manage"]] : [])];
  const open = (id) => pick(id);
  const choose = (id) => {
    show(id);
    if (!matchMedia(DESKTOP).matches) requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ block: "start" }));
  };

  return (
    <div className="pv rm">
      <header className="rm-head">
        <h1>{map.title}</h1>
        {map.description && <Describe text={map.description} />}
        <div className="facts">
          <span className="fact">By {by}</span>
          <span className="fact"><VisIcon size={15} aria-hidden="true" />{visLabel}</span>
          {map.durationWeeks && <span className="fact"><CalendarDays size={15} aria-hidden="true" />{map.durationWeeks} weeks</span>}
          {map.weeklyHours && <span className="fact"><Clock size={15} aria-hidden="true" />{map.weeklyHours} h/week</span>}
        </div>
        {map.tags?.length > 0 && <div className="chips">{map.tags.map((t) => <span key={t} className="chip">{t}</span>)}</div>}

        {user && total > 0 && (
          <div className="progress" aria-label="Your progress">
            <div className="bar"><span style={{ width: `${percent}%` }} /></div>
            <p><strong>{percent}%</strong> done, {done} of {total} topics</p>
          </div>
        )}

        {user && (
          <div className="actions">
            <button className="ghost" disabled={action.busy} aria-pressed={!!saved} onClick={() => action.run(async () => { await api(`/roadmaps/${map.id}/save`, saved ? "DELETE" : "PUT"); await extra.reload(); })}>
              <Bookmark size={18} aria-hidden="true" fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save"}
            </button>
            <button className="ghost" disabled={action.busy} onClick={() => action.run(async () => { const c = await api(`/roadmaps/${map.id}/copy`, "POST"); navigate(`/roadmap/${c.slug}`); })}>
              <Copy size={18} aria-hidden="true" />Make a copy
            </button>
            {map.visibility !== "PRIVATE" && <button className="ghost" onClick={share}><Share2 size={18} aria-hidden="true" />Share</button>}
          </div>
        )}
        {(action.error || extra.error) && <p className="error" role="alert">{action.error || extra.error}</p>}
        {flash && <p className="flash" role="status">{flash}</p>}
      </header>

      <Feasibility info={navState?.feasibility} map={map} owner={owner} busy={action.busy} onStretch={stretch} />

      {next && (
        <button className="nextup" onClick={() => open(next.id)}>
          <span>Up next</span>
          <strong>{next.title}</strong>
        </button>
      )}

      <div className="tabs" role="tablist" ref={tabsRef}>
        {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={view === id} onClick={() => choose(id)}>{label}</button>)}
      </div>

      <div className="view">
        {!map.topics.length && view !== "manage" && <div className="empty"><p>No topics yet.</p>{owner && <button onClick={() => choose("manage")}>Add the first topic</button>}</div>}
        {map.topics.length > 0 && view === "path" && <RoadmapPath map={map} progress={progress} canTrack={!!user} onPick={open} onStatus={setStatus} />}
        {map.topics.length > 0 && view === "map" && <RoadmapGraph key={`${map.topics.length}-${map.topicLinks.length}`} roadmap={map} progress={progress} theme={theme} canTrack={!!user} onSelect={open} />}
        {map.topics.length > 0 && view === "plan" && <StudyPlan map={map} progress={progress} onPick={open} />}
        {owner && view === "manage" && (
          <ManageRoadmap map={map} send={send} remove={remove} run={action.run} busy={action.busy} topicFields={topicFields}
            onDelete={() => remove("roadmap", `/roadmaps/${map.id}`, () => navigate("/dashboard"))} />
        )}
      </div>

      <TopicSheet topic={topic} map={map} progress={progress} user={user} owner={owner} action={action}
        onClose={() => pick(null)} onPick={open} onStatus={setStatus} send={send} remove={remove} />
    </div>
  );
}
