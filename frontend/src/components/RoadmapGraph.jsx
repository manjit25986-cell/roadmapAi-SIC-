import dagre from "@dagrejs/dagre";
import { Background, Controls, Handle, MiniMap, Position, ReactFlow, ReactFlowProvider, getNodesBounds, getViewportForBounds, useNodesState, useReactFlow } from "@xyflow/react";
import { toPng } from "html-to-image";
import { Check, Download, Lock, Maximize2, Minus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DESKTOP, useMedia } from "../lib/hooks.js";
import { stateOf } from "../lib/roadmap.js";

const NODE_W = 196;
const NODE_H = 58;
const FILTERS = [["ALL", "All"], ["OPEN", "Ready"], ["LEARNING", "Learning"], ["DONE", "Done"]];

function Station({ data: { topic, state } }) {
  return (
    <div className={`station ${topic.kind} ${state}`} data-level={topic.level}>
      <Handle type="target" position={Position.Top} />
      <span className="station-text">
        <strong>{topic.title}</strong>
        {topic.kind !== "MAIN" && topic.startWeek != null && <small>Week {topic.startWeek}</small>}
      </span>
      {state === "DONE" && <Check size={16} strokeWidth={3} aria-label="Done" />}
      {state === "SKIPPED" && <Minus size={16} strokeWidth={3} aria-label="Skipped" />}
      {state === "LOCKED" && <Lock size={14} aria-label="Locked" />}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
const nodeTypes = { station: Station };

function layout(topics, links) {
  const g = new dagre.graphlib.Graph().setGraph({ rankdir: "TB", nodesep: 28, ranksep: 54 }).setDefaultEdgeLabel(() => ({}));
  const ordered = [...topics].sort((a, b) => (a.startWeek ?? 999) - (b.startWeek ?? 999) || a.y - b.y);
  const edges = links.map((l) => ({ id: l.id, source: l.fromTopicId, target: l.toTopicId }));
  // topics with no prerequisite still need a place on the line: chain them in order
  const hasParent = new Set(edges.map((e) => e.target));
  ordered.forEach((t, i) => {
    const prev = ordered[i - 1];
    if (prev && !hasParent.has(t.id) && !edges.some((e) => e.source === t.id && e.target === prev.id))
      edges.push({ id: `order-${t.id}`, source: prev.id, target: t.id, className: "suggested" });
  });
  ordered.forEach((t) => g.setNode(t.id, { width: NODE_W, height: NODE_H }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  const nodes = ordered.map((t) => ({
    id: t.id, type: "station",
    position: { x: g.node(t.id).x - NODE_W / 2, y: g.node(t.id).y - NODE_H / 2 },
    data: { topic: t, state: "OPEN" },
  }));
  return { nodes, edges };
}

const fileName = (title) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "roadmap"}-flowchart.png`;

function Inner({ roadmap, progress, theme, onSelect, canTrack }) {
  const { getNodes, fitView } = useReactFlow();
  const desktop = useMedia(DESKTOP);
  const initial = useMemo(() => layout(roadmap.topics, roadmap.topicLinks ?? []), [roadmap]);
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setNodes(initial.nodes), [initial]);

  const links = roadmap.topicLinks ?? [];
  const shown = nodes.map((n) => {
    const state = stateOf(n.data.topic, links, progress);
    const bucket = state === "LOCKED" ? "OPEN" : state;
    const match = n.data.topic.title.toLowerCase().includes(q.toLowerCase()) && (filter === "ALL" || filter === bucket);
    return { ...n, data: { ...n.data, state }, style: { opacity: match ? 1 : 0.22 } };
  });

  // Draws every node at full size, however far the screen is zoomed.
  async function download() {
    setSaving(true); setNote("");
    try {
      const all = getNodes();
      const bounds = getNodesBounds(all);
      const pad = 48;
      const width = Math.min(Math.round(bounds.width + pad * 2), 6000);
      const height = Math.min(Math.round(bounds.height + pad * 2), 16000);
      const vp = getViewportForBounds(bounds, width, height, 0.1, 1.5, 0.04);
      const el = document.querySelector(".graph .react-flow__viewport");
      const dataUrl = await toPng(el, {
        width, height, pixelRatio: 2, skipFonts: true,
        backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--surface").trim() || "#fff",
        style: { width: `${width}px`, height: `${height}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
      });
      const a = document.createElement("a");
      a.href = dataUrl; a.download = fileName(roadmap.title);
      document.body.appendChild(a); a.click(); a.remove();
    } catch {
      setNote("Couldn’t create the image. Try again.");
    }
    setSaving(false);
  }

  return (
    <>
      <div className="graph-tools">
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <input type="search" placeholder="Search topics" aria-label="Search topics" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {canTrack && (
          <div className="chips filters" role="group" aria-label="Show topics">
            {FILTERS.map(([v, l]) => <button key={v} className="chip action" aria-pressed={filter === v} onClick={() => setFilter(v)}>{l}</button>)}
          </div>
        )}
        <button className="icon-btn" aria-label="Fit the whole flowchart on screen" onClick={() => fitView({ padding: 0.12, duration: 300 })}><Maximize2 size={20} /></button>
        <button className="btn tool" disabled={saving} onClick={download}><Download size={18} aria-hidden="true" />{saving ? "Saving…" : "Image"}</button>
      </div>
      {note && <p className="error" role="alert">{note}</p>}
      <div className="graph">
        <ReactFlow
          nodes={shown} onNodesChange={onNodesChange}
          edges={initial.edges.map((e) => ({ ...e, type: "smoothstep", animated: progress[e.source] === "DONE" && progress[e.target] === "LEARNING" }))}
          nodeTypes={nodeTypes} colorMode={theme} nodesConnectable={false} nodesDraggable={false} minZoom={0.15}
          onNodeClick={(_, n) => onSelect(n.id)}
          fitView fitViewOptions={{ nodes: !desktop ? initial.nodes.slice(0, 3) : initial.nodes.length > 9 ? initial.nodes.slice(0, 6) : undefined, maxZoom: desktop ? 1 : 1.25, padding: desktop ? 0.15 : 0.06 }}
        >
          <Background gap={24} />
          <Controls showInteractive={false} showFitView={false} position="bottom-left" />
          {desktop && <MiniMap pannable zoomable />}
        </ReactFlow>
      </div>
    </>
  );
}

export default function RoadmapGraph(props) {
  return <ReactFlowProvider><Inner {...props} /></ReactFlowProvider>;
}
