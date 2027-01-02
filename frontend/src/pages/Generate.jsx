import { motion } from "motion/react";
import { useState } from "react";
import { useNavigate } from "react-router";
import FlowLoader from "../components/FlowLoader.jsx";
import { api } from "../lib/api.js";

const LEVELS = [["Beginner", "Starting from zero"], ["Intermediate", "Know the basics"], ["Advanced", "Going deeper"]];
const IDEAS = ["Backend developer", "Data analyst", "UI design", "Cloud engineer"];

// a damaged saved draft must not break the page
function readDraft() {
  try {
    return JSON.parse(sessionStorage.getItem("pathly:draft")) ?? {};
  } catch {
    return {};
  }
}

export default function Generate() {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ goal: "", experienceLevel: "Beginner", weeklyHours: 10, durationWeeks: 12, preferences: "", ...readDraft() }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const { data } = await api("/ai/generate-roadmap", "POST", form);
      sessionStorage.removeItem("pathly:draft");
      navigate(`/roadmap/${data.slug}`);
    } catch (err) { setError(err.message); setBusy(false); }
  }

  if (busy) return <FlowLoader label="Building your roadmap" />;
  const slider = (name, label, min, max, unit) => (
    <label className="slide">
      <span>{label}<b>{form[name]} {unit}</b></span>
      <input type="range" min={min} max={max} value={form[name]} onChange={(e) => set(name, Number(e.target.value))} />
    </label>
  );

  return (
    <motion.form className="maker" onSubmit={submit} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <section>
        <h2><i>1</i>Your goal</h2>
        <input required maxLength={200} aria-label="Your goal" placeholder="Become a backend developer" value={form.goal} onChange={(e) => set("goal", e.target.value)} />
        <div className="picks">{IDEAS.map((i) => <button type="button" key={i} aria-pressed={form.goal === i} onClick={() => set("goal", i)}>{i}</button>)}</div>
      </section>
      <section>
        <h2><i>2</i>Where you are now</h2>
        <div className="levels">{LEVELS.map(([level, hint]) => (
          <button type="button" key={level} aria-pressed={form.experienceLevel === level} onClick={() => set("experienceLevel", level)}><strong>{level}</strong><small>{hint}</small></button>
        ))}</div>
      </section>
      <section>
        <h2><i>3</i>Your time</h2>
        {slider("weeklyHours", "Hours a week", 1, 80, "h")}
        {slider("durationWeeks", "Duration", 1, 104, "weeks")}
        <p className="total">About <b>{form.weeklyHours * form.durationWeeks} hours</b> of learning</p>
      </section>
      <section>
        <h2><i>4</i>Anything else?</h2>
        <textarea rows="3" maxLength={1000} aria-label="Preferences" placeholder="Optional: what you already know, how you like to learn" value={form.preferences} onChange={(e) => set("preferences", e.target.value)} />
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="go">Create my roadmap →</button>
    </motion.form>
  );
}
