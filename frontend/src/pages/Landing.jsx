import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";

const NODES = [
  ["HTTP basics", 20, 20, "done", "How browsers and servers talk."],
  ["JavaScript", 190, 100, "done", "The language of your server."],
  ["Node and Express", 40, 200, "now", "Build your first API."],
  ["PostgreSQL", 220, 280, "", "Tables, relations and indexes."],
  ["Deploy", 80, 370, "", "Put it online."],
];
const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.3 } };

function Preview() {
  const [active, setActive] = useState(2);
  const x = useSpring(useMotionValue(0)), y = useSpring(useMotionValue(0));
  const rotateY = useTransform(x, [-0.5, 0.5], [-6, 6]), rotateX = useTransform(y, [-0.5, 0.5], [6, -6]);
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5); };
  return (
    <motion.div className="preview" style={{ rotateX, rotateY, transformPerspective: 900 }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }}>
      <svg viewBox="0 0 390 430">
        {NODES.slice(1).map(([name, nx, ny], i) => (
          <motion.path key={name} d={`M${NODES[i][1] + 75} ${NODES[i][2] + 44} C${NODES[i][1] + 75} ${ny - 10} ${nx + 75} ${NODES[i][2] + 55} ${nx + 75} ${ny}`}
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: i * 0.3, duration: 0.6 }} />
        ))}
      </svg>
      {NODES.map(([name, nx, ny, state], i) => (
        <motion.button key={name} className={`pnode ${state} ${active === i ? "on" : ""}`} style={{ left: `${nx / 3.9}%`, top: `${ny / 4.3}%` }}
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.3 }} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}>
          <i />{name}
        </motion.button>
      ))}
      <p key={active}>{NODES[active][4]}</p>
    </motion.div>
  );
}

export default function Landing() {
  return (
    <div className="landing">
      <section className="lhero">
        <motion.div initial="a" animate="b" transition={{ staggerChildren: 0.12 }}>
          {["Stop learning randomly.", "Start learning with direction."].map((line) => (
            <motion.h1 key={line} variants={{ a: { opacity: 0, y: 20 }, b: { opacity: 1, y: 0 } }}>{line}</motion.h1>
          ))}
          <p>Turn your ambitions into structured learning journeys. Generate personalized roadmaps, track your progress and master skills one step at a time.</p>
          <div className="row"><Link className="button" to="/generate">Generate your roadmap</Link><Link className="button ghost" to="/explore">Explore roadmaps</Link></div>
        </motion.div>
        <Preview />
      </section>
      <div id="features">
        <motion.section className="split" {...reveal}>
          <div><h2>A plan written around your week</h2><p>Give a goal, your level and your hours. The AI arranges topics into a schedule you can change later.</p></div>
          <pre>{"Goal    Backend developer\nLevel   Beginner\nTime    10 hours a week, 12 weeks"}</pre>
        </motion.section>
        <motion.section className="wide" {...reveal}>
          <h2>A map you can move around</h2><p>Zoom, drag and search your topics. Each one opens with its notes and prerequisites.</p>
        </motion.section>
        <motion.section className="split" {...reveal}>
          <div className="meters">{[["Fundamentals", 100], ["APIs", 60], ["Databases", 15]].map(([name, v]) => (
            <label key={name}>{name}<div className="bar"><motion.span initial={{ width: 0 }} whileInView={{ width: `${v}%` }} viewport={{ once: true }} /></div></label>
          ))}<small className="muted">Sample progress</small></div>
          <div><h2>See how far you’ve come</h2><p>Mark topics as learning, done or skipped, and watch the route fill in.</p></div>
        </motion.section>
        <motion.section className="wide" {...reveal}>
          <h2>Resources beside every topic</h2><p>Keep articles, videos, courses and docs exactly where you need them.</p>
        </motion.section>
      </div>
    </div>
  );
}
