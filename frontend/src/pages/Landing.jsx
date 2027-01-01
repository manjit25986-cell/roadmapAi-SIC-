import { ArrowRight, Download, Gauge, Moon, Smartphone, Sun, Waypoints } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import RoadmapList from "../components/RoadmapList.jsx";
import RoadmapPath from "../components/RoadmapPath.jsx";
import { api } from "../lib/api.js";

const T = (id, title, kind, level, hours, start, end, x) => ({ id, title, kind, level, estimatedHours: hours, startWeek: start, endWeek: end, x, y: 0, resources: [], content: "" });
const SAMPLE_TOPICS = [
  T("m1", "How the web works", "MAIN", "BEGINNER", 0, 1, 1, 0),
  T("a1", "HTTP, browsers and servers", "SUBTOPIC", "BEGINNER", 8, 1, 1, 1),
  T("a2", "JavaScript essentials", "SUBTOPIC", "BEGINNER", 20, 2, 3, 2),
  T("a3", "Checkpoint: a small command-line app", "CHECKPOINT", "BEGINNER", 10, 4, 4, 3),
  T("m2", "Building APIs", "MAIN", "INTERMEDIATE", 0, 5, 5, 4),
  T("b1", "Node and Express", "SUBTOPIC", "INTERMEDIATE", 16, 5, 6, 5),
  T("b2", "SQL and PostgreSQL", "SUBTOPIC", "INTERMEDIATE", 22, 7, 8, 6),
  T("b3", "Checkpoint: a notes API", "CHECKPOINT", "INTERMEDIATE", 14, 9, 9, 7),
  T("m3", "Shipping it", "MAIN", "ADVANCED", 0, 10, 10, 8),
  T("c1", "Authentication and security", "SUBTOPIC", "ADVANCED", 16, 10, 11, 9),
  T("c2", "Deploy and monitor", "SUBTOPIC", "ADVANCED", 12, 12, 12, 10),
];
const SAMPLE = {
  topics: SAMPLE_TOPICS,
  topicLinks: SAMPLE_TOPICS.slice(1).map((t, i) => ({ id: `l${i}`, fromTopicId: SAMPLE_TOPICS[i].id, toTopicId: t.id })),
};
const SAMPLE_PROGRESS = { m1: "DONE", a1: "DONE", a2: "LEARNING" };

const IDEAS = ["Backend developer", "Data analyst", "UI design", "Learn guitar"];
const HOURS = [5, 10, 15, 20];
const WEEKS = [4, 8, 12, 24];

export default function Landing({ theme, setMode }) {
  const navigate = useNavigate();
  const [goal, setGoal] = useState("");
  const [weeklyHours, setHours] = useState(10);
  const [durationWeeks, setWeeks] = useState(12);
  const [shared, setShared] = useState(null);

  useEffect(() => { api("/roadmaps").then((d) => setShared(d.items.slice(0, 3))).catch(() => setShared([])); }, []);

  const start = (e) => {
    e.preventDefault();
    sessionStorage.setItem("pathly:draft", JSON.stringify({ goal: goal.trim(), weeklyHours, durationWeeks }));
    navigate("/generate");
  };

  return (
    <div className="landing">
      <header className="l-top">
        <Link to="/" className="brand"><img src="/logo.svg" alt="" width="30" height="30" />Pathly</Link>
        <span className="spacer" />
        <Link className="l-link" to="/explore">Explore</Link>
        <button className="icon-btn" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={() => setMode(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <Link className="button small" to="/login">Sign in</Link>
      </header>

      <section className="l-hero">
        <div className="l-copy">
          <h1>A roadmap sized to the hours you have.</h1>
          <p className="lede">Say what you want to learn and how much time you can give it. Pathly builds a week-by-week path from the first steps to advanced work.</p>

          <form className="l-form" onSubmit={start}>
            <label className="big-field">What do you want to learn?
              <input required maxLength={200} placeholder="Become a backend developer" value={goal} onChange={(e) => setGoal(e.target.value)} />
            </label>
            <div className="chips scroll" aria-label="Ideas">
              {IDEAS.map((i) => <button type="button" key={i} className="chip action" onClick={() => setGoal(i)}>{i}</button>)}
            </div>
            <div className="l-time">
              <label>Hours a week
                <select value={weeklyHours} onChange={(e) => setHours(Number(e.target.value))}>{HOURS.map((h) => <option key={h} value={h}>{h} hours</option>)}</select>
              </label>
              <label>For how long
                <select value={durationWeeks} onChange={(e) => setWeeks(Number(e.target.value))}>{WEEKS.map((w) => <option key={w} value={w}>{w} weeks</option>)}</select>
              </label>
            </div>
            <button className="submit">Build my roadmap <ArrowRight size={18} aria-hidden="true" /></button>
            <p className="fine">You’ll sign in so we can save it and track your progress.</p>
          </form>
        </div>

        <figure className="l-sample" aria-label="Example roadmap">
          <figcaption>
            <strong>Backend developer</strong>
            <span>12 weeks at 10 hours a week</span>
          </figcaption>
          <RoadmapPath map={SAMPLE} progress={SAMPLE_PROGRESS} openAll />
        </figure>
      </section>

      <section className="l-section">
        <h2>How it works</h2>
        <ol className="steps">
          <li><h3>Tell us the goal and your time</h3><p>A topic, the hours you can give each week, and how many weeks you have. Add what you already know and we’ll skip it.</p></li>
          <li><h3>Get a path in three levels</h3><p>One roadmap that starts at the basics and ends at advanced. Each level shows which weeks it covers.</p></li>
          <li><h3>Tick off stops as you go</h3><p>Open any topic for notes and resources. Mark it done and watch the line fill in.</p></li>
        </ol>
      </section>

      <section className="l-section">
        <h2>Made for studying on a phone</h2>
        <ul className="feats">
          <li><Waypoints size={22} aria-hidden="true" /><div><h3>Honest about your time</h3><p>If your goal can’t fit into your weeks, Pathly says so and suggests a length that works.</p></div></li>
          <li><Smartphone size={22} aria-hidden="true" /><div><h3>Installs on your home screen</h3><p>Open it like an app, without the browser bar.</p></div></li>
          <li><Download size={22} aria-hidden="true" /><div><h3>Take the flowchart with you</h3><p>Save the whole map as an image to print or share.</p></div></li>
          <li><Gauge size={22} aria-hidden="true" /><div><h3>One tap to see what’s next</h3><p>Your next topic is always at the top of the roadmap.</p></div></li>
        </ul>
      </section>

      {shared?.length > 0 && (
        <section className="l-section">
          <h2>Shared by learners</h2>
          <RoadmapList items={shared} empty="" />
          <Link className="l-more" to="/explore">Browse all roadmaps <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
      )}

      <section className="l-cta">
        <h2>Start with one goal.</h2>
        <a className="button" href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Build my roadmap</a>
      </section>
      <footer className="l-foot">Pathly</footer>
    </div>
  );
}
