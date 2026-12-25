"use client";
/** @registry name="workflow-builder" type="ui" title="Workflow builder" description="An editable canvas for agent workflows: trigger, agent, tool and condition steps, drag to link them, and an inspector with each step's config. Problems show on the step and next to the field." */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { CanvasGrid, ZoomControls, trackPointer, useElementSize, usePanZoom, useStoredNumber } from "../canvas-kit/use-canvas";
import { boundsOf, clampK, fitView, wirePath, zoomAt, type View } from "../canvas-kit/viewport";
import { StepInspector } from "./step-inspector";
import {
  DEFAULT_MODELS,
  DEFAULT_TITLE,
  DEFAULT_TOOLS,
  EMPTY,
  KINDS,
  KIND_LABEL,
  NODE_H,
  NODE_W,
  addEdge,
  defaultConfig,
  edgeFrom,
  linkProblem,
  newId,
  nodeById,
  portOffset,
  portsOf,
  removeNode,
  spotNextTo,
  summary,
  validate,
  type Issue,
  type Port,
  type StepKind,
  type Workflow,
  type WorkflowNode,
} from "./workflow-utils";

export * from "./workflow-utils";

export interface WorkflowBuilderProps {
  value?: Workflow;
  defaultValue?: Workflow;
  /** After each edit (a drag reports once, when it ends), with what is still wrong. */
  onChange?: (workflow: Workflow, issues: Issue[]) => void;
  /** What the inspector offers for agent steps. */
  models?: string[];
  /** What the inspector offers for tool steps. */
  tools?: string[];
  /** Shows a Run button, disabled while there are problems. */
  onRun?: (workflow: Workflow) => void;
  /** Below this container width the inspector opens in a bottom Sheet. Default 720. */
  mobileBelow?: number;
  /** Remembers the divider between canvas and inspector. */
  storageKey?: string;
  label?: string;
  className?: string;
}

const ic = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const KIND_ICON: Record<StepKind, ReactNode> = {
  trigger: (
    <svg {...ic}>
      <path d="M9 1.8L3.5 9h4l-.5 5.2L12.5 7h-4z" />
    </svg>
  ),
  agent: (
    <svg {...ic}>
      <rect x="3" y="5.5" width="10" height="7.5" rx="2.5" />
      <path d="M8 5.5V3.2M6 9v.01M10 9v.01" />
      <circle cx="8" cy="2.6" r=".6" />
    </svg>
  ),
  tool: (
    <svg {...ic}>
      <path d="M10.2 2.4a3.2 3.2 0 0 0-3 4.3L2.8 11.1a1.4 1.4 0 0 0 2 2l4.4-4.4a3.2 3.2 0 0 0 4.3-3l-2 2-1.9-.6-.6-1.9z" />
    </svg>
  ),
  condition: (
    <svg {...ic}>
      <circle cx="4.5" cy="3.5" r="1.4" />
      <circle cx="11.5" cy="12.5" r="1.4" />
      <path d="M4.5 4.9v1.6a2 2 0 0 0 2 2h3a2 2 0 0 1 2 2v.7" />
    </svg>
  ),
};
const KEY_OF: Record<string, StepKind> = { "1": "trigger", "2": "agent", "3": "tool", "4": "condition" };

type WireDraft = { from: string; port: Port; x: number; y: number; target?: string; problem?: string | null };

