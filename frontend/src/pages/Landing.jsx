import { ArrowRight, Download, Gauge, Waypoints } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import RoadmapList from "../components/RoadmapList.jsx";
import HeroGraph from "../components/HeroGraph.jsx";
import { api } from "../lib/api.js";

const IDEAS = ["Backend developer", "Data analyst", "UI design", "Learn guitar"];
const HOURS = [5, 10, 15, 20];
const WEEKS = [4, 8, 12, 24];

export default function Landing() {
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
    <div className="pv landing">
      <section className="l-hero">
        <div className="l-copy">
          <p className="eyebrow">AI learning roadmaps</p>
          <h1>A roadmap sized to <em>the hours you have.</em></h1>
          <p className="lede">Say what you want to learn and how much time you can give it. Pathly builds a week-by-week path from the first steps to advanced work.</p>

          <form className="l-form" onSubmit={start}>
            <label className="big-field">What do you want to learn?
              <input maxLength={200} placeholder="Become a backend developer" value={goal} onChange={(e) => setGoal(e.target.value)} />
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

        <div className="stage">
          <HeroGraph />
          <span className="float one">Week 3 of 12</span>
          <span className="float two">✓ 2 topics done</span>
        </div>
      </section>

      <section className="l-section">
        <h2>How it works</h2>
        <ol className="steps">
          <li><h3>Tell us the goal and your time</h3><p>A topic, the hours you can give each week, and how many weeks you have. Add what you already know and we’ll skip it.</p></li>
          <li><h3>Get your path</h3><p>Topics arranged in order, with a week-by-week schedule that fits your time.</p></li>
          <li><h3>Tick off stops as you go</h3><p>Open any topic for notes and resources. Mark it done and watch the line fill in.</p></li>
        </ol>
      </section>

      <section className="l-section">
        <h2>Everything on one route</h2>
        <ul className="feats">
          <li><Waypoints size={22} aria-hidden="true" /><div><h3>Path and flowchart</h3><p>Read it as a simple trail on your phone, or explore the full map.</p></div></li>
          <li><Download size={22} aria-hidden="true" /><div><h3>Take the flowchart with you</h3><p>Save the whole map as an image to print or share.</p></div></li>
          <li><Gauge size={22} aria-hidden="true" /><div><h3>See what’s next</h3><p>Your next topic sits at the top of the roadmap.</p></div></li>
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
        <Link className="button" to="/generate">Build my roadmap</Link>
      </section>
      <footer className="l-foot">Pathly</footer>
    </div>
  );
}
