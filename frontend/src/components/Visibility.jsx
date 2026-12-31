import { useState } from "react";
import { api } from "../lib/api.js";

const OPTIONS = [["PRIVATE", "Private"], ["UNLISTED", "Link only"], ["PUBLIC", "Public"]];

// one click to change who can see a roadmap
export default function Visibility({ roadmap, onChange }) {
  const [value, setValue] = useState(roadmap.visibility);
  const [error, setError] = useState("");
  const pick = async (visibility) => {
    const previous = value;
    setValue(visibility); setError("");
    try { await api(`/roadmaps/${roadmap.id}`, "PATCH", { visibility }); onChange?.(visibility); }
    catch (e) { setValue(previous); setError(e.message); }
  };
  return (
    <div className="seg" role="group" aria-label="Visibility">
      {OPTIONS.map(([v, label]) => <button key={v} aria-pressed={value === v} onClick={() => pick(v)}>{label}</button>)}
      {error && <span className="error">{error}</span>}
    </div>
  );
}