/** An editable canvas for agent workflows. Give the root a height: the builder fills it. */
export function WorkflowBuilder({ value, defaultValue, onChange, models = DEFAULT_MODELS, tools = DEFAULT_TOOLS, onRun, mobileBelow = 720, storageKey, label = "Workflow", className }: WorkflowBuilderProps) {
  const uid = useId();
  const [own, setOwn] = useState<Workflow>(defaultValue ?? EMPTY);
  const wf = value ?? own;
  const issues = useMemo(() => validate(wf), [wf]);
  const commit = useCallback(
    (next: Workflow) => {
      if (value === undefined) setOwn(next);
      onChange?.(next, validate(next));
    },
    [value, onChange],
  );

  const [picked, setPicked] = useState<string | null>(null);
  const [live, setLive] = useState<{ id: string; x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<WireDraft | null>(null);
  const [linking, setLinking] = useState<{ from: string; port: Port; target: string | null } | null>(null);
  const [note, setNote] = useState("");
  const [sheet, setSheet] = useState(false);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((m: string) => {
    setNote(m);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3200);
  }, []);
  useEffect(() => () => void (noteTimer.current && clearTimeout(noteTimer.current)), []);

  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const rootSize = useElementSize(root);
  const size = useElementSize(surface);
  const mobile = rootSize.w > 0 && rootSize.w < mobileBelow;
  const [view, setViewState] = useState<View>({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  });
  const setView = useCallback((fn: (v: View) => View) => setViewState((v) => fn(v)), []);
  const pz = usePanZoom(surface, { view, setView });

  const nodes = useMemo(() => wf.nodes.map((n) => (live && live.id === n.id ? { ...n, x: live.x, y: live.y } : n)), [wf.nodes, live]);
  const at = (id: string) => nodes.find((n) => n.id === id);

  const fit = useCallback(() => {
    if (!size.w) return;
    setViewState(fitView(boundsOf(wf.nodes.map((n) => ({ x: n.x, y: n.y, w: NODE_W, h: NODE_H }))), { w: size.w, h: size.h }, { t: 24, r: 60, b: 24, l: 20 }, 1));
  }, [size.w, size.h, wf.nodes]);
  const fitted = useRef(false);
  useEffect(() => {
    if (size.w && !fitted.current) {
      fitted.current = true;
      fit();
    }
  }, [size.w, fit]);

  const zoomTo = (k: number) => setView((v) => zoomAt(v, k, size.w / 2, size.h / 2));
  const toWorld = (cx: number, cy: number) => {
    const r = surface.current?.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (cx - (r?.left ?? 0) - v.x) / v.k, y: (cy - (r?.top ?? 0) - v.y) / v.k };
  };

  const pickedNode = picked ? nodeById(wf, picked) : undefined;
  const issueOf = (id: string) => issues.filter((i) => i.node === id);

  // ── Editing ──
  const add = (kind: StepKind, from?: WorkflowNode) => {
    if (kind === "trigger" && wf.nodes.some((n) => n.kind === "trigger")) say("A workflow has one trigger.");
    const spot = spotNextTo(wf, from);
    const node: WorkflowNode = { id: newId(wf, kind), kind, title: DEFAULT_TITLE[kind], x: spot.x, y: spot.y, config: defaultConfig(kind) };
    let next: Workflow = { ...wf, nodes: [...wf.nodes, node] };
    if (from && kind !== "trigger") {
      const port = portsOf(from.kind).find((p) => !edgeFrom(wf, from.id, p));
      if (port && !linkProblem(next, from.id, port, node.id)) next = addEdge(next, from.id, port, node.id);
    }
    commit(next);
    setPicked(node.id);
    setLive(null);
    say(`Added ${KIND_LABEL[kind].toLowerCase()} ${node.title}.`);
  };
  const update = (id: string, patch: { title?: string; config?: Record<string, string> }) => commit({ ...wf, nodes: wf.nodes.map((n) => (n.id === id ? { ...n, ...(patch.title !== undefined ? { title: patch.title } : {}), ...(patch.config ? { config: patch.config } : {}) } : n)) });
  const del = (id: string) => {
    const n = nodeById(wf, id);
    commit(removeNode(wf, id));
    setPicked(null);
    setSheet(false);
    say(`Removed ${n?.title ?? "step"}.`);
  };
  const connect = (from: string, port: Port, to: string) => {
    const problem = linkProblem(wf, from, port, to);
    if (problem) {
      say(problem);
      return false;
    }
    commit(addEdge(wf, from, port, to));
    say(`Linked ${nodeById(wf, from)?.title} to ${nodeById(wf, to)?.title}.`);
    return true;
  };

  /** Stops following the pointer; an editor that goes away mid-drag changes nothing. */
  const untrack = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => untrack.current?.(), []);

  const startWire = (e: ReactPointerEvent, n: WorkflowNode, port: Port) => {
    e.stopPropagation();
    e.preventDefault();
    if (edgeFrom(wf, n.id, port)) return say("That output already has a link. Remove it first.");
    const o = portOffset(n.kind, port);
    const hit = (cx: number, cy: number) => {
      const el = document.elementsFromPoint(cx, cy).find((x) => (x as HTMLElement).dataset?.nodeId) as HTMLElement | undefined;
      return el?.dataset.nodeId;
    };
    const w0 = toWorld(e.clientX, e.clientY);
    setPicked(n.id);
    setDraft({ from: n.id, port, x: w0.x, y: w0.y });
    untrack.current = trackPointer(
      e,
      (cx, cy) => {
        const w = toWorld(cx, cy);
        const target = hit(cx, cy);
        setDraft({ from: n.id, port, x: w.x, y: w.y, target, problem: target ? linkProblem(wf, n.id, port, target) : undefined });
      },
      (cx, cy, _ev, cancelled) => {
        const target = cancelled ? undefined : hit(cx, cy);
        setDraft(null);
        if (target) connect(n.id, port, target);
      },
    );
    void o;
  };

  const dragNode = (e: ReactPointerEvent, n: WorkflowNode) => {
    if (e.button > 0) return;
    e.stopPropagation();
    const again = picked === n.id;
    setPicked(n.id);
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
          commit({ ...wf, nodes: wf.nodes.map((m) => (m.id === n.id ? { ...m, x: Math.round(n.x + (cx - sx) / k), y: Math.round(n.y + (cy - sy) / k) } : m)) });
        } else if (!moved && again && mobile) setSheet(true);
        setLive(null);
      },
    );
  };

  // ── Keyboard ──
  const nearest = (from: WorkflowNode, dir: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown", skip?: string) => {
    const dx = dir === "ArrowRight" ? 1 : dir === "ArrowLeft" ? -1 : 0;
    const dy = dir === "ArrowDown" ? 1 : dir === "ArrowUp" ? -1 : 0;
    let best: WorkflowNode | undefined;
    let bestScore = Infinity;
    for (const n of wf.nodes) {
      if (n.id === from.id || n.id === skip) continue;
      const vx = n.x - from.x;
      const vy = n.y - from.y;
      const along = vx * dx + vy * dy;
      if (along <= 1) continue;
      const across = Math.abs(dx ? vy : vx);
      const score = along + across * 2;
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    return best;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const k = e.key;
    if (k.startsWith("Arrow")) {
      e.preventDefault();
      if (e.shiftKey) {
        const d = 48;
        setView((v) => ({ ...v, x: v.x + (k === "ArrowLeft" ? d : k === "ArrowRight" ? -d : 0), y: v.y + (k === "ArrowUp" ? d : k === "ArrowDown" ? -d : 0) }));
        return;
      }
      const base = linking ? (linking.target ? nodeById(wf, linking.target) : nodeById(wf, linking.from)) : pickedNode;
      if (!base) return setPicked(wf.nodes[0]?.id ?? null);
      const next = nearest(base, k as "ArrowLeft", linking?.from);
      if (!next) return;
      if (linking) {
        setLinking({ ...linking, target: next.id });
        setPicked(next.id);
        const p = linkProblem(wf, linking.from, linking.port, next.id);
        say(p ?? `Enter links to ${next.title}.`);
      } else {
        setPicked(next.id);
        say(`${KIND_LABEL[next.kind]} ${next.title}.`);
      }
    } else if (KEY_OF[k] && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      add(KEY_OF[k]!, pickedNode);
    } else if ((k === "c" || k === "C") && pickedNode) {
      e.preventDefault();
      const port = portsOf(pickedNode.kind).find((p) => !edgeFrom(wf, pickedNode.id, p));
      if (!port) return say("That step has no free output.");
      setLinking({ from: pickedNode.id, port, target: null });
      say(`Linking from ${pickedNode.title}. Arrow keys pick the step, Enter links, Escape cancels.`);
    } else if (k === "Enter") {
      e.preventDefault();
      if (linking) {
        if (linking.target && connect(linking.from, linking.port, linking.target)) setLinking(null);
        else if (!linking.target) say("Pick the step to link to with the arrow keys.");
      } else if (pickedNode) {
        if (mobile) setSheet(true);
        else document.getElementById(`${uid}-inspector`)?.querySelector<HTMLElement>("input,select,textarea")?.focus();
      }
    } else if (k === "Escape") {
      if (linking) {
        setLinking(null);
        say("Linking cancelled.");
      }
    } else if ((k === "Delete" || k === "Backspace") && pickedNode) {
      e.preventDefault();
      del(pickedNode.id);
    } else if (k === "+" || k === "=") zoomTo(clampK(view.k * 1.2));
    else if (k === "-" || k === "_") zoomTo(clampK(view.k / 1.2));
    else if (k === "0") fit();
  };

  // ── Layout ──
  const [inspW, setInspW] = useStoredNumber(storageKey, 300);
  const dividerDown = (e: ReactPointerEvent) => {
    e.preventDefault();
    const sx = e.clientX;
    const w0 = inspW;
    untrack.current = trackPointer(
      e,
      (cx) => setInspW(Math.round(Math.min(Math.max(220, w0 + (sx - cx)), Math.max(260, rootSize.w - 260)))),
      () => undefined,
    );
  };

  const inspector = pickedNode ? (
    <StepInspector node={pickedNode} workflow={wf} issues={issues} models={models} tools={tools} onChange={(p) => update(pickedNode.id, p)} onRemoveEdge={(id) => commit({ ...wf, edges: wf.edges.filter((x) => x.id !== id) })} onDelete={() => del(pickedNode.id)} />
  ) : (
    <p className="p-4 text-[13px] text-muted-foreground">Pick a step to see its settings.</p>
  );

  const first = issues[0];
  const problemText = issues.length === 0 ? "No problems" : `${issues.length} ${issues.length === 1 ? "problem" : "problems"}`;
  const wires = wf.edges.flatMap((e) => {
    const a = at(e.from);
    const b = at(e.to);
    if (!a || !b) return [];
    const o = portOffset(a.kind, e.port);
    return [{ id: e.id, d: wirePath(a.x + o.x, a.y + o.y, b.x - 3, b.y + NODE_H / 2), hot: picked === e.from || picked === e.to }];
  });
  const from = draft ? at(draft.from) : undefined;
  const draftPath = draft && from ? (() => {
    const o = portOffset(from.kind, draft.port);
    const t = draft.target ? at(draft.target) : undefined;
    return wirePath(from.x + o.x, from.y + o.y, t ? t.x - 3 : draft.x, t ? t.y + NODE_H / 2 : draft.y);
  })() : null;
  const chip = note || (pickedNode && mobile && !sheet ? `Edit ${pickedNode.title}` : "");

  return (
    <div ref={root} className={cn("@container flex h-full min-h-0 w-full overflow-hidden rounded-[14px] border border-border bg-card text-foreground", className)}>
      <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-muted/30 dark:bg-muted/20">
        <div
          ref={surface}
          role="listbox"
          tabIndex={0}
          aria-label={label}
          aria-describedby={`${uid}-help`}
          aria-activedescendant={picked ? `${uid}-${picked}` : undefined}
          onKeyDown={onKeyDown}
          onFocus={() => undefined}
          {...pz.handlers}
          onPointerDown={(e) => {
            pz.handlers.onPointerDown(e);
            if (!(e.target as Element).closest("[data-canvas-node],[data-canvas-ui]")) {
              e.currentTarget.focus({ preventScroll: true });
              setPicked(null);
              setLinking(null);
            }
          }}
          className={cn("absolute inset-0 touch-none select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--su-accent,var(--ring))]/50", pz.panning ? "cursor-grabbing" : "cursor-grab")}
        >
          <CanvasGrid view={view} className="opacity-45" />
          <div className="absolute left-0 top-0 size-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
            <svg className="pointer-events-none absolute left-0 top-0 overflow-visible text-foreground" width="1" height="1" aria-hidden="true">
              <defs>
                <marker id={`${uid}-arrow`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
                  <path d="M0,0.5 L8,4 L0,7.5z" fill="currentColor" />
                </marker>
              </defs>
              {wires.map((w) => (
                <path key={w.id} d={w.d} fill="none" strokeWidth={1.6} strokeLinecap="round" markerEnd={`url(#${uid}-arrow)`} className={w.hot ? "stroke-foreground/70" : "stroke-foreground/35"} />
              ))}
              {draftPath && <path d={draftPath} fill="none" strokeWidth={1.8} strokeDasharray="5 4" className={draft?.problem ? "stroke-red-500" : "stroke-[color:var(--su-accent,var(--foreground))]"} />}
            </svg>
            {nodes.map((n) => {
              const mine = issueOf(n.id);
              const sel = picked === n.id;
              const faded = !!draft && n.id !== draft.from && !!linkProblem(wf, draft.from, draft.port, n.id);
              const hotBad = draft?.target === n.id && !!draft.problem;
              const lt = linking?.target === n.id;
              const ins = wf.edges.filter((e) => e.from === n.id).map((e) => nodeById(wf, e.to)?.title);
              const desc = `${KIND_LABEL[n.kind]}: ${n.title}.${ins.length ? ` Leads to ${ins.join(", ")}.` : ""}${mine.length ? ` ${mine.length} ${mine.length === 1 ? "problem" : "problems"}: ${mine.map((i) => i.message).join(" ")}` : ""}`;
              return (
                <div
                  key={n.id}
                  id={`${uid}-${n.id}`}
                  role="option"
                  aria-selected={sel}
                  aria-label={desc}
                  data-canvas-node
                  data-node-id={n.id}
                  onPointerDown={(e) => dragNode(e, n)}
                  onDoubleClick={() => mobile && setSheet(true)}
                  style={{ left: n.x, top: n.y, width: NODE_W, height: NODE_H }}
                  className={cn(
                    "group/node absolute flex cursor-pointer items-center gap-2.5 rounded-[14px] border bg-card px-2 text-left text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.08),0_4px_12px_-6px_rgb(0_0_0/0.12)] transition-[opacity,box-shadow,border-color] duration-(--su-dur-fast) motion-reduce:transition-none",
                    mine.length && "border-red-300 dark:border-red-500/50",
                    sel && "border-[color:var(--su-accent,var(--foreground))] ring-2 ring-[color:var(--su-accent,var(--foreground))]/15",
                    (hotBad || (lt && !!linking && !!linkProblem(wf, linking.from, linking.port, n.id))) && "border-red-500 ring-2 ring-red-500/30",
                    lt && "ring-2 ring-[color:var(--su-accent,var(--foreground))]/30",
                    faded && "opacity-40",
                  )}
                >
                  <span className="grid size-[30px] flex-none place-items-center rounded-lg bg-muted text-foreground [&_svg]:size-3.5">{KIND_ICON[n.kind]}</span>
                  <span className={cn("min-w-0 flex-1 leading-tight", n.kind === "condition" && "pr-9")}>
                    <span className="block truncate text-[12.5px] font-semibold">{n.title}</span>
                    <span className={cn("mt-0.5 block truncate text-[11px] text-muted-foreground", n.kind === "condition" && "font-mono text-[11px]", mine[0] && "text-red-600 dark:text-red-400")}>{mine[0] ? mine[0].message : summary(n)}</span>
                  </span>
                  {portsOf(n.kind).map((p) => {
                    const o = portOffset(n.kind, p);
                    const linked = !!edgeFrom(wf, n.id, p);
                    return (
                      <span key={p} className="absolute flex items-center" style={{ left: o.x - 3, top: o.y - 3 }}>
                        {n.kind === "condition" && <span className="absolute right-4 text-[9.5px] font-semibold tracking-wide text-muted-foreground">{p === "yes" ? "YES" : "NO"}</span>}
                        {/* A pointer drag handle, not a control: an option may not hold one, and keyboard users link with C on
                            the picked step (the canvas help says so), which reaches the same wire. */}
                        <span
                          data-canvas-ui
                          data-su-wf-port={p}
                          onPointerDown={(e) => startWire(e, n, p)}
                          className={cn("relative block size-1.5 cursor-crosshair rounded-full transition-transform before:absolute before:-inset-1.5 before:content-[''] hover:scale-125", linked ? "bg-foreground/50" : "bg-foreground")}
                        />
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          <div data-canvas-ui role="toolbar" aria-label="Add a step" className="pointer-events-auto flex min-w-0 max-w-full items-center gap-0.5 overflow-x-auto rounded-[10px] border border-border bg-card/95 p-0.5 shadow-sm backdrop-blur">
            {KINDS.map((kind, i) => (
              <Button key={kind} variant="ghost" size="sm" aria-label={`Add ${kind} (${i + 1})`} title={`Add ${kind} (${i + 1})`} icon={KIND_ICON[kind]} onClick={() => add(kind, pickedNode)} />
            ))}
          </div>
          {onRun && (
            <Button data-canvas-ui variant="secondary" disabled={issues.length > 0} className="pointer-events-auto" onClick={() => onRun(wf)}>
              Run
            </Button>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2">
          <button
            type="button"
            data-canvas-ui
            onClick={() => {
              if (!first?.node) return;
              setPicked(first.node);
              const n = nodeById(wf, first.node);
              if (n) setView((v) => ({ ...v, x: size.w / 2 - (n.x + NODE_W / 2) * v.k, y: size.h / 2 - (n.y + NODE_H / 2) * v.k }));
            }}
            className="pointer-events-auto inline-flex h-7 flex-none cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card/95 px-2.5 text-[12.5px] font-medium shadow-sm outline-none backdrop-blur focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span aria-hidden="true" className={cn("size-2 rounded-full", issues.length ? "bg-red-500" : "bg-emerald-500")} />
            {problemText}
          </button>
          <ZoomControls view={view} onZoom={zoomTo} onFit={fit} className="pointer-events-auto" />
        </div>

        {chip && (
          <div className="pointer-events-none absolute inset-x-0 bottom-12 flex justify-center px-3">
            {note ? (
              <span data-canvas-ui className="pointer-events-auto rounded-lg border border-border bg-card px-3 py-1.5 text-[12.5px] font-medium shadow-md">
                {note}
              </span>
            ) : (
              <Button data-canvas-ui variant="secondary" className="pointer-events-auto shadow-md" onClick={() => setSheet(true)}>
                {chip}
              </Button>
            )}
          </div>
        )}

        <p id={`${uid}-help`} className="sr-only">
          Arrow keys pick a step, Shift and arrows pan. 1 trigger, 2 agent, 3 tool, 4 condition adds a step. C links the picked step to the next one you pick with the arrow keys, then Enter. Enter edits the step, Delete removes it. Plus, minus and 0 zoom and fit.
        </p>
        <p role="status" aria-live="polite" className="sr-only">
          {note}
        </p>
      </div>

      {!mobile && rootSize.w > 0 && (
        <>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize the inspector"
            aria-valuenow={inspW}
            aria-valuemin={220}
            tabIndex={0}
            onPointerDown={dividerDown}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") setInspW(Math.min(inspW + 16, Math.max(260, rootSize.w - 260)));
              if (e.key === "ArrowRight") setInspW(Math.max(220, inspW - 16));
            }}
            className="group/div relative w-px flex-none cursor-col-resize bg-border outline-none before:absolute before:inset-y-0 before:-left-1.5 before:-right-1.5 before:content-[''] hover:bg-foreground/30 focus-visible:bg-foreground/50"
          />
          <aside id={`${uid}-inspector`} aria-label="Step settings" style={{ width: inspW }} className="min-h-0 flex-none overflow-y-auto bg-card">
            {inspector}
          </aside>
        </>
      )}
      {mobile && (
        <Sheet
          open={sheet && !!pickedNode}
          onOpenChange={setSheet}
          side="bottom"
          title={
            pickedNode && (
              <span className="block">
                <span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{KIND_LABEL[pickedNode.kind]}</span>
                <span className="block text-[15px]">{pickedNode.title}</span>
              </span>
            )
          }
          bodyClassName="p-0"
        >
          <div id={`${uid}-inspector`}>{inspector}</div>
        </Sheet>
      )}
    </div>
  );
}

export default WorkflowBuilder;
