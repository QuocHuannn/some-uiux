"use client";
/** @registry name="flow-graph" type="ui" title="Flow Graph" description="An agent's steps as a small graph in the thread: nodes on a grid with their state, arrows between them, the step running now pulsing, arrow keys to move between steps, and a full-size view to zoom and pan." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/flow-graph.tsx and flow-expand.tsx @ec26e44.

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";

export type FlowNodeState = "done" | "active" | "pending" | "failed" | "skipped";

export interface FlowNode {
  id: string;
  label: string;
  /** Grid position, from 0. Columns run left to right in time; rows stack parallel steps. */
  column: number;
  row: number;
  state: FlowNodeState;
  /** Small text under the label: "1.4s", "3 files". */
  meta?: string;
  /** Shown in the panel under the graph when the node is selected. */
  detail?: ReactNode;
}

export interface FlowEdge {
  from: string;
  to: string;
  /** A word on the arrow: "yes", "retry". */
  label?: string;
}

export interface FlowGraphProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  title?: ReactNode;
  /** Show only the first n nodes (in the order given), for a graph that grows as the run goes. */
  visibleCount?: number;
  /** The selected node. Controlled. */
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** Adds the Expand button and the full-size view. Default true. */
  expandable?: boolean;
  className?: string;
}

export const FLOW_STATE_LABEL: Record<FlowNodeState, string> = { done: "Done", active: "Running", pending: "Not started", failed: "Failed", skipped: "Skipped" };

