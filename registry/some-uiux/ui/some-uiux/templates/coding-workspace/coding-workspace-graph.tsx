"use client";

/**
 * Knowledge map: specs, tasks, decisions and code modules with the links between them. Pick a node (click, or
 * arrow keys toward the nearest node and Enter) to light its links and read it in the inspector; search dims what
 * does not match; the legend hides a kind. Specs and tasks open where they live.
 */
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { cn } from "@/lib/some-uiux/utils";
import { EDGES, KIND_TITLE, NODES, type GraphNode, type NodeKind } from "./coding-workspace-data";
import { glyph, ICON, StatusBadge, useWorkspace } from "./coding-workspace-parts";

const W = 1000;
const H = 560;
const KIND_COLOR: Record<NodeKind, string> = {
  spec: "var(--chart-1, oklch(0.585 0.2 277))",
  task: "var(--chart-3, oklch(0.66 0.14 160))",
  decision: "var(--chart-5, oklch(0.62 0.19 20))",
  module: "var(--chart-4, oklch(0.74 0.15 75))",
};
const KINDS: NodeKind[] = ["spec", "task", "decision", "module"];
const REL_BACK = { implements: "implemented by", touches: "touched by", constrains: "constrained by", "depends on": "needed by" } as const;

/** Kind as a shape as well as a colour: square spec, round task, diamond decision, ring module. */
function KindMark({ kind, className }: { kind: NodeKind; className?: string }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className={cn("size-2.5 flex-none", className)} style={{ color: KIND_COLOR[kind] }}>
      {kind === "spec" && <rect x="1" y="1" width="8" height="8" rx="1.5" fill="currentColor" />}
      {kind === "task" && <circle cx="5" cy="5" r="4" fill="currentColor" />}
      {kind === "decision" && <path d="M5 0.5 9.5 5 5 9.5 0.5 5z" fill="currentColor" />}
      {kind === "module" && <circle cx="5" cy="5" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" />}
    </svg>
  );
}

/** The node nearest to `from` in a direction, favouring ones straight ahead. */
function nearest(from: GraphNode, nodes: GraphNode[], key: string): GraphNode | undefined {
  const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[key];
  if (!dir) return undefined;
  let best: GraphNode | undefined;
  let score = Infinity;
  for (const n of nodes) {
    if (n.id === from.id) continue;
    const dx = n.x - from.x;
    const dy = n.y - from.y;
    const ahead = dx * dir[0] + dy * dir[1];
    if (ahead <= 0) continue;
    const side = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
    const s = ahead + side * 2;
    if (s < score) {
      score = s;
      best = n;
    }
  }
  return best;
}

