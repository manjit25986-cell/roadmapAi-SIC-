import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import FlowLoader from "../components/FlowLoader.jsx";
import { api } from "../lib/api.js";

const HOURS = [3, 5, 10, 15, 20];
const WEEKS = [4, 8, 12, 24, 52];
const IDEAS = ["Backend developer", "Data analyst", "UI design", "Learn guitar", "IELTS preparation"];

function readDraft() {
  try { return JSON.parse(sessionStorage.getItem("pathly:draft") || "{}"); } catch { return {}; }
}

function Picker({ label, name, values, value, unit, min, max, onChange }) {
  return (
    <fieldset className="picker">
      <legend>{label}</legend>
      <div className="chips scroll">
        {values.map((v) => <button type="button" key={v} className="chip action" aria-pressed={Number(value) === v} onClick={() => onChange(v)}>{v}</button>)}
      </div>
      <label className="inline">
        <span className="sr-only">{label}, custom</span>
        <input name={name} type="number" inputMode="numeric" min={min} max={max} required value={value} onChange={(e) => onChange(e.target.value)} />
        <span>{unit}</span>
      </label>
    </fieldset>
  );
}

export default function Generate() {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => {
    const d = readDraft();
    return { goal: d.goal ?? "", known: "", weeklyHours: d.weeklyHours ?? 10, durationWeeks: d.durationWeeks ?? 12, preferences: "" };
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { sessionStorage.removeItem("pathly:draft"); }, []);
  const set = (name) => (value) => setForm((f) => ({ ...f, [name]: value }));
  const total = Number(form.weeklyHours) * Number(form.durationWeeks);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const res = await api("/ai/generate-roadmap", "POST", {
        goal: form.goal.trim(),
        currentKnowledge: form.known.trim(),
        weeklyHours: Number(form.weeklyHours),
        durationWeeks: Number(form.durationWeeks),
        preferences: form.preferences.trim(),
      });
      navigate(`/roadmap/${res.data.slug}`, { state: { feasibility: res.feasibility ?? null } });
    } catch (err) { setError(err.message); setBusy(false); }
  }

  if (busy) {
    return (
      <div className="building" role="status">
        <FlowLoader />
        <h1>Building your roadmap</h1>
        <p className="lede">This usually takes under a minute. Keep this screen open.</p>
      </div>
    );
  }

  return (
    <form className="generate" onSubmit={submit}>
      <header className="page-head">
        <h1 className="page-title">New roadmap</h1>
        <p className="lede">Tell us the goal and the time you have. We’ll lay out the path from first steps to advanced work.</p>
      </header>

      <label className="big-field">What do you want to learn?
        <textarea required rows="2" maxLength={200} placeholder="Become a backend developer" value={form.goal} onChange={(e) => set("goal")(e.target.value)} />
      </label>
      <div className="chips scroll" aria-label="Ideas">
        {IDEAS.map((i) => <button type="button" key={i} className="chip action" onClick={() => set("goal")(i)}>{i}</button>)}
      </div>

      <label><span>What do you already know? <span className="muted">Optional</span></span>
        <input maxLength={300} placeholder="For example: basic HTML and CSS. Leave empty if you’re starting from zero." value={form.known} onChange={(e) => set("known")(e.target.value)} />
      </label>

      <Picker label="Hours per week" name="weeklyHours" values={HOURS} value={form.weeklyHours} unit="hours" min={1} max={80} onChange={set("weeklyHours")} />
      <Picker label="For how many weeks" name="durationWeeks" values={WEEKS} value={form.durationWeeks} unit="weeks" min={1} max={104} onChange={set("durationWeeks")} />
      {total > 0 && <p className="total">That’s <strong>{total} hours</strong> of study in total.</p>}

      <details className="more">
        <summary>Add preferences</summary>
        <label><span>Anything else? <span className="muted">Optional</span></span>
          <textarea rows="3" maxLength={1000} placeholder="For example: prefer video courses, build projects early." value={form.preferences} onChange={(e) => set("preferences")(e.target.value)} />
        </label>
      </details>

      {error && <p className="error" role="alert">{error}</p>}
      <button className="submit">Build my roadmap</button>
    </form>
  );
}
