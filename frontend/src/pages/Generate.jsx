import { motion } from "motion/react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../lib/api.js";

export default function Generate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ goal: "", experienceLevel: "Beginner", weeklyHours: 10, durationWeeks: 12, preferences: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const { data } = await api("/ai/generate-roadmap", "POST", form);
      navigate(`/roadmap/${data.slug}`);
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>Plan a new route</h1>
      <label>What do you want to learn?<input required maxLength={200} placeholder="Become a backend developer" {...field("goal")} /></label>
      <label>Where are you now?<select {...field("experienceLevel")}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
      <label>Hours per week<input type="number" min="1" max="80" {...field("weeklyHours")} /></label>
      <label>Number of weeks<input type="number" min="1" max="104" {...field("durationWeeks")} /></label>
      <label>Anything else? (optional)<textarea rows="3" maxLength={1000} {...field("preferences")} /></label>
      <button disabled={busy}>{busy ? "Creating your roadmap…" : "Create roadmap"}</button>
      {busy && <motion.div className="loader" animate={{ x: ["-100%", "300%"] }} transition={{ repeat: Infinity, duration: 1.4 }} />}
      {error && <p className="error">{error}</p>}
    </form>
  );
}
