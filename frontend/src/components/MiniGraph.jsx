import { motion } from "motion/react";

// small route drawing; the shape is unique per roadmap (decorative, from its id)
export default function MiniGraph({ seed }) {
  let n = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const next = () => (n = (n * 1103515245 + 12345) >>> 0) % 1000 / 1000;
  const pts = [0, 1, 2, 3, 4].map((i) => [24 + i * 68, 22 + next() * 56]);
  const line = (a, b) => `M${a[0]} ${a[1]} C${a[0] + 34} ${a[1]} ${b[0] - 34} ${b[1]} ${b[0]} ${b[1]}`;
  const branch = [pts[2][0] + 34, pts[2][1] > 50 ? 16 : 84];
  return (
    <svg className="mini" viewBox="0 0 320 100" aria-hidden="true">
      <path d={line(pts[1], branch)} className="dash" />
      {pts.slice(1).map((p, i) => <motion.path key={i} d={line(pts[i], p)} initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }} />)}
      {[...pts, branch].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 0 ? 8 : 6} className={i === 0 ? "start" : ""} />)}
    </svg>
  );
}
