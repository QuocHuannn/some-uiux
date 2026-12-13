/** Demo diagrams for the Diagram Viewer examples, drawn as plain SVG in the kit's colours. */

export interface FlowNode {
  id: string;
  title: string;
  note?: string;
  x: number;
  y: number;
  strong?: boolean;
}

const W = 124;
const H = 44;

export function FlowSvg({ nodes, edges, label }: { nodes: FlowNode[]; edges: { from: string; to: string; dashed?: boolean; points?: [number, number][]; label?: string }[]; label: string }) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const width = Math.max(...nodes.map((n) => n.x + W)) + 4;
  const height = Math.max(...nodes.map((n) => n.y + H)) + 4;
  const markerId = `arrow-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} xmlns="http://www.w3.org/2000/svg" role="presentation" fontFamily="var(--font-sans), system-ui, sans-serif">
      <defs>
        <marker id={markerId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0.5 7.5 4 0 7.5Z" fill="var(--muted-foreground)" />
        </marker>
      </defs>
      {edges.map((e, i) => {
        const a = byId.get(e.from)!;
        const b = byId.get(e.to)!;
        const pts: [number, number][] = e.points ?? [[a.x + W, a.y + H / 2], [b.x - 1, b.y + H / 2]];
        return (
          <g key={i}>
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--muted-foreground)" strokeWidth="1.2" strokeDasharray={e.dashed ? "4 3" : undefined} markerEnd={`url(#${markerId})`} />
            {e.label && (
              <text x={(pts[0][0] + pts[pts.length - 1][0]) / 2} y={(pts[0][1] + pts[pts.length - 1][1]) / 2 - 5} textAnchor="middle" fontSize="10" fill="var(--muted-foreground)">
                {e.label}
              </text>
            )}
          </g>
        );
      })}
      {nodes.map((n) => (
        <g key={n.id} transform={`translate(${n.x} ${n.y})`}>
          <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="7" fill="var(--card)" stroke={n.strong ? "var(--foreground)" : "var(--border)"} strokeWidth={n.strong ? 1.4 : 1} />
          <text x="11" y={n.note ? 18 : 26} fontSize="11.5" fontWeight="600" fill="var(--foreground)">
            {n.title}
          </text>
          {n.note && (
            <text x="11" y="32" fontSize="10" fill="var(--muted-foreground)">
              {n.note}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

const STEPS: [string, string, string][] = [
  ["pr", "Pull request", "opened by Ada"],
  ["checks", "Checks", "lint, tests, types"],
  ["preview", "Preview", "deploy per branch"],
  ["review", "Review", "two approvals"],
  ["merge", "Merge", "squash to main"],
  ["canary", "Canary", "5% for 30 min"],
  ["rollout", "Rollout", "100% of regions"],
];

export const WIDE_NODES: FlowNode[] = [
  ...STEPS.map(([id, title, note], i) => ({ id, title, note, x: 2 + i * 172, y: 2, strong: id === "canary" })),
  { id: "rollback", title: "Roll back", note: "error rate over 2%", x: 2 + 5 * 172, y: 114 },
];
export const WIDE_EDGES = [
  ...STEPS.slice(1).map(([id], i) => ({ from: STEPS[i][0], to: id })),
  { from: "canary", to: "rollback", points: [[2 + 5 * 172 + 62, 46], [2 + 5 * 172 + 62, 113]] as [number, number][] },
  { from: "rollback", to: "checks", dashed: true, points: [[2 + 5 * 172, 136], [2 + 172 + 62, 136], [2 + 172 + 62, 47]] as [number, number][] },
];

export const SMALL_NODES: FlowNode[] = [
  { id: "draft", title: "Draft", note: "anyone can edit", x: 2, y: 2 },
  { id: "review", title: "In review", note: "one approval", x: 174, y: 2 },
  { id: "live", title: "Published", note: "read-only", x: 346, y: 2, strong: true },
];
export const SMALL_EDGES = [
  { from: "draft", to: "review" },
  { from: "review", to: "live" },
];
