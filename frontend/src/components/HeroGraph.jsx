import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useState } from "react";

const NODES = [
  ["HTTP basics", 20, 20, "done", "How browsers and servers talk."],
  ["JavaScript", 190, 100, "done", "The language of your server."],
  ["Node and Express", 40, 200, "now", "Build your first API."],
  ["PostgreSQL", 220, 280, "", "Tables, relations and indexes."],
  ["Deploy", 80, 370, "", "Put it online."],
];
export default function HeroGraph() {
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

