import dagre from "@dagrejs/dagre";
import { Background, Controls, Handle, MiniMap, Position, ReactFlow, useNodesState } from "@xyflow/react";
import { useEffect, useMemo, useState } from "react";

const LABEL = { DONE: "Completed", LEARNING: "Learning", SKIPPED: "Skipped", LOCKED: "Locked", OPEN: "Ready" };

function Station({ data: { topic, state } }) {
  return (
    <div className={`station ${topic.kind} ${state}`}>
      <Handle type="target" position={Position.Top} />
      <strong>{topic.title}</strong>
      <small>{[topic.startWeek && `Week ${topic.startWeek}`, state !== "OPEN" && LABEL[state]].filter(Boolean).join(", ")}</small>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
const nodeTypes = { station: Station };

function layout(topics, links) {
  const g = new dagre.graphlib.Graph().setGraph({ rankdir: "TB", nodesep: 40, ranksep: 60 }).setDefaultEdgeLabel(() => ({}));
  const ordered = [...topics].sort((a, b) => (a.startWeek ?? 999) - (b.startWeek ?? 999) || a.y - b.y);
  const edges = links.map((l) => ({ id: l.id, source: l.fromTopicId, target: l.toTopicId }));
  const hasParent = new Set(edges.map((e) => e.target));
  ordered.forEach((t, i) => {
    const prev = ordered[i - 1];
    if (prev && !hasParent.has(t.id) && !edges.some((e) => e.source === t.id && e.target === prev.id))
      edges.push({ id: `order-${t.id}`, source: prev.id, target: t.id, className: "suggested" });
  });
  ordered.forEach((t) => g.setNode(t.id, { width: 220, height: 68 }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  const nodes = ordered.map((t) => ({ id: t.id, type: "station", position: { x: g.node(t.id).x - 110, y: g.node(t.id).y - 34 }, data: { topic: t, state: "OPEN" } }));
  return { nodes, edges };
}

export default function RoadmapGraph({ roadmap, progress, theme, onSelect }) {
  const initial = useMemo(() => layout(roadmap.topics, roadmap.topicLinks), [roadmap]);
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL");
  useEffect(() => setNodes(initial.nodes), [initial]);

  const stateOf = (id) => progress[id] ?? (roadmap.topicLinks.some((l) => l.toTopicId === id && !["DONE", "SKIPPED"].includes(progress[l.fromTopicId])) ? "LOCKED" : "OPEN");
  const shown = nodes.map((n) => {
    const state = stateOf(n.id);
    const match = n.data.topic.title.toLowerCase().includes(q.toLowerCase()) && (filter === "ALL" || filter === state);
    return { ...n, data: { ...n.data, state }, style: { opacity: match ? 1 : 0.2 } };
  });

  return (
    <>
      <div className="tools">
        <input type="search" placeholder="Search topics" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="ALL">All statuses</option>
          {Object.entries(LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="graph">
        <ReactFlow nodes={shown} onNodesChange={onNodesChange} edges={initial.edges.map((e) => ({ ...e, type: "smoothstep", animated: progress[e.source] === "DONE" || progress[e.target] === "LEARNING" }))}
          nodeTypes={nodeTypes} colorMode={theme} nodesConnectable={false} minZoom={0.2} onNodeClick={(_, n) => onSelect(n.id)}
          fitView fitViewOptions={{ nodes: initial.nodes.slice(0, 6), maxZoom: 1 }}>
          <Background gap={24} /><Controls showInteractive={false} /><MiniMap pannable zoomable />
        </ReactFlow>
      </div>
    </>
  );
}
