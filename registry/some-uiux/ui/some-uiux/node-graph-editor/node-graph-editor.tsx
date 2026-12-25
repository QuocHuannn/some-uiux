"use client";
/** @registry name="node-graph-editor" type="ui" title="Node graph editor" description="A node graph for wiring AI pipelines: nodes carry parameter widgets and typed ports, wires take the colour of their type and refuse the wrong ones, and Run shows each node working, cached, failed or skipped, with a preview inside it." */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { CanvasGrid, ZoomControls, trackPointer, useElementSize, usePanZoom } from "../canvas-kit/use-canvas";
import { boundsOf, clampK, fitView, wirePath, zoomAt, type View } from "../canvas-kit/viewport";
import { PreviewBox, WidgetField } from "./node-widgets";
import {
  DEFAULT_PORT_TYPES,
  EMPTY_GRAPH,
  FOOT_H,
  HEAD_H,
  NODE_W,
  PORT_PAD,
  PREVIEW_H,
  ROW_H,
  STATE_TEXT,
  cacheKey,
  connectProblem,
  defaultCompatible,
  defaultParams,
  descendants,
  nodeHeight,
  portPos,
  portRows,
  topoOrder,
  widgetHeight,
  type Graph,
  type GraphEdge,
  type GraphNode,
  type Job,
  type NodeRun,
  type NodeTypeDef,
  type Outputs,
  type Params,
  type PreviewData,
  type RunState,
} from "./graph-utils";

export * from "./graph-utils";

export interface NodeGraphEditorProps {
  /** The registry: { type, title, inputs, outputs, widgets, preview, simulate }. */
  nodeTypes: NodeTypeDef[];
  value?: Graph;
  defaultValue?: Graph;
  /** After each edit: a drag reports once, when it ends; a widget reports as you change it. */
  onChange?: (graph: Graph) => void;
  /** Does the work of one node. Return { [port]: { value, preview? } }; throw to fail the node. Default: each type's simulate. */
  run?: (job: Job) => Promise<Outputs | void> | Outputs | void;
  /** Port type → text colour class. */
  portTypes?: Record<string, string>;
  /** Which output type may feed which input type. Default: the same type, or ANY. */
  compatible?: (from: string, to: string) => boolean;
  /** View and run only. */
  readOnly?: boolean;
  /** Below this container width the canvas is view and run, with parameters in a bottom sheet. Default 640. */
  mobileBelow?: number;
  onRunStateChange?: (nodeId: string, state: RunState, run: NodeRun) => void;
  label?: string;
  className?: string;
}

const STATE_ICON: Partial<Record<RunState, string>> = { done: "M3.5 8.5l3 3 6-7", cached: "M8 3v5l3 2M13.5 8A5.5 5.5 0 1 1 8 2.5", error: "M4.5 4.5l7 7M11.5 4.5l-7 7", skipped: "M4 8h8" };

const KEYFRAMES = `
@keyframes su-ng-flow { to { stroke-dashoffset: -14; } }
@media (prefers-reduced-motion: reduce) { [data-su-ng-flow] { animation: none !important; } }
`;

const Spin = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-3 animate-spin motion-reduce:animate-none">
    <circle cx="8" cy="8" r="6" strokeOpacity=".25" />
    <path d="M14 8a6 6 0 0 0-6-6" />
  </svg>
);
const Play = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" />
  </svg>
);

