const NODES = [[4, 22], [64, 4], [64, 40], [124, 22]];

export default function FlowLoader({ label }) {
  return (
    <div className="flow-loader" role="status">
      <svg viewBox="0 0 160 60" width="160" height="60" aria-hidden="true">
        <path d="M36 30 C50 30 50 12 64 12 M36 30 C50 30 50 48 64 48 M96 12 C110 12 110 30 124 30 M96 48 C110 48 110 30 124 30" />
        {NODES.map(([x, y], i) => <rect key={i} x={x} y={y} width="32" height="16" rx="5" style={{ animationDelay: `${i * 0.25}s` }} />)}
      </svg>
      <span className={label ? "muted" : "sr-only"}>{label || "Loading"}</span>
    </div>
  );
}
