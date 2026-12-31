import { motion } from "motion/react";

const NODES = [[80, 14], [36, 62], [124, 62], [80, 110]];
const EDGES = [[0, 1], [0, 2], [1, 3], [2, 3]];
const T = 2.8;
// each part lights up at its turn, holds, then the graph resets
const turn = (start) => ({ duration: T, repeat: Infinity, times: [0, start, start + 0.14, 0.9, 1] });

export default function Loader({ label = "Finding your path" }) {
  return (
    <div className="pathloader" role="status">
      <svg viewBox="0 0 160 124" aria-hidden="true">
        {EDGES.map(([a, b], i) => {
          const d = `M${NODES[a]} L${NODES[b]}`;
          return (
            <g key={i}>
              <path d={d} className="track" />
              <motion.path d={d} className="fill" animate={{ pathLength: [0, 0, 1, 1, 0], opacity: [0, 1, 1, 1, 0] }} transition={turn(a === 0 ? 0.12 : 0.48)} />
            </g>
          );
        })}
        {NODES.map(([x, y], i) => {
          const start = [0.01, 0.3, 0.34, 0.66][i];
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="11" className="node" />
              <motion.circle cx={x} cy={y} r="11" className="on" animate={{ opacity: [0, 0, 1, 1, 0] }} transition={turn(start)} />
              <motion.path d={`M${x - 5} ${y} l3 4 l7 -8`} className="tick" animate={{ pathLength: [0, 0, 1, 1, 0], opacity: [0, 0, 1, 1, 0] }} transition={turn(start)} />
            </g>
          );
        })}
      </svg>
      <p>{label}…</p>
    </div>
  );
}

export const Skeleton = () => (
  <ul className="list" role="status" aria-label="Loading roadmaps">
    {[0, 1, 2].map((i) => <li key={i} className="card skeleton"><b /><b /><b /></li>)}
  </ul>
);