/** A node graph for wiring typed pipelines, with parameter widgets, wire rules and a run that shows each node's state. Give the root a height. */
export function NodeGraphEditor({ nodeTypes, value, defaultValue, onChange, run, portTypes, compatible = defaultCompatible, readOnly = false, mobileBelow = 640, onRunStateChange, label = "Node graph", className }: NodeGraphEditorProps) {
  const types = useMemo(() => new Map(nodeTypes.map((t) => [t.type, t])), [nodeTypes]);
  const colours = useMemo(() => ({ ...DEFAULT_PORT_TYPES, ...portTypes }), [portTypes]);
  const tone = (t: string) => colours[t] ?? "text-muted-foreground";

  const [own, setOwn] = useState<Graph>(defaultValue ?? EMPTY_GRAPH);
  const graph = value ?? own;
  // Once the start view is set, or somebody edits: a graph that comes after mount is still framed.
  const fitted = useRef(false);
  const commit = useCallback(
    (next: Graph) => {
      fitted.current = true;
      if (value === undefined) setOwn(next);
      onChange?.(next);
    },
    [value, onChange],
  );

  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const rootSize = useElementSize(root);
  const size = useElementSize(surface);
  const mobile = rootSize.w > 0 && rootSize.w < mobileBelow;
  const locked = readOnly;
  const [view, setViewState] = useState<View>({ x: 0, y: 0, k: 1 });
  // What a drag, a wire and a run in progress read: written in the commit, so no event can act on an older graph.
  const graphRef = useRef(graph);
  const viewRef = useRef(view);
  const cbRef = useRef({ onRunStateChange, run });
  useLayoutEffect(() => {
    graphRef.current = graph;
    viewRef.current = view;
    cbRef.current = { onRunStateChange, run };
  });
  const setView = useCallback((fn: (v: View) => View) => setViewState((v) => fn(v)), []);
  const pz = usePanZoom(surface, { view, setView });

  const [live, setLive] = useState<{ id: string; x: number; y: number } | null>(null);
  const [sel, setSel] = useState<{ kind: "node" | "wire"; id: string } | null>(null);
  const [draft, setDraft] = useState<{ node: string; port: string; x: number; y: number; target?: { node: string; port: string }; problem?: string | null } | null>(null);
  const [pending, setPending] = useState<{ node: string; port: string } | null>(null);
  const [note, setNote] = useState("");
  const [sheetNode, setSheetNode] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((m: string, quiet = false) => {
    setStatus(m);
    if (quiet) return;
    setNote(m);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3200);
  }, []);

  const nodes = useMemo(() => graph.nodes.map((n) => (live && live.id === n.id ? { ...n, x: live.x, y: live.y } : n)), [graph.nodes, live]);
  const at = useCallback((id: string) => nodes.find((n) => n.id === id), [nodes]);
  const typeOf = (n: GraphNode) => types.get(n.type);

  // ── View ──
  const fit = useCallback(() => {
    if (!size.w) return;
    const rects = graph.nodes.flatMap((n) => {
      const t = types.get(n.type);
      return t ? [{ x: n.x, y: n.y, w: NODE_W, h: nodeHeight(t) }] : [];
    });
    setViewState(fitView(boundsOf(rects), { w: size.w, h: size.h }, 24, 1));
  }, [size.w, size.h, graph.nodes, types]);
  useEffect(() => {
    if (size.w && graph.nodes.length && !fitted.current) {
      fitted.current = true;
      fit();
    }
  }, [size.w, graph.nodes.length, fit]);
  const zoomTo = (k: number) => setView((v) => zoomAt(v, k, size.w / 2, size.h / 2));
  const toWorld = (cx: number, cy: number) => {
    const r = surface.current?.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (cx - (r?.left ?? 0) - v.x) / v.k, y: (cy - (r?.top ?? 0) - v.y) / v.k };
  };

  // ── Running ──
  const [runs, setRuns] = useState<Record<string, NodeRun>>({});
  const [phase, setPhase] = useState<"idle" | "running" | "finished" | "stopped">("idle");
  const [counts, setCounts] = useState({ done: 0, cached: 0, error: 0, skipped: 0 });
  const cache = useRef(new Map<string, { key: string; outputs: Outputs }>());
  const abort = useRef<AbortController | null>(null);

  const setRun = useCallback((id: string, r: NodeRun) => {
    setRuns((all) => ({ ...all, [id]: r }));
    cbRef.current.onRunStateChange?.(id, r.state, r);
  }, []);

  const stop = () => abort.current?.abort();
  const runAll = async () => {
    if (abort.current) return;
    const g = graphRef.current;
    const ctl = new AbortController();
    abort.current = ctl;
    setPhase("running");
    setSel(null);
    const order = topoOrder(g);
    const tally = { done: 0, cached: 0, error: 0, skipped: 0 };
    setCounts(tally);
    const outs = new Map<string, Outputs>();
    const failed = new Set<string>();
    for (const id of order) setRun(id, { state: "queued" });
    try {
      for (const id of order) {
        if (ctl.signal.aborted) break;
        const node = g.nodes.find((n) => n.id === id)!;
        const t = types.get(node.type);
        const incoming = g.edges.filter((e) => e.to === id);
        if (!t || incoming.some((e) => failed.has(e.from))) {
          failed.add(id);
          tally.skipped++;
          setRun(id, { state: "skipped" });
          setCounts({ ...tally });
          continue;
        }
        const inputs: Record<string, unknown> = {};
        for (const e of incoming) inputs[e.toPort] = outs.get(e.from)?.[e.fromPort]?.value;
        const key = cacheKey(node.type, node.params, inputs);
        const hit = cache.current.get(id);
        if (hit && hit.key === key) {
          outs.set(id, hit.outputs);
          tally.cached++;
          setRun(id, { state: "cached", outputs: hit.outputs });
          setCounts({ ...tally });
          continue;
        }
        setRun(id, { state: "running", progress: 0 });
        const job: Job = { node, inputs, params: node.params, signal: ctl.signal, progress: (p) => setRuns((all) => (all[id]?.state === "running" ? { ...all, [id]: { state: "running", progress: Math.min(1, Math.max(0, p)) } } : all)) };
        try {
          const exec = cbRef.current.run ?? t.simulate ?? simulateDefault(t);
          const result = await race(Promise.resolve(exec(job)), ctl.signal, t.duration ?? 700, job, !cbRef.current.run);
          const outputs = result ?? {};
          outs.set(id, outputs);
          cache.current.set(id, { key, outputs });
          tally.done++;
          setRun(id, { state: "done", outputs });
        } catch (err) {
          if (ctl.signal.aborted) break;
          failed.add(id);
          tally.error++;
          setRun(id, { state: "error", message: (err as Error).message || "Failed" });
        }
        setCounts({ ...tally });
      }
    } finally {
      const aborted = ctl.signal.aborted;
      if (aborted) setRuns((all) => Object.fromEntries(Object.entries(all).map(([k, r]) => [k, r.state === "queued" || r.state === "running" ? { state: "idle" as const } : r])));
      abort.current = null;
      setPhase(aborted ? "stopped" : "finished");
      setStatus(aborted ? "Run stopped." : `run: ${tally.done} done, ${tally.cached} cached, ${tally.error} error, ${tally.skipped} skipped`);
    }
  };
  useEffect(() => () => abort.current?.abort(), []);
  const running = phase === "running";

  /** A change makes the node and what follows it stale: they show Ready again. */
  const invalidate = (id: string) => {
    const gone = new Set([id, ...descendants(graphRef.current, id)]);
    setRuns((all) => Object.fromEntries(Object.entries(all).filter(([k]) => !gone.has(k))));
  };

  // ── Editing ──
  const setParam = (n: GraphNode, key: string, v: Params[string]) => {
    commit({ ...graph, nodes: graph.nodes.map((m) => (m.id === n.id ? { ...m, params: { ...m.params, [key]: v } } : m)) });
    invalidate(n.id);
  };
  const connect = (from: string, fromPort: string, to: string, toPort: string) => {
    const problem = connectProblem(graph, types, from, fromPort, to, toPort, compatible);
    if (problem) {
      say(problem);
      return false;
    }
    // One input takes one wire: connecting to a wired input moves the wire.
    const kept = graph.edges.filter((e) => !(e.to === to && e.toPort === toPort));
    const edge: GraphEdge = { id: `e-${from}.${fromPort}-${to}.${toPort}`, from, fromPort, to, toPort };
    commit({ ...graph, edges: [...kept, edge] });
    invalidate(to);
    say(`Connected ${at(from)?.title ?? title(from)} to ${at(to)?.title ?? title(to)}.`);
    return true;
  };
  const title = (id: string) => {
    const n = graph.nodes.find((m) => m.id === id);
    return n ? (n.title ?? types.get(n.type)?.title ?? n.type) : id;
  };
  const addNode = (type: string) => {
    const t = types.get(type);
    if (!t || locked) return;
    const c = toWorld((surface.current?.getBoundingClientRect().left ?? 0) + size.w / 2, (surface.current?.getBoundingClientRect().top ?? 0) + size.h / 2);
    let id = `${type}-${graph.nodes.filter((n) => n.type === type).length + 1}`;
    while (graph.nodes.some((n) => n.id === id)) id += "x";
    const node: GraphNode = { id, type, x: Math.round(c.x - NODE_W / 2), y: Math.round(c.y - nodeHeight(t) / 2), params: defaultParams(t) };
    commit({ ...graph, nodes: [...graph.nodes, node] });
    setSel({ kind: "node", id });
    say(`Added ${t.title}.`);
  };
  const remove = () => {
    if (!sel || locked) return;
    if (sel.kind === "wire") commit({ ...graph, edges: graph.edges.filter((e) => e.id !== sel.id) });
    else {
      commit({ nodes: graph.nodes.filter((n) => n.id !== sel.id), edges: graph.edges.filter((e) => e.from !== sel.id && e.to !== sel.id) });
      invalidate(sel.id);
    }
    say(sel.kind === "wire" ? "Wire removed." : "Node removed.");
    setSel(null);
  };

  /** Stops following the pointer; an editor that goes away mid-drag changes nothing. */
  const untrack = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => untrack.current?.(), []);

  const startWire = (e: ReactPointerEvent, n: GraphNode, port: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (locked || running) return;
    surface.current?.focus({ preventScroll: true });
    const w0 = toWorld(e.clientX, e.clientY);
    setDraft({ node: n.id, port, x: w0.x, y: w0.y });
    const hit = (cx: number, cy: number) => {
      const el = document.elementsFromPoint(cx, cy).find((x) => (x as HTMLElement).dataset?.portSide === "in") as HTMLElement | undefined;
      return el ? { node: el.dataset.nodeId!, port: el.dataset.portId! } : undefined;
    };
    untrack.current = trackPointer(
      e,
      (cx, cy) => {
        const w = toWorld(cx, cy);
        const target = hit(cx, cy);
        setDraft({ node: n.id, port, x: w.x, y: w.y, target, problem: target ? connectProblem(graphRef.current, types, n.id, port, target.node, target.port, compatible) : undefined });
      },
      (cx, cy, _ev, cancelled) => {
        const target = cancelled ? undefined : hit(cx, cy);
        setDraft(null);
        if (target) connect(n.id, port, target.node, target.port);
      },
    );
  };

  const dragNode = (e: ReactPointerEvent, n: GraphNode) => {
    if (e.button > 0) return;
    e.stopPropagation();
    surface.current?.focus({ preventScroll: true });
    setSel({ kind: "node", id: n.id });
    if (locked) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    untrack.current = trackPointer(
      e,
      (cx, cy) => {
        if (!moved && Math.hypot(cx - sx, cy - sy) < 4) return;
        moved = true;
        const k = viewRef.current.k;
        setLive({ id: n.id, x: n.x + (cx - sx) / k, y: n.y + (cy - sy) / k });
      },
      (cx, cy, _ev, cancelled) => {
        if (moved && !cancelled) {
          const k = viewRef.current.k;
          commit({ ...graphRef.current, nodes: graphRef.current.nodes.map((m) => (m.id === n.id ? { ...m, x: Math.round(n.x + (cx - sx) / k), y: Math.round(n.y + (cy - sy) / k) } : m)) });
        }
        setLive(null);
      },
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if ((e.key === "Delete" || e.key === "Backspace") && sel) {
      e.preventDefault();
      remove();
    } else if (e.key === "+" || e.key === "=") zoomTo(clampK(view.k * 1.2));
    else if (e.key === "-" || e.key === "_") zoomTo(clampK(view.k / 1.2));
    else if (e.key === "0") fit();
    else if (e.key === "Escape") {
      setPending(null);
      setSel(null);
    }
  };

  // ── Geometry ──
  const wires = graph.edges.flatMap((e) => {
    const a = at(e.from);
    const b = at(e.to);
    const ta = a && typeOf(a);
    const tb = b && typeOf(b);
    if (!a || !b || !ta || !tb) return [];
    const oi = ta.outputs?.findIndex((p) => p.id === e.fromPort) ?? -1;
    const ii = tb.inputs?.findIndex((p) => p.id === e.toPort) ?? -1;
    if (oi < 0 || ii < 0) return [];
    const o = portPos(ta, "out", oi);
    const i = portPos(tb, "in", ii);
    const type = ta.outputs![oi]!.type;
    return [{ e, type, d: wirePath(a.x + o.x, a.y + o.y, b.x + i.x, b.y + i.y), flowing: runs[e.to]?.state === "running" }];
  });
  const draftPath = (() => {
    if (!draft) return null;
    const a = at(draft.node);
    const ta = a && typeOf(a);
    if (!a || !ta) return null;
    const oi = ta.outputs?.findIndex((p) => p.id === draft.port) ?? 0;
    const o = portPos(ta, "out", oi);
    let x = draft.x;
    let y = draft.y;
    if (draft.target) {
      const b = at(draft.target.node);
      const tb = b && typeOf(b);
      const ii = tb?.inputs?.findIndex((p) => p.id === draft.target!.port) ?? -1;
      if (b && tb && ii >= 0) {
        const p = portPos(tb, "in", ii);
        x = b.x + p.x;
        y = b.y + p.y;
      }
    }
    return { d: wirePath(a.x + o.x, a.y + o.y, x, y), type: ta.outputs?.[oi]?.type ?? "ANY" };
  })();
  const dragType = draft ? typeOf(at(draft.node)!)?.outputs?.find((p) => p.id === draft.port)?.type : undefined;
  const legend = [...new Set(nodeTypes.flatMap((t) => [...(t.inputs ?? []), ...(t.outputs ?? [])].map((p) => p.type)))];
  const sheetN = sheetNode ? graph.nodes.find((n) => n.id === sheetNode) : undefined;
  const sheetT = sheetN && types.get(sheetN.type);
  const chip = phase === "running" ? "Running" : phase === "finished" ? `Finished: ${counts.done} ran, ${counts.cached} cached${counts.error ? `, ${counts.error} failed` : ""}${counts.skipped ? `, ${counts.skipped} skipped` : ""}` : phase === "stopped" ? "Stopped" : "";

  const hint = draft?.problem ?? (draft && dragType ? `Drop on a ${dragType} input` : note);

  return (
    <div ref={root} role="group" aria-label={label} className={cn("@container relative isolate flex h-full min-h-72 w-full flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground", className)}>
      <style href="su-node-graph" precedence="default">
        {KEYFRAMES}
      </style>
      <div
        ref={surface}
        tabIndex={0}
        aria-label={`${label}: ${graph.nodes.length} nodes, ${graph.edges.length} wires. Tab through the nodes' controls. Focus an output dot and press Enter to start a wire.`}
        onKeyDown={onKeyDown}
        {...pz.handlers}
        onPointerDown={(e) => {
          pz.handlers.onPointerDown(e);
          if (!(e.target as Element).closest("[data-canvas-node],[data-canvas-ui]")) {
            e.currentTarget.focus({ preventScroll: true });
            setSel(null);
            setPending(null);
          }
        }}
        className={cn("relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-muted/30 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 dark:bg-muted/20", pz.panning ? "cursor-grabbing" : "cursor-grab")}
      >
        <CanvasGrid view={view} />
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1" aria-hidden="true">
            {wires.map((w) => (
              <g key={w.e.id} className={tone(w.type)}>
                <path d={w.d} fill="none" stroke="currentColor" strokeWidth={sel?.id === w.e.id ? 3 : 1.8} strokeLinecap="round" strokeDasharray={w.flowing ? "6 8" : undefined} data-su-ng-flow={w.flowing ? "" : undefined} style={w.flowing ? { animation: "su-ng-flow 0.6s linear infinite" } : undefined} />
                <path d={w.d} fill="none" stroke="transparent" strokeWidth={14} className="pointer-events-auto cursor-pointer" data-canvas-ui onPointerDown={(ev) => { ev.stopPropagation(); surface.current?.focus({ preventScroll: true }); setSel({ kind: "wire", id: w.e.id }); }} />
              </g>
            ))}
            {draftPath && <path d={draftPath.d} fill="none" strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" className={draft?.problem ? "stroke-red-500" : cn("stroke-current", tone(draftPath.type))} />}
          </svg>

          {nodes.map((n) => {
            const t = typeOf(n);
            if (!t) return null;
            const r = runs[n.id] ?? { state: "idle" as const };
            const h = nodeHeight(t);
            const selected = sel?.kind === "node" && sel.id === n.id;
            const out = r.outputs ? Object.values(r.outputs).find((o) => o.preview)?.preview : undefined;
            const tit = n.title ?? t.title;
            const rows = portRows(t);
            let y = HEAD_H + (rows ? rows * ROW_H + PORT_PAD : 0);
            const frame = r.state === "running" ? "shadow-[0_0_0_1.5px_var(--foreground),0_8px_24px_-12px_rgb(0_0_0/0.4)]" : r.state === "error" ? "shadow-[0_0_0_1.5px_rgb(239_68_68),0_6px_20px_-14px_rgb(0_0_0/0.35)]" : selected ? "shadow-[0_0_0_1.5px_var(--foreground),0_6px_20px_-14px_rgb(0_0_0/0.35)]" : "shadow-[0_0_0_1px_var(--border),0_6px_20px_-14px_rgb(0_0_0/0.35)]";
            return (
              <div key={n.id} role="group" aria-label={`${tit}, ${STATE_TEXT[r.state]}${r.state === "running" ? ` ${Math.round((r.progress ?? 0) * 100)}%` : ""}`} data-canvas-node data-node={n.id} style={{ left: n.x, top: n.y, width: NODE_W, height: h }} className={cn("absolute rounded-xl bg-card transition-shadow duration-(--su-dur-fast) motion-reduce:transition-none", frame)}>
                <div data-node-head={n.id} onPointerDown={(e) => dragNode(e, n)} style={{ height: HEAD_H }} className={cn("flex items-center justify-between gap-2 rounded-t-xl px-3", locked ? "cursor-default" : "cursor-grab active:cursor-grabbing")} onClick={() => mobile && setSheetNode(n.id)}>
                  <span className="truncate text-[13px] font-semibold">{tit}</span>
                </div>
                {rows > 0 && (
                  <div className="relative" style={{ height: rows * ROW_H + PORT_PAD }}>
                    {Array.from({ length: rows }, (_, i) => {
                      const inp = t.inputs?.[i];
                      const outp = t.outputs?.[i];
                      return (
                        <div key={i} className="absolute inset-x-0 flex items-center justify-between gap-2 px-4 text-[11.5px]" style={{ top: PORT_PAD / 2 + i * ROW_H, height: ROW_H }}>
                          <span className="flex min-w-0 items-baseline gap-1">
                            {inp && (
                              <>
                                <span className="truncate">{inp.label}</span>
                                <span className={cn("font-mono text-[10.5px] uppercase", tone(inp.type))}>{inp.type}</span>
                              </>
                            )}
                          </span>
                          <span className="flex min-w-0 items-baseline gap-1">
                            {outp && (
                              <>
                                <span className="truncate">{outp.label}</span>
                                <span className={cn("font-mono text-[10.5px] uppercase", tone(outp.type))}>{outp.type}</span>
                              </>
                            )}
                          </span>
                        </div>
                      );
                    })}
                    {t.inputs?.map((p, i) => {
                      const wired = graph.edges.some((e) => e.to === n.id && e.toPort === p.id);
                      const bad = !!draft && !!dragType && (draft.node === n.id || !!connectProblem(graph, types, draft.node, draft.port, n.id, p.id, compatible));
                      const pos = portPos(t, "in", i);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          data-canvas-ui
                          data-port-side="in"
                          data-node-id={n.id}
                          data-port-id={p.id}
                          disabled={locked || running}
                          aria-label={`${p.label} input, ${p.type}${p.required ? ", required" : ""}, ${wired ? "connected" : "not connected"}`}
                          onClick={() => {
                            if (pending && connect(pending.node, pending.port, n.id, p.id)) setPending(null);
                          }}
                          onKeyDown={(e) => e.key === "Escape" && setPending(null)}
                          className={cn("absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default", tone(p.type), bad && "opacity-30")}
                          style={{ left: pos.x, top: pos.y - HEAD_H }}
                        >
                          <span className={cn("block size-3 rounded-full border-2 border-current", wired ? "bg-current" : "bg-card")} />
                        </button>
                      );
                    })}
                    {t.outputs?.map((p, i) => {
                      const wired = graph.edges.some((e) => e.from === n.id && e.fromPort === p.id);
                      const pos = portPos(t, "out", i);
                      const picked = pending?.node === n.id && pending.port === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          data-canvas-ui
                          data-port-side="out"
                          disabled={locked || running}
                          aria-label={`${p.label} output, ${p.type}, ${wired ? "connected" : "not connected"}`}
                          aria-pressed={picked}
                          onPointerDown={(e) => startWire(e, n, p.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setPending(picked ? null : { node: n.id, port: p.id });
                              say(picked ? "Cancelled." : `Picked ${p.label} output. Tab to an input and press Enter to connect.`);
                            } else if (e.key === "Escape") setPending(null);
                          }}
                          className={cn("absolute grid size-6 -translate-x-1/2 -translate-y-1/2 cursor-crosshair place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default", tone(p.type), picked && "ring-2 ring-current")}
                          style={{ left: pos.x, top: pos.y - HEAD_H }}
                        >
                          <span className={cn("block size-3 rounded-full border-2 border-current", wired ? "bg-current" : "bg-card")} />
                        </button>
                      );
                    })}
                  </div>
                )}
                {(t.widgets ?? []).map((w) => {
                  const wh = widgetHeight(w);
                  const top = y;
                  y += wh;
                  return (
                    <div key={w.id} className="absolute inset-x-0" style={{ top, height: wh }}>
                      <WidgetField w={w} nodeTitle={tit} value={n.params[w.id]} disabled={locked || running || mobile} onChange={(v) => setParam(n, w.id, v)} />
                    </div>
                  );
                })}
                {t.preview && (
                  <div className="absolute inset-x-0 px-3" style={{ top: y, height: PREVIEW_H, paddingTop: 4 }}>
                    <PreviewBox kind={t.preview.kind} data={out as PreviewData | undefined} />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 rounded-b-xl border-t border-border px-3 text-[11px] text-muted-foreground" style={{ height: FOOT_H }} aria-hidden="true">
                  {r.state === "running" && <Spin />}
                  {STATE_ICON[r.state] && (
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={cn("size-3", r.state === "done" && "text-emerald-600 dark:text-emerald-400", r.state === "error" && "text-red-600 dark:text-red-400")}>
                      <path d={STATE_ICON[r.state]} />
                    </svg>
                  )}
                  <span className={cn("truncate", r.state === "error" && "text-red-600 dark:text-red-400")}>
                    {r.state === "running" ? `Running ${Math.round((r.progress ?? 0) * 100)}%` : r.state === "error" ? `Error: ${r.message}` : STATE_TEXT[r.state]}
                  </span>
                  {r.state === "running" && <span className="absolute inset-x-0 top-0 h-0.5 bg-foreground/70" style={{ width: `${(r.progress ?? 0) * 100}%` }} />}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {!locked && (
              <Select data-canvas-ui aria-label="Add node" size="sm" placeholder="Add node" value="" disabled={running} options={nodeTypes.map((t) => ({ value: t.type, label: t.title }))} onChange={(e) => addNode(e.target.value)} className="pointer-events-auto w-36" />
            )}
          </div>
          <Button data-canvas-ui size="sm" variant={running ? "secondary" : "primary"} icon={running ? undefined : <Play />} className="pointer-events-auto" onClick={running ? stop : runAll}>
            {running ? "Stop" : "Run"}
          </Button>
        </div>

        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex max-w-[60%] flex-col items-start gap-1.5">
          <ul aria-label="Wire colours by type" className="m-0 flex list-none flex-wrap gap-x-2 gap-y-0.5 rounded-lg border border-border bg-card/90 px-2 py-1 text-[11px] uppercase tracking-wide backdrop-blur">
            {legend.map((t) => (
              <li key={t} className="flex items-center gap-[5px]">
                <span aria-hidden="true" className={cn("size-2 rounded-full bg-current", tone(t))} />
                {t}
              </li>
            ))}
          </ul>
          {chip && <span className="rounded-lg border border-border bg-card/90 px-2.5 py-1.5 text-[12.5px] font-medium shadow-sm backdrop-blur">{chip}</span>}
        </div>

        <ZoomControls view={view} onZoom={zoomTo} onFit={fit} className="absolute bottom-2.5 right-2 gap-1 px-1 shadow-none [&>span]:font-mono" />

        {hint && (
          <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center px-3">
            <span className={cn("rounded-lg border bg-card px-3 py-1.5 text-[12.5px] font-medium shadow-md", draft?.problem ? "border-red-300 text-red-700 dark:border-red-500/50 dark:text-red-300" : "border-border")}>{hint}</span>
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      {mobile && (
        <Sheet open={!!sheetT} onOpenChange={(o) => !o && setSheetNode(null)} side="bottom" title={sheetN ? (sheetN.title ?? sheetT?.title) : ""} bodyClassName="p-0">
          {sheetN && sheetT && (
            <div className="grid gap-1 pb-4">
              {(sheetT.widgets ?? []).length === 0 && <p className="px-4 py-3 text-[13px] text-muted-foreground">This node has no parameters.</p>}
              {(sheetT.widgets ?? []).map((w) => (
                <div key={w.id} style={{ minHeight: widgetHeight(w) }}>
                  <WidgetField w={w} nodeTitle={sheetN.title ?? sheetT.title} value={sheetN.params[w.id]} disabled={locked || running} onChange={(v) => setParam(sheetN, w.id, v)} />
                </div>
              ))}
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}

/** The built-in stand-in for a node with no simulate: waits, reporting progress, and returns its type as the value. */
function simulateDefault(t: NodeTypeDef) {
  return (job: Job): Outputs => Object.fromEntries((t.outputs ?? []).map((p) => [p.id, { value: `${t.type}:${JSON.stringify(job.params)}:${JSON.stringify(job.inputs)}` }]));
}

/** Runs `exec`. A simulated node (no `run` prop) takes at least `ms`, with progress ticks; an abort rejects. */
function race<T>(exec: Promise<T>, signal: AbortSignal, ms: number, job: Job, simulated: boolean): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const start = Date.now();
    const timers: ReturnType<typeof setTimeout>[] = [];
    const tick = simulated ? setInterval(() => job.progress(Math.min(1, (Date.now() - start) / ms)), 100) : undefined;
    const done = () => {
      if (tick) clearInterval(tick);
      timers.forEach(clearTimeout);
      signal.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      done();
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    exec.then(
      (v) => {
        const wait = simulated ? Math.max(0, ms - (Date.now() - start)) : 0;
        timers.push(
          setTimeout(() => {
            done();
            resolve(v);
          }, wait),
        );
      },
      (e) => {
        done();
        reject(e);
      },
    );
  });
}

export default NodeGraphEditor;