const ROW_H = 68;
const NODE_W = 144;
/** Space between columns: wider when a forward arrow carries a label, so the label sits clear of both nodes. */
const GAP = 32;
const GAP_LABELLED = 68;
const NODE_H = 44;
const PAD = 8;
const MIN_SCALE = 0.3;
const MAX_SCALE = 3;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The SVG path of an edge between two grid nodes: forward edges curve right, same-column edges drop down, edges back in time loop underneath. */
export function edgePath(a: Pick<FlowNode, "column" | "row">, b: Pick<FlowNode, "column" | "row">, colW = NODE_W + GAP): { d: string; mid: { x: number; y: number } } {
  const ax = PAD + a.column * colW;
  const ay = PAD + a.row * ROW_H;
  const bx = PAD + b.column * colW;
  const by = PAD + b.row * ROW_H;
  if (b.column > a.column) {
    const x1 = ax + NODE_W;
    const y1 = ay + NODE_H / 2;
    const x2 = bx - 2;
    const y2 = by + NODE_H / 2;
    const mx = (x1 + x2) / 2;
    return { d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`, mid: { x: mx, y: (y1 + y2) / 2 } };
  }
  if (b.column === a.column) {
    const down = b.row > a.row;
    const x = ax + NODE_W / 2;
    const y1 = down ? ay + NODE_H : ay;
    const y2 = down ? by - 2 : by + NODE_H + 2;
    return { d: `M ${x} ${y1} L ${x} ${y2}`, mid: { x, y: (y1 + y2) / 2 } };
  }
  const x1 = ax + NODE_W / 2;
  const x2 = bx + NODE_W / 2;
  const y1 = ay + NODE_H;
  const y2 = by + NODE_H + 2;
  const low = Math.max(y1, y2) + 18;
  return { d: `M ${x1} ${y1} C ${x1} ${low}, ${x2} ${low}, ${x2} ${y2}`, mid: { x: (x1 + x2) / 2, y: low - 4 } };
}

function graphSize(nodes: FlowNode[], edges: FlowEdge[]) {
  const cols = Math.max(0, ...nodes.map((n) => n.column)) + 1;
  const rows = Math.max(0, ...nodes.map((n) => n.row)) + 1;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const loops = edges.some((e) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    return a && b && b.column < a.column;
  });
  const labelled = edges.some((e) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    return e.label && a && b && b.column > a.column;
  });
  const colW = NODE_W + (labelled ? GAP_LABELLED : GAP);
  return { colW, width: PAD * 2 + (cols - 1) * colW + NODE_W, height: PAD * 2 + (rows - 1) * ROW_H + NODE_H + (loops ? 26 : 0) };
}

/** The node to move to with an arrow key: the nearest one in that direction, preferring the same row or column. */
export function neighbour(nodes: Pick<FlowNode, "id" | "column" | "row">[], from: Pick<FlowNode, "column" | "row">, key: string): string | undefined {
  const dir = key === "ArrowRight" ? [1, 0] : key === "ArrowLeft" ? [-1, 0] : key === "ArrowDown" ? [0, 1] : key === "ArrowUp" ? [0, -1] : null;
  if (!dir) return undefined;
  const [dx, dy] = dir as [number, number];
  let best: { id: string; score: number } | undefined;
  for (const n of nodes) {
    const c = n.column - from.column;
    const r = n.row - from.row;
    const along = dx ? c * dx : r * dy;
    if (along <= 0) continue;
    const across = Math.abs(dx ? r : c);
    const score = along * 10 + across;
    if (!best || score < best.score) best = { id: n.id, score };
  }
  return best?.id;
}

function StateGlyph({ state }: { state: FlowNodeState }) {
  const c = "size-3.5 shrink-0";
  if (state === "done")
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn(c, "text-emerald-600 dark:text-emerald-400")}>
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    );
  if (state === "active")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className={cn(c, "text-sky-600 dark:text-sky-400")}>
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
        <circle cx="8" cy="8" r="3" fill="currentColor" />
      </svg>
    );
  if (state === "failed")
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className={cn(c, "text-red-600 dark:text-red-400")}>
        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
      </svg>
    );
  if (state === "skipped")
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className={cn(c, "text-muted-foreground")}>
        <path d="M3 8h4M9 8h4M10.5 5.5L13 8l-2.5 2.5" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={cn(c, "text-muted-foreground")}>
      <circle cx="8" cy="8" r="5.5" strokeDasharray="2.2 2" />
    </svg>
  );
}

const NODE_TONE: Record<FlowNodeState, string> = {
  done: "border-border bg-card text-foreground",
  active: "border-sky-500/55 bg-sky-500/[0.08] text-foreground dark:border-sky-400/50",
  pending: "border-dashed border-foreground/25 bg-card text-muted-foreground",
  failed: "border-red-500/55 bg-red-500/[0.07] text-foreground dark:border-red-400/50",
  skipped: "border-dashed border-foreground/20 bg-muted/40 text-muted-foreground",
};

function Canvas({
  nodes,
  edges,
  shown,
  selected,
  onPick,
  focusId,
  setFocusId,
  uid,
  label,
}: {
  nodes: FlowNode[];
  edges: FlowEdge[];
  shown: FlowNode[];
  selected: string | null;
  onPick: (id: string) => void;
  focusId: string | undefined;
  setFocusId: (id: string) => void;
  uid: string;
  label: string;
}) {
  const { width, height, colW } = graphSize(nodes, edges);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const shownIds = new Set(shown.map((n) => n.id));
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const marker = `${uid}-arrow`;
  const markerDim = `${uid}-arrow-dim`;

  // The roving Tab stop: the remembered node while it is shown, else the first shown node, so the graph always keeps one.
  const roving = focusId && shown.some((n) => n.id === focusId) ? focusId : shown[0]?.id;

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, n: FlowNode) => {
    let next: string | undefined;
    if (e.key === "Home") next = shown[0]?.id;
    else if (e.key === "End") next = shown[shown.length - 1]?.id;
    else next = neighbour(shown, n, e.key);
    if (!next) return;
    e.preventDefault();
    e.stopPropagation();
    setFocusId(next);
    refs.current.get(next)?.focus();
  };

  return (
    <div role="group" aria-label={label} className="relative" style={{ width, height, minWidth: width }}>
      <svg aria-hidden="true" width={width} height={height} className="absolute inset-0 overflow-visible">
        <defs>
          <marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0.5 L8 4 L0 7.5 z" className="fill-foreground/45" />
          </marker>
          <marker id={markerDim} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0.5 L8 4 L0 7.5 z" className="fill-foreground/15" />
          </marker>
        </defs>
        {edges.map((e) => {
          const a = byId.get(e.from);
          const b = byId.get(e.to);
          if (!a || !b) return null;
          const live = shownIds.has(a.id) && shownIds.has(b.id);
          const { d } = edgePath(a, b, colW);
          return <path key={`${e.from}-${e.to}`} d={d} fill="none" strokeWidth="1.5" markerEnd={`url(#${live ? marker : markerDim})`} className={cn("transition-opacity duration-500 motion-reduce:transition-none", live ? "stroke-foreground/40" : "stroke-foreground/12", live && b.state === "pending" && "[stroke-dasharray:4_4]")} />;
        })}
      </svg>
      {edges.map((e) => {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b || !e.label || !shownIds.has(a.id) || !shownIds.has(b.id)) return null;
        const { mid } = edgePath(a, b, colW);
        return (
          <span key={`${e.from}-${e.to}-l`} aria-hidden="true" className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-card px-1 text-[11px] leading-4 whitespace-nowrap text-muted-foreground" style={{ left: mid.x, top: mid.y }}>
            {e.label}
          </span>
        );
      })}
      {shown.map((n) => {
        const isSel = selected === n.id;
        const into = edges.filter((e) => e.to === n.id && shownIds.has(e.from)).map((e) => `${byId.get(e.from)?.label ?? e.from}${e.label ? ` (${e.label})` : ""}`);
        return (
          <button
            key={n.id}
            ref={(el) => {
              if (el) refs.current.set(n.id, el);
              else refs.current.delete(n.id);
            }}
            type="button"
            data-state={n.state}
            tabIndex={roving === n.id ? 0 : -1}
            aria-pressed={isSel}
            aria-label={`${n.label}, ${FLOW_STATE_LABEL[n.state]}${n.meta && n.meta !== FLOW_STATE_LABEL[n.state] ? `, ${n.meta}` : ""}${into.length ? `, after ${into.join(" and ")}` : ""}`}
            onFocus={() => setFocusId(n.id)}
            onClick={() => onPick(n.id)}
            onKeyDown={(e) => onKey(e, n)}
            className={cn(
              "absolute flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 text-left shadow-[0_1px_2px_rgb(0_0_0/0.04)] outline-none transition-[background-color,border-color,box-shadow] duration-(--su-dur-fast)",
              "animate-[su-flow-in_320ms_var(--su-ease-out,ease-out)_both] motion-reduce:animate-none",
              "hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
              NODE_TONE[n.state],
              isSel && "ring-2 ring-foreground/70 ring-offset-1 ring-offset-card",
            )}
            style={{ left: PAD + n.column * colW, top: PAD + n.row * ROW_H, width: NODE_W, height: NODE_H }}
          >
            {n.state === "active" ? <span aria-hidden="true" className="pointer-events-none absolute -inset-px rounded-xl border border-sky-500/60 animate-[su-flow-ping_1.8s_var(--su-ease-out,ease-out)_infinite] motion-reduce:hidden dark:border-sky-400/60" /> : null}
            <StateGlyph state={n.state} />
            <span className="flex min-w-0 flex-col">
              <span className={cn("truncate text-[12.5px] leading-4 font-medium", n.state === "skipped" && "line-through decoration-foreground/30")}>{n.label}</span>
              {n.meta ? <span className="truncate text-[11px] leading-4 text-muted-foreground tabular-nums">{n.meta}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** The full-size view: the same graph in a dialog with zoom (buttons, wheel, + and −) and pan (drag, arrow keys). */
function ZoomView({ children, width, height }: { children: ReactNode; width: number; height: number }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ x: 0, y: 0, s: 1 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; id: number } | null>(null);

  const fit = useCallback(() => {
    const v = viewport.current;
    if (!v) return;
    const s = clamp(Math.min((v.clientWidth - 32) / width, (v.clientHeight - 32) / height, 1.6), MIN_SCALE, MAX_SCALE);
    setT({ s, x: (v.clientWidth - width * s) / 2, y: (v.clientHeight - height * s) / 2 });
  }, [width, height]);

  // Fit once the dialog has laid out (it opens in the same commit), and again if the viewport changes size before the
  // person has moved the view themselves.
  const moved = useRef(false);
  useEffect(() => {
    const v = viewport.current;
    if (!v) return;
    const ro = new ResizeObserver(() => {
      if (!moved.current && v.clientWidth > 0) fit();
    });
    ro.observe(v);
    return () => ro.disconnect();
  }, [fit]);

  const zoom = useCallback((f: number, cx?: number, cy?: number) => {
    moved.current = true;
    const v = viewport.current;
    setT((c) => {
      const s = clamp(c.s * f, MIN_SCALE, MAX_SCALE);
      const px = cx ?? (v?.clientWidth ?? 0) / 2;
      const py = cy ?? (v?.clientHeight ?? 0) / 2;
      const r = s / c.s;
      return { s, x: px - (px - c.x) * r, y: py - (py - c.y) * r };
    });
  }, []);

  useEffect(() => {
    const v = viewport.current;
    if (!v) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const box = v.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - box.left, e.clientY - box.top);
    };
    v.addEventListener("wheel", onWheel, { passive: false });
    return () => v.removeEventListener("wheel", onWheel);
  }, [zoom]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    moved.current = true;
    drag.current = { x: e.clientX, y: e.clientY, ox: t.x, oy: t.y, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    setT((c) => ({ ...c, x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
  };
  const endDrag = () => {
    drag.current = null;
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = 40;
    if (e.key.startsWith("Arrow")) moved.current = true;
    if (e.key === "+" || e.key === "=") zoom(1.2);
    else if (e.key === "-" || e.key === "_") zoom(1 / 1.2);
    else if (e.key === "0") fit();
    else if (e.key === "ArrowLeft") setT((c) => ({ ...c, x: c.x + step }));
    else if (e.key === "ArrowRight") setT((c) => ({ ...c, x: c.x - step }));
    else if (e.key === "ArrowUp") setT((c) => ({ ...c, y: c.y + step }));
    else if (e.key === "ArrowDown") setT((c) => ({ ...c, y: c.y - step }));
    else return;
    e.preventDefault();
  };

  return (
    <div className="grid gap-2">
      <div
        ref={viewport}
        tabIndex={0}
        role="region"
        aria-label="Diagram view. Drag or use arrow keys to pan, plus and minus to zoom, 0 to fit."
        onKeyDown={onKey}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="relative h-[min(60dvh,520px)] cursor-grab touch-none overflow-hidden rounded-xl border bg-[radial-gradient(circle,color-mix(in_srgb,var(--foreground)_10%,transparent)_1px,transparent_1px)] [background-size:16px_16px] outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:cursor-grabbing"
      >
        <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})` }}>
          {children}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-muted-foreground tabular-nums" aria-live="polite">
          {Math.round(t.s * 100)}%
        </span>
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="sm" icon={<Icon d="M3.5 8h9" />} aria-label="Zoom out" onClick={() => zoom(1 / 1.2)} disabled={t.s <= MIN_SCALE + 0.001} />
          <Button variant="secondary" size="sm" icon={<Icon d="M8 3.5v9M3.5 8h9" />} aria-label="Zoom in" onClick={() => zoom(1.2)} disabled={t.s >= MAX_SCALE - 0.001} />
          <Button variant="secondary" size="sm" onClick={fit}>
            Fit
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * A step graph for a run, small enough for a chat reply. Nodes sit on a grid (column = order, row = parallel
 * branch), each with a glyph and word for its state; the running one pulses. Nodes are buttons: arrow keys move
 * between them by position, Enter selects and shows the step's detail underneath. Expand opens the same graph in a
 * dialog to zoom and pan. Wide graphs scroll inside their own frame, never the page.
 */
export function FlowGraph({ nodes, edges, title, visibleCount, selectedId, defaultSelectedId = null, onSelect, expandable = true, className }: FlowGraphProps) {
  const uid = useId().replace(/:/g, "");
  const [ownSel, setOwnSel] = useState<string | null>(defaultSelectedId);
  const [focusId, setFocusId] = useState<string | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const sel = selectedId === undefined ? ownSel : selectedId;
  const shown = visibleCount === undefined ? nodes : nodes.slice(0, Math.max(0, visibleCount));
  const node = shown.find((n) => n.id === sel);
  const { width, height } = graphSize(nodes, edges);
  const counts = shown.reduce<Record<FlowNodeState, number>>((m, n) => ({ ...m, [n.state]: m[n.state] + 1 }), { done: 0, active: 0, pending: 0, failed: 0, skipped: 0 });
  const label = typeof title === "string" ? title : "Run steps";

  const pick = (id: string) => {
    const next = sel === id ? null : id;
    if (selectedId === undefined) setOwnSel(next);
    onSelect?.(next);
  };

  const canvas = (prefix: string) => <Canvas nodes={nodes} edges={edges} shown={shown} selected={sel ?? null} onPick={pick} focusId={focusId} setFocusId={setFocusId} uid={`${uid}${prefix}`} label={label} />;
  const detail = (
    <>
      {node ? (
        <div className="flex flex-col gap-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <StateGlyph state={node.state} />
            <span className="font-medium text-foreground">{node.label}</span>
            <span className="text-muted-foreground">
              {FLOW_STATE_LABEL[node.state]}
              {node.meta && node.meta !== FLOW_STATE_LABEL[node.state] ? ` · ${node.meta}` : ""}
            </span>
          </p>
          {node.detail ? <div className="pl-[22px] leading-relaxed text-foreground/85">{node.detail}</div> : null}
        </div>
      ) : (
        "Select a step to see what happened in it."
      )}
    </>
  );
  const legend = (Object.keys(counts) as FlowNodeState[]).filter((s) => counts[s] > 0);

  return (
    <section data-slot="flow-graph" aria-labelledby={`${uid}-t`} className={cn("w-full max-w-xl overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <header className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2">
        <div className="min-w-0">
          <h3 id={`${uid}-t`} className="truncate text-[14px] leading-snug font-semibold tracking-tight">
            {title ?? "Run steps"}
          </h3>
          <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted-foreground tabular-nums">
            {legend.map((s) => (
              <span key={s} className="flex items-center gap-1">
                <StateGlyph state={s} />
                {counts[s]} {FLOW_STATE_LABEL[s].toLowerCase()}
              </span>
            ))}
          </p>
        </div>
        {expandable ? (
          <Button variant="ghost" size="sm" className="shrink-0" icon={<Icon d="M9.5 3H13v3.5M6.5 13H3V9.5M13 3L9 7M3 13l4-4" />} onClick={() => setOpen(true)} aria-haspopup="dialog">
            Expand
          </Button>
        ) : null}
      </header>
      <div className="su-scroll su-scroll-fade-x overflow-x-auto overscroll-x-contain px-2 pt-1 pb-3">{canvas("i")}</div>
      <div role="status" aria-live="polite" className={cn("border-t px-4 py-2.5 text-[12.5px]", !node && "text-muted-foreground")}>
        {detail}
      </div>
      {expandable ? (
        <Dialog open={open} onOpenChange={setOpen} size="lg" title={title ?? "Run steps"} description="Drag to move around, scroll or use the buttons to zoom." className="sm:max-w-[min(64rem,calc(100vw-3rem))]">
          {open ? (
            <ZoomView width={width} height={height}>
              {canvas("d")}
            </ZoomView>
          ) : null}
          <div className={cn("mt-3 rounded-xl bg-muted/50 px-3 py-2.5 text-[12.5px]", !node && "text-muted-foreground")}>{detail}</div>
        </Dialog>
      ) : null}
    </section>
  );
}

export default FlowGraph;
