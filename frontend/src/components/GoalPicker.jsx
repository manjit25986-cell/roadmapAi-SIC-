import { motion } from "motion/react";
import { useState } from "react";
import { useNavigate } from "react-router";

const IDEAS = [["Backend developer", 14, 70], ["Data analyst", 34, 24], ["UI design", 54, 72], ["Machine learning", 74, 26], ["Learn guitar", 88, 68]];

// tap a stop on the route, or type a goal, then continue to Create
export default function GoalPicker() {
  const navigate = useNavigate();
  const [goal, setGoal] = useState("");
  const start = (e) => {
    e.preventDefault();
    sessionStorage.setItem("pathly:draft", JSON.stringify({ goal: goal.trim() }));
    navigate("/generate");
  };
  return (
    <section className="picker">
      <h1>Know what to learn next</h1>
      <p className="muted">Pick a stop or type your own goal.</p>
      <div className="orbit">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <motion.path d={`M${IDEAS.map(([, x, y]) => `${x} ${y}`).join(" L")}`} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6 }} />
        </svg>
        {IDEAS.map(([name, x, y], i) => (
          <motion.button key={name} type="button" aria-pressed={goal === name} style={{ left: `${x}%`, top: `${y}%`, x: "-50%", y: "-50%" }}
            initial={{ scale: 0 }} animate={{ scale: goal === name ? 1.12 : 1 }} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} transition={{ delay: goal ? 0 : i * 0.25 }}
            onClick={() => setGoal(name)}>{name}</motion.button>
        ))}
      </div>
      <form className="picker-form" onSubmit={start}>
        <input aria-label="What do you want to learn?" maxLength={200} placeholder="What do you want to learn?" value={goal} onChange={(e) => setGoal(e.target.value)} />
        <button>Build my roadmap →</button>
      </form>
    </section>
  );
}