export function GraphScreen() {
  const { tasks, go, openTask, named } = useWorkspace();
  const [selected, setSelected] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string>(NODES[0].id);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState<NodeKind[]>([]);
  const mapRef = useRef<HTMLDivElement>(null);
  const inspectorId = useId();

  const shown = NODES.filter((n) => !hidden.includes(n.kind));
  const shownIds = new Set(shown.map((n) => n.id));
  const edges = EDGES.filter((e) => shownIds.has(e.from) && shownIds.has(e.to));
  const sel = selected && shownIds.has(selected) ? NODES.find((n) => n.id === selected) : undefined;
  const q = query.trim().toLowerCase();
  const matches = (n: GraphNode) => !q || `${n.label} ${n.summary}`.toLowerCase().includes(q);
  const linked = new Set(sel ? edges.filter((e) => e.from === sel.id || e.to === sel.id).flatMap((e) => [e.from, e.to]) : []);
  // The roving tab stop falls back to the first shown node when its node is hidden.
  const stop = shownIds.has(cursor) ? cursor : shown[0]?.id;
  const byId = (id: string) => NODES.find((n) => n.id === id)!;

  const focusNode = (id: string) => requestAnimationFrame(() => mapRef.current?.querySelector<HTMLButtonElement>(`[data-node="${id}"]`)?.focus());
  const pick = (id: string) => {
    setSelected(id);
    setCursor(id);
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, n: GraphNode) => {
    let target: GraphNode | undefined;
    if (e.key === "Home") target = shown[0];
    else if (e.key === "End") target = shown[shown.length - 1];
    else if (e.key === "Escape" && sel) {
      e.preventDefault();
      setSelected(null);
      return;
    } else target = nearest(n, shown, e.key);
    if (!target) return;
    e.preventDefault();
    setCursor(target.id);
    focusNode(target.id);
  };

  // The picked item's links, grouped by how they read from it ("implements", "constrained by", …).
  const groups = new Map<string, GraphNode[]>();
  if (sel)
    for (const e of edges) {
      if (e.from !== sel.id && e.to !== sel.id) continue;
      const rel = e.from === sel.id ? e.rel : REL_BACK[e.rel];
      groups.set(rel, [...(groups.get(rel) ?? []), byId(e.from === sel.id ? e.to : e.from)]);
    }
  const selTask = sel?.kind === "task" ? tasks.find((t) => t.id === sel.ref) : undefined;
  const count = (k: NodeKind) => NODES.filter((n) => n.kind === k).length;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Knowledge map</h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Specs, tasks, decisions and code, and what ties them together. Pick one to follow its links; arrow keys move to the nearest item.</p>
        </div>
        <Input
          size="sm"
          type="search"
          aria-label={named("Search the map")}
          placeholder="Search the map"
          icon={glyph(ICON.search, "size-3.5")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            const first = shown.find(matches);
            if (e.key === "Enter" && q && first) {
              pick(first.id);
              focusNode(first.id);
            }
          }}
          className="w-56 max-sm:w-full"
        />
      </header>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 rounded-2xl border bg-card">
          <div className="overflow-x-auto">
            <div ref={mapRef} role="group" aria-label={named("Knowledge map items")} className="relative mx-auto aspect-[1000/560] min-w-[720px] max-w-[1100px]">
              <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden="true">
                {edges.map((e) => {
                  const a = byId(e.from);
                  const b = byId(e.to);
                  const hot = sel && (e.from === sel.id || e.to === sel.id);
                  return (
                    <line
                      key={`${e.from}-${e.to}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      className={cn("transition-[stroke-opacity,stroke-width] duration-(--su-dur) motion-reduce:transition-none", hot ? "stroke-foreground" : "stroke-border")}
                      strokeWidth={hot ? 1.8 : 1.2}
                      strokeOpacity={sel && !hot ? 0.45 : 1}
                      strokeDasharray={e.rel === "constrains" ? "5 4" : undefined}
                    />
                  );
                })}
              </svg>
              {shown.map((n) => {
                const dim = (q && !matches(n)) || (sel && !linked.has(n.id) && sel.id !== n.id);
                const on = sel?.id === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    data-node={n.id}
                    tabIndex={n.id === stop ? 0 : -1}
                    aria-pressed={on}
                    aria-controls={on ? inspectorId : undefined}
                    aria-label={`${KIND_TITLE[n.kind]}: ${n.label}`}
                    onClick={() => (on ? setSelected(null) : pick(n.id))}
                    onFocus={() => setCursor(n.id)}
                    onKeyDown={(e) => onKey(e, n)}
                    className={cn(
                      "absolute flex max-w-[190px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border bg-background px-2.5 py-1 text-[12px] shadow-sm outline-none transition-[opacity,box-shadow,border-color] duration-(--su-dur) motion-reduce:transition-none",
                      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                      on ? "border-foreground font-medium shadow-md" : "hover:border-foreground/40",
                      dim && "opacity-35",
                    )}
                    style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%` }}
                  >
                    <KindMark kind={n.kind} />
                    <span className="truncate">{n.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-t px-3 py-2.5" role="group" aria-label={named("Show kinds")}>
            {KINDS.map((k) => {
              const on = !hidden.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setHidden((h) => (on ? [...h, k] : h.filter((x) => x !== k)))}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[12px] outline-none transition-colors duration-(--su-dur-fast) focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9",
                    on ? "bg-background text-foreground" : "bg-transparent text-muted-foreground line-through",
                  )}
                >
                  <KindMark kind={k} className={on ? undefined : "opacity-40"} />
                  {KIND_TITLE[k]}s <span className="tabular-nums text-muted-foreground">{count(k)}</span>
                </button>
              );
            })}
            <span className="ml-auto flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <svg viewBox="0 0 24 4" className="h-1 w-6" aria-hidden="true">
                <line x1="0" y1="2" x2="24" y2="2" className="stroke-current" strokeWidth="1.5" strokeDasharray="5 4" />
              </svg>
              constrains
            </span>
          </div>
        </div>

        <aside id={inspectorId} aria-label={named("Inspector")} className="min-w-0 rounded-2xl border bg-card p-4">
          {sel ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-2.5">
                <span className="mt-1 grid size-7 flex-none place-items-center rounded-lg bg-muted">
                  <KindMark kind={sel.kind} className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-semibold leading-snug tracking-tight">{sel.label}</h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                    {KIND_TITLE[sel.kind]}
                    {selTask && <StatusBadge task={selTask} />}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Close inspector"
                  icon={glyph(ICON.close)}
                  onClick={() => {
                    setSelected(null);
                    focusNode(sel.id);
                  }}
                />
              </div>
              <p className="text-[13px] leading-relaxed">{sel.summary}</p>
              <dl className="flex flex-col gap-3 border-t pt-3">
                {[...groups].map(([rel, nodes]) => (
                  <div key={rel}>
                    <dt className="text-[12px] text-muted-foreground first-letter:uppercase">{rel}</dt>
                    {nodes.map((node) => (
                      <dd key={node.id} className="mt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            pick(node.id);
                            focusNode(node.id);
                          }}
                          className="-mx-1 flex max-w-full cursor-pointer items-center gap-2 rounded-md px-1 py-0.5 text-left text-[13px] font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <KindMark kind={node.kind} />
                          <span className="truncate">{node.label}</span>
                        </button>
                      </dd>
                    ))}
                  </div>
                ))}
              </dl>
              {(sel.kind === "spec" || sel.kind === "task") && sel.ref && (
                <Button variant="secondary" size="sm" iconRight={glyph(ICON.arrow, "size-3.5")} onClick={() => (sel.kind === "spec" ? go("specs", { spec: sel.ref }) : openTask(sel.ref!))} className="w-full">
                  {sel.kind === "spec" ? "Read the spec" : "Open the task"}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex h-full min-h-40 flex-col items-center justify-center text-center">
              <span className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground">{glyph(ICON.graph)}</span>
              <p className="mt-2 text-[13px] font-medium">Nothing picked</p>
              <p className="mt-0.5 max-w-[26ch] text-[12.5px] text-muted-foreground">Pick an item on the map to read it and follow its links.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
