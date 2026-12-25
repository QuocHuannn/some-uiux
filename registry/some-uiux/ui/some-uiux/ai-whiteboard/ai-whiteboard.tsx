"use client";
/** @registry name="ai-whiteboard" type="ui" title="AI whiteboard" description="A whiteboard that a person and an AI draw on together: notes, shapes, text, frames, pen and connectors on a pan and zoom canvas, with one typed document and one function, applyOps, behind every change, so an AI's edits are marked, grouped and undone as one step." */

import { useCallback, useEffect, useImperativeHandle, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { Tooltip, TooltipGroup, TooltipGroupHighlight } from "@/components/ui/some-uiux/tooltip";
import { absPos, applyOps, boxOf, byId, facing, newId, polylineMid, routeConnector, sidePoint, type BoardDoc, type BoardObject, type ChangeMeta, type Connector, type ConnectorEnd, type NoteColor, type Op, type Side } from "./whiteboard-model";
import { NOTE_COLORS, builtinKinds, type AnyKind, type Box, type KindTool } from "./whiteboard-kinds";

export * from "./whiteboard-model";
export { builtinKinds, NOTE_COLORS, TextEdit, wrapLines, svgText, type AnyKind, type BoardKind, type KindSpec, type KindTool, type KindRenderProps, type KindAction } from "./whiteboard-kinds";

export interface Viewport {
  x: number;
  y: number;
  k: number;
}

export interface WhiteboardHandle {
  apply: (ops: Op[], opts?: { author?: string; groupId?: string }) => void;
  undo: () => void;
  redo: () => void;
  /** Take back one run (its group) even after other edits. */
  undoGroup: (group: string) => void;
  fit: () => void;
  exportPng: () => Promise<Blob | null>;
  exportSvg: () => string;
}

export interface WhiteboardProps {
  doc: BoardDoc;
  onChange: (doc: BoardDoc, meta: ChangeMeta) => void;
  viewport?: Viewport;
  onViewportChange?: (v: Viewport) => void;
  onSelectionChange?: (ids: string[]) => void;
  /** Drawn above the objects in the same space; never takes the pointer. */
  renderOverlay?: (p: { viewport: Viewport; toScreen: (p: { x: number; y: number }) => { x: number; y: number }; size: { w: number; h: number } }) => ReactNode;
  kinds?: AnyKind[];
  /** Extra content in the tool dock. */
  toolbar?: { before?: ReactNode; after?: ReactNode };
  /** Turns a dropped image into a src. Without it, drops do nothing. */
  onImageFile?: (file: File) => Promise<string>;
  readOnly?: boolean;
  ref?: Ref<WhiteboardHandle>;
  className?: string;
  style?: CSSProperties;
}

const MIN_K = 0.1;
const MAX_K = 4;
const FIT_PAD = 24;
const GRID = 24;
const HANDLES = [
  ["nw", 0, 0],
  ["n", 0.5, 0],
  ["ne", 1, 0],
  ["e", 1, 0.5],
  ["se", 1, 1],
  ["s", 0.5, 1],
  ["sw", 0, 1],
  ["w", 0, 0.5],
] as const;
const DOTS: [Side, number, number][] = [
  ["t", 0.5, 0],
  ["r", 1, 0.5],
  ["b", 0.5, 1],
  ["l", 0, 0.5],
];

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const BTN = "relative inline-flex items-center justify-center rounded-[9px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) not-disabled:hover:text-foreground disabled:opacity-40";

function Svg({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={cn("size-[18px]", className)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

const SELECT_ICON = <path d="M5 3l12 7-5.5 1.6L9 17z" />;
const HAND_ICON = <path d="M6.5 11V6a1 1 0 012 0v4M8.5 10V4a1 1 0 012 0v6M10.5 10V5a1 1 0 012 0v5M12.5 10V7a1 1 0 012 0v5.5c0 3-2 4.5-4.5 4.5S6 16 5 14l-1.6-3a1 1 0 011.6-1l1.5 2" />;

function IconButton({ label, onClick, disabled, children, className }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode; className?: string }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className={cn(BTN, "not-disabled:hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] size-9 shrink-0 pointer-coarse:size-11", focusRing, className)}>
      {children}
    </button>
  );
}

/** Animates an element in once when it mounts after the board did (an AI's new object). */
function useEnter(ref: { current: Element | null }, on: boolean, keyframes: Keyframe[], ms = 180) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate(keyframes, { duration: ms, easing: EASE.out, fill: "backwards" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

const ENTER: Keyframe[] = [
  { opacity: 0, scale: 0.96 },
  { opacity: 1, scale: 1 },
];

function ObjectView({ o, doc, kind, selected, editing, fresh, ring, readOnly, onPatch, onDone, locked }: { o: BoardObject & { w: number; h: number }; doc: BoardDoc; kind: AnyKind | undefined; selected: boolean; editing: boolean; fresh: boolean; ring: boolean; readOnly: boolean; locked: boolean; onPatch: (id: string, p: Record<string, unknown>) => void; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref, fresh, ENTER);
  const at = absPos(doc, o);
  const Render = kind?.render;
  const base: CSSProperties = { left: at.x, top: at.y, width: o.w, height: o.h };
  const noteLike = o.type === "note";
  return (
    <div
      ref={ref}
      data-id={o.id}
      data-kind={o.type}
      data-locked={locked || undefined}
      className={cn(
        "absolute",
        o.type === "frame" && "rounded-xl border bg-[color-mix(in_srgb,var(--muted)_35%,transparent)] transition-[box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
        o.type === "frame" && ring && "shadow-[0_0_0_2px_var(--su-accent,var(--primary))]",
        o.type === "note" && "flex items-center justify-center rounded-[6px] p-3 text-[14px] leading-snug shadow-[0_1px_2px_rgb(0_0_0/0.12),0_4px_10px_-4px_rgb(0_0_0/0.18)]",
        o.type === "note" && NOTE_COLORS[(o as { color: NoteColor }).color]?.note,
        o.type === "shape" && "flex items-center justify-center",
        o.type === "text" && "min-h-7 leading-snug font-medium break-words whitespace-pre-wrap",
        o.type !== "frame" && o.type !== "note" && o.type !== "shape" && o.type !== "text" && o.type !== "pen" && o.type !== "image" && !Render && "rounded-md border border-dashed text-[12px] text-muted-foreground",
        kind && !["note", "shape", "text", "frame", "pen", "image"].includes(o.type) && "",
      )}
      style={o.type === "text" ? { ...base, height: undefined, minHeight: o.h, fontSize: (o as { fontSize?: number }).fontSize ?? 15, textAlign: (o as { align?: "left" }).align ?? "left" } : base}
    >
      {Render ? (
        <Render object={o} box={{ w: o.w, h: o.h }} patch={(p: Record<string, unknown>) => onPatch(o.id, p)} editing={editing} done={onDone} selected={selected} readOnly={readOnly} />
      ) : (
        <div className="grid size-full place-items-center p-2 text-center">{o.type} (no kind)</div>
      )}
      {o.ai && (
        <span aria-label="AI" title="Made by AI" className="pointer-events-none absolute -top-1.5 -right-1.5 z-[1] inline-flex size-[18px] items-center justify-center rounded-md bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,var(--card))] text-[10px] leading-none font-semibold tracking-tight text-[color:var(--su-accent,var(--primary))] ring-1 ring-[color-mix(in_srgb,var(--su-accent,var(--primary))_32%,transparent)]">
          <span aria-hidden>AI</span>
        </span>
      )}
      {noteLike && null}
    </div>
  );
}

function ConnectorView({ c, doc, arrow, fresh, selected }: { c: Connector; doc: BoardDoc; arrow: string; fresh: boolean; selected: boolean }) {
  const route = routeConnector(doc, c);
  const path = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const el = path.current;
    if (!fresh || !el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate([{ strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDasharray: 1, strokeDashoffset: 0 }], { duration: 280, easing: EASE.out, fill: "backwards" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!route) return null;
  const d = route.points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");
  const mid = polylineMid(route.points);
  const w = c.label ? Math.max(24, c.label.length * 6.4 + 14) : 0;
  return (
    <g data-id={c.id} className="pointer-events-auto">
      <path d={d} fill="none" stroke="transparent" strokeWidth="14" style={{ pointerEvents: "stroke" }} />
      <path ref={path} d={d} pathLength={1} fill="none" stroke={selected ? "var(--su-accent, var(--primary))" : "color-mix(in srgb, var(--foreground) 55%, transparent)"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" markerEnd={`url(#${arrow})`} />
      {c.label && (
        <g transform={`translate(${mid.x} ${mid.y})`}>
          <rect x={-w / 2} y={-10} width={w} height={20} rx={6} fill="var(--card)" stroke="var(--border)" />
          <text textAnchor="middle" dy="4" fontSize="12" fill="var(--foreground)">
            {c.label}
          </text>
        </g>
      )}
    </g>
  );
}

interface Step {
  group: string;
  ops: Op[];
  inverse: Op[];
  author: string;
}

type Gesture =
  | { kind: "pan"; sx: number; sy: number; v: Viewport }
  | { kind: "move"; ids: string[]; start: Record<string, { x: number; y: number }>; sx: number; sy: number; moved: boolean; group: string }
  | { kind: "marquee"; sx: number; sy: number; base: string[] }
  | { kind: "resize"; id: string; handle: string; box: Box; points?: [number, number][]; sx: number; sy: number; moved: boolean; group: string }
  | { kind: "create"; tool: KindTool; x: number; y: number }
  | { kind: "pen"; pts: [number, number][] }
  | { kind: "connect"; from: ConnectorEnd; sx: number; sy: number };

/**
 * Moves what lies in a frame back by as much as the frame's corner moves, so it stays where it is on the board. No edit of
 * those objects: they keep their AI mark, and a locked one is locked again.
 */
function keepInPlace(doc: BoardDoc, frameId: string, dx: number, dy: number): Op[] {
  if (!dx && !dy) return [];
  return doc.objects
    .filter((c) => c.frameId === frameId)
    .flatMap((c): Op[] => {
      const patch = { x: c.x - dx, y: c.y - dy, ai: c.ai };
      return c.locked
        ? [
            { op: "update", id: c.id, patch: { ...patch, locked: false } },
            { op: "update", id: c.id, patch: { locked: true, ai: c.ai } },
          ]
        : [{ op: "update", id: c.id, patch }];
    });
}

/** What a connector's line covers, or null when an end of it is gone. */
function routeBox(doc: BoardDoc, c: Connector): Box | null {
  const points = routeConnector(doc, c)?.points;
  if (!points?.length) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** How tall a text gets at a width: it wraps, and its outline has to follow. */
function textHeight(board: HTMLElement, id: string, width: number): number | undefined {
  const el = board.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
  if (!el) return undefined;
  const { width: w, minHeight } = el.style;
  el.style.width = `${width}px`;
  el.style.minHeight = "0";
  const height = el.offsetHeight;
  el.style.width = w;
  el.style.minHeight = minHeight;
  return height || undefined;
}

/** The whole board: canvas, tool dock, top bar, selection bar and minimap. */
export function Whiteboard({ doc, onChange, viewport: viewportProp, onViewportChange, onSelectionChange, renderOverlay, kinds = builtinKinds, toolbar, onImageFile, readOnly = false, ref, className, style }: WhiteboardProps) {
  const rid = useId();
  const arrow = `wb-arrow-${rid.replace(/[^a-z0-9]/gi, "")}`;
  const canvas = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<Viewport>({ x: 0, y: 0, k: 1 });
  const viewport = viewportProp ?? view;
  const viewRef = useRef(viewport);
  const [selection, setSelection] = useState<string[]>([]);
  const [tool, setTool] = useState("select");
  const [editing, setEditing] = useState<string | null>(null);
  const [ghost, setGhost] = useState<{ box?: Box; line?: [{ x: number; y: number }, { x: number; y: number }]; pen?: [number, number][]; marquee?: Box } | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [space, setSpace] = useState(false);

  // The latest doc and view, kept ahead of props between a gesture's moves. Taken from the props in the commit itself:
  // any later, and a wheel tick or a move between the two would be written over.
  const latest = useRef(doc);
  const emitted = useRef(doc);
  useLayoutEffect(() => {
    viewRef.current = viewport;
    if (doc !== emitted.current) {
      latest.current = doc;
      emitted.current = doc;
    }
  });
  // Several steps can be taken before the next render, so the stacks are refs; every change to them ends in `drawSteps`.
  const steps = useRef<Step[]>([]);
  const redos = useRef<Step[]>([]);
  const [can, setCan] = useState({ undo: false, redo: false });
  const drawSteps = useCallback(() => setCan({ undo: steps.current.length > 0, redo: redos.current.length > 0 }), []);
  const gesture = useRef<Gesture | null>(null);
  const clipboard = useRef<BoardObject[]>([]);
  const [initial] = useState(() => new Set(doc.objects.map((o) => o.id)));
  const fitted = useRef<boolean | "empty">(false);

  const kindMap = useMemo(() => new Map(kinds.map((k) => [k.type, k])), [kinds]);
  const tools = useMemo(() => kinds.flatMap((k) => k.tools ?? []).sort((a, b) => (a.order ?? 1000) - (b.order ?? 1000)), [kinds]);
  const phone = size.w > 0 && size.w < 520;

  const setView2 = useCallback(
    (v: Viewport) => {
      viewRef.current = v;
      if (viewportProp === undefined) setView(v);
      onViewportChange?.(v);
    },
    [viewportProp, onViewportChange],
  );

  const select = useCallback(
    (ids: string[]) => {
      setSelection(ids);
      onSelectionChange?.(ids);
    },
    [onSelectionChange],
  );

  /* ── commit, undo, redo ── */

  const commit = useCallback(
    (ops: Op[], opts: { author?: string; groupId?: string } = {}) => {
      const author = opts.author ?? "user";
      const res = applyOps(latest.current, ops, { author, groupId: opts.groupId });
      if (res.applied.length === 0) return res;
      const group = opts.groupId ?? newId("g");
      const last = steps.current[steps.current.length - 1];
      if (opts.groupId && last?.group === opts.groupId) {
        last.ops.push(...res.applied);
        last.inverse = [...res.inverse, ...last.inverse];
      } else steps.current.push({ group, ops: res.applied, inverse: res.inverse, author });
      redos.current = [];
      latest.current = res.doc;
      emitted.current = res.doc;
      fitted.current = true;
      onChange(res.doc, { author, group, ops: res.applied, inverse: res.inverse, touched: res.touched });
      drawSteps();
      return res;
    },
    [onChange, drawSteps],
  );

  const run = useCallback(
    (ops: Op[], step: Step, author: string) => {
      const res = applyOps(latest.current, ops, { author });
      latest.current = res.doc;
      emitted.current = res.doc;
      onChange(res.doc, { author, group: step.group, ops: res.applied, inverse: res.inverse, touched: res.touched });
      const live = new Set(res.doc.objects.map((o) => o.id));
      setSelection((s) => {
        const next = s.filter((id) => live.has(id));
        if (next.length !== s.length) onSelectionChange?.(next);
        return next;
      });
      drawSteps();
    },
    [onChange, onSelectionChange, drawSteps],
  );

  const undo = useCallback(() => {
    const step = steps.current.pop();
    if (!step) return;
    redos.current.push(step);
    run(step.inverse, step, "user");
  }, [run]);
  const redo = useCallback(() => {
    const step = redos.current.pop();
    if (!step) return;
    steps.current.push(step);
    run(step.ops, step, step.author);
  }, [run]);
  const undoGroup = useCallback(
    (group: string) => {
      const i = steps.current.findIndex((s) => s.group === group);
      if (i < 0) return;
      const [step] = steps.current.splice(i, 1);
      redos.current.push(step!);
      run(step!.inverse, step!, "user");
    },
    [run],
  );

  /* ── view ── */

  const fitTo = useCallback(
    (objs: BoardObject[], w: number, h: number): Viewport => {
      const boxes = objs.map((o) => boxOf(latest.current, o)).filter((b): b is Box => !!b);
      if (boxes.length === 0 || w === 0) return { x: w / 2, y: h / 2, k: 1 };
      const minX = Math.min(...boxes.map((b) => b.x));
      const minY = Math.min(...boxes.map((b) => b.y));
      const maxX = Math.max(...boxes.map((b) => b.x + b.w));
      const maxY = Math.max(...boxes.map((b) => b.y + b.h));
      // Leave room for the dock: on the left in a wide board, along the bottom in a narrow one.
      const inset = w < 520 ? { l: 0, r: 0, t: 0, b: 64 } : { l: 80, r: 16, t: 0, b: 0 };
      const aw = w - inset.l - inset.r - FIT_PAD * 2;
      const ah = h - inset.t - inset.b - FIT_PAD * 2;
      const k = clamp(Math.min(aw / (maxX - minX), ah / (maxY - minY)), MIN_K, 1);
      const cx = inset.l + (w - inset.l - inset.r) / 2;
      const cy = inset.t + (h - inset.t - inset.b) / 2;
      return { k, x: cx - ((minX + maxX) / 2) * k, y: cy - ((minY + maxY) / 2) * k };
    },
    [],
  );
  const fit = useCallback(() => setView2(fitTo(latest.current.objects, size.w, size.h)), [fitTo, setView2, size.w, size.h]);

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // An empty board fits once a document comes from outside; what is drawn here never moves the view.
  const filled = doc.objects.length > 0;
  useLayoutEffect(() => {
    if (fitted.current === true || size.w === 0 || (!filled && fitted.current === "empty")) return;
    fitted.current = filled || "empty";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the fit needs the measured size
    if (viewportProp === undefined) setView2(fitTo(doc.objects, size.w, size.h));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once at the start and once when the first objects come; following the setter would loop on an empty board
  }, [size, filled]);

  const toWorld = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (e.clientX - r.left - v.x) / v.k, y: (e.clientY - r.top - v.y) / v.k };
  };
  const toScreen = useCallback((p: { x: number; y: number }) => ({ x: p.x * viewport.k + viewport.x, y: p.y * viewport.k + viewport.y }), [viewport]);

  const zoomAt = (cx: number, cy: number, factor: number) => {
    const v = viewRef.current;
    const k = clamp(v.k * factor, MIN_K, MAX_K);
    setView2({ k, x: cx - ((cx - v.x) / v.k) * k, y: cy - ((cy - v.y) / v.k) * k });
  };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.01));
      else setView2({ ...viewRef.current, x: viewRef.current.x - e.deltaX, y: viewRef.current.y - e.deltaY });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setView2]);

  /* ── selection helpers ── */

  const objs = doc.objects;
  const selObjs = selection.map((id) => byId(doc, id)).filter((o): o is BoardObject => !!o);
  const selBoxes = selObjs.map((o) => (o.type === "connector" ? routeBox(doc, o) : boxOf(doc, o))).filter((b): b is Box => !!b);
  const selBox: Box | null = selBoxes.length
    ? (() => {
        const x = Math.min(...selBoxes.map((b) => b.x));
        const y = Math.min(...selBoxes.map((b) => b.y));
        return { x, y, w: Math.max(...selBoxes.map((b) => b.x + b.w)) - x, h: Math.max(...selBoxes.map((b) => b.y + b.h)) - y };
      })()
    : null;

  const frameAt = (p: { x: number; y: number }, skip: Set<string>) => {
    for (let i = latest.current.objects.length - 1; i >= 0; i--) {
      const f = latest.current.objects[i]!;
      if (f.type !== "frame" || skip.has(f.id)) continue;
      const b = boxOf(latest.current, f)!;
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return f.id;
    }
    return null;
  };

  const patch = useCallback((id: string, p: Record<string, unknown>) => void commit([{ op: "update", id, patch: p }], { groupId: `edit-${id}` }), [commit]);

  const remove = (ids: string[]) => {
    if (readOnly || ids.length === 0) return;
    commit(ids.map((id) => ({ op: "remove", id }) as Op), { groupId: newId("del") });
    select([]);
  };
  const duplicate = (list: BoardObject[]) => {
    if (readOnly || list.length === 0) return;
    const map = new Map(list.map((o) => [o.id, newId(o.type.slice(0, 1))]));
    const copies = list.map((o) => {
      const copy = { ...o, id: map.get(o.id)!, ai: false, author: "user" } as BoardObject;
      if (!(o.frameId && map.has(o.frameId))) {
        copy.x += 24;
        copy.y += 24;
      }
      if (o.frameId && map.has(o.frameId)) copy.frameId = map.get(o.frameId);
      if (o.type === "connector") {
        const c = copy as Connector;
        for (const k of ["from", "to"] as const) {
          const e = c[k];
          if ("id" in e && map.has(e.id)) c[k] = { ...e, id: map.get(e.id)! };
        }
      }
      return copy;
    });
    commit(copies.map((object) => ({ op: "add", object }) as Op), { groupId: newId("dup") });
    select(copies.map((c) => c.id));
  };
  const order = (to: "front" | "back") => commit(selection.map((id) => ({ op: "reorder", id, to }) as Op), { groupId: newId("z") });

  /* ── pointer ── */

  const hit = (e: { target: EventTarget | null }) => {
    const el = (e.target as Element | null)?.closest?.("[data-id]");
    return el ? (el.getAttribute("data-id") as string) : null;
  };

  const makeObject = (t: KindTool, b: Box) => {
    const o = t.make?.(b);
    return o as BoardObject;
  };

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (editing) return;
    canvas.current?.focus({ preventScroll: true });
    const r = canvas.current!.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    const target = e.target as HTMLElement;
    const handle = target.closest<HTMLElement>("[data-handle]");
    const dot = target.closest<HTMLElement>("[data-dot]");
    const pan = e.button === 1 || tool === "hand" || space || e.pointerType === "touch" && tool === "hand";
    canvas.current!.setPointerCapture(e.pointerId);
    if (pan) {
      gesture.current = { kind: "pan", sx, sy, v: viewRef.current };
      return;
    }
    if (e.button !== 0 || readOnly) {
      if (readOnly) gesture.current = { kind: "pan", sx, sy, v: viewRef.current };
      return;
    }
    const w = toWorld(e);
    // The one selected object that is still on the board: someone else may have removed another.
    const one = selObjs.length === 1 ? byId(latest.current, selObjs[0]!.id) : undefined;
    const b = one && boxOf(latest.current, one);
    if (handle && one && b) {
      gesture.current = { kind: "resize", id: one.id, handle: handle.dataset.handle!, box: b, points: one.type === "pen" ? (one as { points: [number, number][] }).points : undefined, sx: w.x, sy: w.y, moved: false, group: newId("rs") };
      return;
    }
    if (dot && one) {
      gesture.current = { kind: "connect", from: { id: one.id, side: dot.dataset.dot as Side }, sx: w.x, sy: w.y };
      setGhost({ line: [toWorld(e), w] });
      return;
    }
    const t = tools.find((x) => x.id === tool);
    if (t?.mode === "draw") {
      gesture.current = { kind: "pen", pts: [[w.x, w.y]] };
      setGhost({ pen: [[w.x, w.y]] });
      return;
    }
    const id = hit(e);
    const obj = id ? byId(latest.current, id) : undefined;
    if (t?.mode === "connect") {
      if (obj && obj.type !== "connector") {
        gesture.current = { kind: "connect", from: { id: obj.id }, sx: w.x, sy: w.y };
        setGhost({ line: [w, w] });
      }
      return;
    }
    if (t?.mode === "box") {
      gesture.current = { kind: "create", tool: t, x: w.x, y: w.y };
      setGhost({ box: { x: w.x, y: w.y, w: 0, h: 0 } });
      return;
    }
    // Select tool.
    if (obj) {
      const next = e.shiftKey ? (selection.includes(obj.id) ? selection.filter((s) => s !== obj.id) : [...selection, obj.id]) : selection.includes(obj.id) ? selection : [obj.id];
      select(next);
      if (obj.locked || obj.type === "connector") return;
      const moving = next.filter((s) => !(byId(latest.current, s)?.frameId && next.includes(byId(latest.current, s)!.frameId!)));
      gesture.current = { kind: "move", ids: moving, start: Object.fromEntries(moving.map((s) => [s, { x: byId(latest.current, s)!.x, y: byId(latest.current, s)!.y }])), sx: w.x, sy: w.y, moved: false, group: newId("mv") };
      return;
    }
    gesture.current = { kind: "marquee", sx: w.x, sy: w.y, base: e.shiftKey ? selection : [] };
    if (!e.shiftKey) select([]);
    setGhost({ marquee: { x: w.x, y: w.y, w: 0, h: 0 } });
  };

  /** The drag under way, ended when its object was removed or locked meanwhile: by a key, by another person or by the AI. */
  const ongoing = (): Gesture | null => {
    const g = gesture.current;
    const id = g?.kind === "resize" ? g.id : g?.kind === "connect" && "id" in g.from ? g.from.id : null;
    const o = id === null ? undefined : byId(latest.current, id);
    if (id === null || (o && !(g?.kind === "resize" && o.locked))) return g;
    gesture.current = null;
    setGhost(null);
    return null;
  };

  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const g = ongoing();
    if (!g) return;
    const r = canvas.current!.getBoundingClientRect();
    const w = toWorld(e);
    if (g.kind === "pan") {
      setView2({ ...g.v, x: g.v.x + e.clientX - r.left - g.sx, y: g.v.y + e.clientY - r.top - g.sy });
    } else if (g.kind === "move") {
      const dx = w.x - g.sx;
      const dy = w.y - g.sy;
      if (!g.moved && Math.hypot(dx, dy) * viewRef.current.k < 3) return;
      g.moved = true;
      commit(g.ids.map((id) => ({ op: "move", id, x: g.start[id]!.x + dx, y: g.start[id]!.y + dy }) as Op), { groupId: g.group });
      const skip = new Set(g.ids);
      const first = byId(latest.current, g.ids[0]!);
      setDropId(g.ids.length === 1 && first && first.type !== "frame" ? frameAt(w, skip) : null);
    } else if (g.kind === "marquee") {
      const box = { x: Math.min(g.sx, w.x), y: Math.min(g.sy, w.y), w: Math.abs(w.x - g.sx), h: Math.abs(w.y - g.sy) };
      setGhost({ marquee: box });
      const inside = latest.current.objects.filter((o) => {
        const b = boxOf(latest.current, o);
        return b && b.x < box.x + box.w && b.x + b.w > box.x && b.y < box.y + box.h && b.y + b.h > box.y;
      });
      select([...new Set([...g.base, ...inside.map((o) => o.id)])]);
    } else if (g.kind === "resize") {
      const [hx, hy] = HANDLES.find(([n]) => n === g.handle)!.slice(1) as [number, number];
      const dx = w.x - g.sx;
      const dy = w.y - g.sy;
      if (!g.moved && Math.hypot(dx, dy) * viewRef.current.k < 3) return;
      g.moved = true;
      let { x, y, w: bw, h: bh } = g.box;
      if (hx === 0) {
        x += dx;
        bw -= dx;
      }
      if (hx === 1) bw += dx;
      if (hy === 0) {
        y += dy;
        bh -= dy;
      }
      if (hy === 1) bh += dy;
      // At least 24 across, or its own size when that is less: a flat pen stroke does not jump.
      const minW = Math.min(24, g.box.w);
      const minH = Math.min(24, g.box.h);
      if (bw < minW) {
        if (hx === 0) x -= minW - bw;
        bw = minW;
      }
      if (bh < minH) {
        if (hy === 0) y -= minH - bh;
        bh = minH;
      }
      const o = byId(latest.current, g.id)!;
      const at = absPos(latest.current, o);
      if (o.type === "text") bh = textHeight(canvas.current!, o.id, bw) ?? bh;
      // Placed from its frame's corner, when it lies in one.
      const p: Record<string, unknown> = { x: x - (at.x - o.x), y: y - (at.y - o.y), w: bw, h: bh };
      // A level or upright stroke has no height or width to scale by.
      if (g.points) p.points = g.points.map(([px, py]) => [g.box.w ? (px / g.box.w) * bw : px, g.box.h ? (py / g.box.h) * bh : py]);
      commit([{ op: "update", id: g.id, patch: p }, ...(o.type === "frame" ? keepInPlace(latest.current, o.id, x - at.x, y - at.y) : [])], { groupId: g.group });
    } else if (g.kind === "create") {
      setGhost({ box: { x: Math.min(g.x, w.x), y: Math.min(g.y, w.y), w: Math.abs(w.x - g.x), h: Math.abs(w.y - g.y) } });
    } else if (g.kind === "pen") {
      g.pts.push([w.x, w.y]);
      setGhost({ pen: g.pts.slice() });
    } else if (g.kind === "connect") {
      const start = "id" in g.from ? byId(latest.current, g.from.id) : undefined;
      const b = start ? boxOf(latest.current, start) : null;
      const from = b ? sidePoint(b, ("id" in g.from ? g.from.side : undefined) ?? facing(b, w)) : w;
      setGhost({ line: [from, w] });
    }
  };

  const onPointerCancel = (e: RPointerEvent<HTMLDivElement>) => {
    // The browser took the touch over: nobody let go on a target.
    if (gesture.current?.kind === "connect") gesture.current = null;
    onPointerUp(e);
  };

  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    const g = ongoing();
    gesture.current = null;
    setGhost(null);
    setDropId(null);
    if (!g) return;
    const w = toWorld(e);
    if (g.kind === "move" && g.moved) {
      const first = byId(latest.current, g.ids[0]!);
      if (g.ids.length === 1 && first && first.type !== "frame") {
        const target = frameAt(w, new Set(g.ids));
        if (target !== (first.frameId ?? null)) commit([{ op: "reparent", id: first.id, frameId: target }], { groupId: g.group });
      }
    } else if (g.kind === "create") {
      const dragged = Math.hypot(w.x - g.x, w.y - g.y) * viewRef.current.k > 6;
      const s = g.tool.size ?? { w: 150, h: 100 };
      const b: Box = dragged ? { x: Math.min(g.x, w.x), y: Math.min(g.y, w.y), w: Math.max(24, Math.abs(w.x - g.x)), h: Math.max(24, Math.abs(w.y - g.y)) } : { x: g.x - s.w / 2, y: g.y - s.h / 2, ...s };
      const object = makeObject(g.tool, b);
      const target = g.tool.id === "frame" ? null : frameAt({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, new Set());
      commit([{ op: "add", object }, ...(target ? [{ op: "reparent", id: object.id, frameId: target } as Op] : [])], { groupId: newId("add") });
      select([object.id]);
      setTool("select");
      if (g.tool.edit) setEditing(object.id);
    } else if (g.kind === "pen" && g.pts.length > 1) {
      const xs = g.pts.map((p) => p[0]);
      const ys = g.pts.map((p) => p[1]);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      const kind = kindMap.get("pen")!;
      const object = kind.create({ x, y, w: Math.max(2, Math.max(...xs) - x), h: Math.max(2, Math.max(...ys) - y), points: g.pts.map(([px, py]) => [px - x, py - y]) });
      commit([{ op: "add", object }], { groupId: newId("pen") });
    } else if (g.kind === "connect") {
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-id]")?.getAttribute("data-id");
      const o = under ? byId(latest.current, under) : undefined;
      const start = "id" in g.from ? byId(latest.current, g.from.id) : undefined;
      // Itself and the frame it lies in are the ground around it, not a target.
      const to: ConnectorEnd = o && o.type !== "connector" && o.id !== start?.id && o.id !== start?.frameId ? { id: o.id } : { x: w.x, y: w.y };
      // A press without a drag is not a connector.
      if ("id" in to || Math.hypot(w.x - g.sx, w.y - g.sy) * viewRef.current.k > 20) {
        const object = kindMap.get("connector")!.create({ x: 0, y: 0, w: 0, h: 0, from: g.from, to });
        commit([{ op: "add", object }], { groupId: newId("conn") });
        select([object.id]);
      }
    }
  };

  const onDoubleClick = (e: RPointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const id = hit(e);
    const o = id ? byId(doc, id) : undefined;
    if (o && kindMap.get(o.type)?.editable && !o.locked) {
      select([o.id]);
      setEditing(o.id);
    }
  };

  /* ── keyboard ── */

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editing) return;
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (e.key === " ") {
      setSpace(true);
      e.preventDefault();
      return;
    }
    if (mod && key === "z") (e.shiftKey ? redo : undo)();
    else if (mod && key === "a") select(latest.current.objects.map((o) => o.id));
    else if (mod && key === "d") duplicate(selObjs);
    else if (mod && key === "c") clipboard.current = selObjs;
    else if (mod && key === "v") {
      if (clipboard.current.length) duplicate(clipboard.current);
    } else if (readOnly) return;
    else if (e.key === "Delete" || e.key === "Backspace") remove(selection);
    else if (e.key === "Escape") {
      select([]);
      setTool("select");
    } else if (e.key === "Enter") {
      const o = selObjs[0];
      if (o && kindMap.get(o.type)?.editable && !o.locked) setEditing(o.id);
    } else if (e.key.startsWith("Arrow") && selection.length) {
      const step = e.shiftKey ? 10 : 1;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      const ids = selection.filter((s) => { const o = byId(latest.current, s); return o && o.type !== "connector" && !(o.frameId && selection.includes(o.frameId)); });
      commit(ids.map((id) => ({ op: "move", id, x: byId(latest.current, id)!.x + dx, y: byId(latest.current, id)!.y + dy }) as Op), { groupId: `nudge-${ids.join(",")}` });
    } else if (e.key === "[" || e.key === "]") commit(selection.map((id) => ({ op: "reorder", id, to: e.key === "[" ? (mod ? "back" : "backward") : mod ? "front" : "forward" }) as Op), { groupId: newId("z") });
    else if (e.key === "0") fit();
    else if (!mod) {
      if (key === "v") setTool("select");
      else if (key === "h") setTool("hand");
      else {
        const t = tools.find((x) => x.key === key);
        if (t) setTool(t.id);
        else return;
      }
    } else return;
    e.preventDefault();
  };

  // A file that is still being read when the board closes is not added: the app may show another board by then.
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);
  const onDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (readOnly) return;
    const at = toWorld(e);
    for (const file of Array.from(e.dataTransfer.files)) {
      const custom = kinds.find((k) => k.drop);
      if (file.type.startsWith("image/") && onImageFile) {
        const src = await onImageFile(file);
        if (gone.current) return;
        const object = kindMap.get("image")!.create({ x: at.x - 100, y: at.y - 75, w: 200, h: 150, src, alt: file.name });
        commit([{ op: "add", object }], { groupId: newId("img") });
      } else if (custom) {
        const object = await custom.drop!(file, at);
        if (gone.current) return;
        if (object) commit([{ op: "add", object }], { groupId: newId("drop") });
      }
    }
  };

  /* ── export ── */

  const exportSvg = useCallback(() => {
    const d = latest.current;
    const boxes = d.objects.map((o) => boxOf(d, o)).filter((b): b is Box => !!b);
    const minX = Math.min(...boxes.map((b) => b.x), 0) - 24;
    const minY = Math.min(...boxes.map((b) => b.y), 0) - 24;
    const maxX = Math.max(...boxes.map((b) => b.x + b.w), 100) + 24;
    const maxY = Math.max(...boxes.map((b) => b.y + b.h), 100) + 24;
    const body = d.objects
      .map((o) => {
        if (o.type === "connector") {
          const route = routeConnector(d, o as Connector);
          return route ? `<path d="${route.points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("")}" fill="none" stroke="#52525b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#a)"/>` : "";
        }
        return kindMap.get(o.type)?.svg(o as never, absPos(d, o)) ?? "";
      })
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" width="${maxX - minX}" height="${maxY - minY}"><defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1l8 4-8 4" fill="none" stroke="#52525b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs><rect x="${minX}" y="${minY}" width="${maxX - minX}" height="${maxY - minY}" fill="#fff"/>${body}</svg>`;
  }, [kindMap]);

  const exportPng = useCallback(async () => {
    const svg = exportSvg();
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("svg"));
        img.src = url;
      });
      const c = document.createElement("canvas");
      c.width = img.width * 2;
      c.height = img.height * 2;
      const ctx = c.getContext("2d");
      ctx?.scale(2, 2);
      ctx?.drawImage(img, 0, 0);
      return await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }, [exportSvg]);

  const download = (blob: Blob | null, name: string) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  useImperativeHandle(
    ref,
    () => ({
      apply: (ops, opts) => void commit(ops, opts),
      undo,
      redo,
      undoGroup,
      fit,
      exportPng,
      exportSvg,
    }),
    [commit, undo, redo, undoGroup, fit, exportPng, exportSvg],
  );

  /* ── render ── */

  const k = viewport.k;
  // Only what arrives once the board has its size plays in; what was there from the start is just there.
  const isFresh = (id: string) => size.w > 0 && !initial.has(id);
  const sized = objs.filter((o): o is BoardObject & { w: number; h: number } => o.type !== "connector" && "w" in o);
  const connectors = objs.filter((o): o is Connector => o.type === "connector");
  const single = selObjs.length === 1 ? selObjs[0]! : null;
  const sKind = single ? kindMap.get(single.type) : undefined;
  const canResize = !!single && !readOnly && !single.locked && single.type !== "connector" && sKind?.resize !== "none";
  // The dots a connector is dragged from; the bar above the selection leaves room for the top one.
  const hasDots = !!single && !readOnly && single.type !== "connector" && single.type !== "pen";
  const screenBox = selBox ? { ...toScreen(selBox), w: selBox.w * k, h: selBox.h * k } : null;
  const actions = sKind?.actions ?? [];
  const noteSel = selObjs.length > 0 && selObjs.every((o) => o.type === "note");
  const cursor = tool === "hand" || space ? "grab" : tool === "select" ? "default" : "crosshair";

  // Minimap: the content and the view, scaled to fit.
  const MW = 168;
  const MH = 108;
  const mm = (() => {
    const boxes = objs.map((o) => ({ ...boxOf(doc, o), frame: o.type === "frame" })).filter((b): b is Box & { frame: boolean } => b.w !== undefined);
    const vb = { x: -viewport.x / k, y: -viewport.y / k, w: size.w / k, h: size.h / k };
    const all = [...boxes, vb];
    const x0 = Math.min(...all.map((b) => b.x));
    const y0 = Math.min(...all.map((b) => b.y));
    const x1 = Math.max(...all.map((b) => b.x + b.w));
    const y1 = Math.max(...all.map((b) => b.y + b.h));
    const s = 0.895 * Math.min((MW - 14) / Math.max(1, x1 - x0), (MH - 14) / Math.max(1, y1 - y0));
    const ox = (MW - (x1 - x0) * s) / 2 - x0 * s;
    const oy = (MH - (y1 - y0) * s) / 2 - y0 * s;
    return { s, ox, oy, vb, boxes };
  })();
  const onMinimap = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.type === "pointermove" && e.buttons !== 1) return;
    const r = e.currentTarget.getBoundingClientRect();
    const wx = (e.clientX - r.left - mm.ox) / mm.s;
    const wy = (e.clientY - r.top - mm.oy) / mm.s;
    setView2({ ...viewRef.current, x: size.w / 2 - wx * k, y: size.h / 2 - wy * k });
  };

  const toolBtn = (id: string, label: string, key: string | undefined, icon: ReactNode) => {
    const on = tool === id;
    const button = (
      <button
        key={id}
        type="button"
        aria-label={label}
        aria-pressed={on}
        onClick={() => setTool(id)}
        className={cn(
          BTN,
          phone ? "h-10 min-w-0 max-w-10 flex-1 not-disabled:hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)]" : "size-9 shrink-0 pointer-coarse:size-11",
          on && "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_12%,transparent)] text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--primary))_30%,transparent)]",
          focusRing,
        )}
      >
        <Svg>{icon}</Svg>
      </button>
    );
    return phone ? (
      button
    ) : (
      <Tooltip key={id} content={key ? `${label} (${key.toUpperCase()})` : label} side="right">
        {button}
      </Tooltip>
    );
  };

  return (
    <div data-slot="ai-whiteboard" data-tool={tool} className={cn("relative isolate overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)} style={{ height: "var(--su-demo-h, 560px)", ...style }}>
      <div
        ref={canvas}
        role="application"
        aria-label="Whiteboard"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => e.key === " " && setSpace(false)}
        onBlur={() => setSpace(false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onDoubleClick={onDoubleClick}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className="absolute inset-0 touch-none rounded-[inherit] outline-none select-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)]"
        style={{ cursor, backgroundSize: `${GRID * k}px ${GRID * k}px`, backgroundPosition: `${viewport.x}px ${viewport.y}px`, ...(k < 0.5 ? { backgroundImage: "none" } : null) }}
      >
        <div className="absolute top-0 left-0 origin-top-left will-change-transform" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${k})` }}>
          {sized.map((o) => (
            <ObjectView key={o.id} o={o} doc={doc} kind={kindMap.get(o.type)} selected={selection.includes(o.id)} editing={editing === o.id} fresh={isFresh(o.id)} ring={dropId === o.id} readOnly={readOnly} locked={!!o.locked} onPatch={patch} onDone={() => setEditing(null)} />
          ))}
          <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden>
            <defs>
              <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
                <path d="M1 1l8 4-8 4" fill="none" stroke="context-stroke" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </marker>
            </defs>
            {connectors.map((c) => (
              <ConnectorView key={c.id} c={c} doc={doc} arrow={arrow} fresh={isFresh(c.id)} selected={selection.includes(c.id)} />
            ))}
            {ghost?.line && <path d={`M${ghost.line[0].x} ${ghost.line[0].y}L${ghost.line[1].x} ${ghost.line[1].y}`} fill="none" stroke="var(--su-accent, var(--primary))" strokeWidth={1.8 / k} strokeDasharray={`${6 / k} ${4 / k}`} />}
            {ghost?.pen && <path d={ghost.pen.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("")} fill="none" stroke="var(--foreground)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
          {ghost?.box && <div className="pointer-events-none absolute rounded-md ring-1 ring-[color:var(--su-accent,var(--primary))]" style={{ left: ghost.box.x, top: ghost.box.y, width: ghost.box.w, height: ghost.box.h }} />}
          {ghost?.marquee && <div className="pointer-events-none absolute bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_8%,transparent)] ring-1 ring-[color:var(--su-accent,var(--primary))]" style={{ left: ghost.marquee.x, top: ghost.marquee.y, width: ghost.marquee.w, height: ghost.marquee.h }} />}
        </div>
      </div>

      {renderOverlay && <div className="pointer-events-none absolute inset-0 overflow-hidden">{renderOverlay({ viewport, toScreen, size })}</div>}

      {screenBox && !editing && (
        <>
          {/* Beside the board, not in it: a press on a handle or a dot has to be handed to the board, which then follows the
              drag. The board also keeps the focus, so undo and the arrow keys work after it. */}
          <div onPointerDown={onPointerDown} onMouseDown={(e) => e.preventDefault()} className="pointer-events-none absolute top-0 left-0" style={{ transform: `translate(${screenBox.x}px, ${screenBox.y}px)`, width: screenBox.w, height: screenBox.h }}>
            {single?.type !== "connector" && <div className="absolute inset-0 rounded-[3px] ring-1 ring-[color:var(--su-accent,var(--primary))]" />}
            {canResize &&
              HANDLES.filter(([, , fy]) => sKind?.resize !== "width" || fy === 0.5).map(([name, fx, fy]) => (
                <span key={name} data-handle={name} className="pointer-events-auto absolute size-2.5 -translate-x-1/2 -translate-y-1/2 touch-none rounded-[3px] bg-card ring-1 ring-[color:var(--su-accent,var(--primary))] pointer-coarse:size-4" style={{ left: fx * screenBox.w, top: fy * screenBox.h, cursor: `${name}-resize` }} />
              ))}
            {hasDots && DOTS.map(([side, fx, fy]) => (
              <span
                key={side}
                data-dot={side}
                title="Drag to connect"
                className="pointer-events-auto absolute size-3.5 -translate-x-1/2 -translate-y-1/2 cursor-crosshair touch-none rounded-full bg-[color:var(--su-accent,var(--primary))] opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-70"
                style={{ left: fx * screenBox.w + (fx === 0 ? -16 : fx === 1 ? 16 : 0), top: fy * screenBox.h + (fy === 0 ? -16 : fy === 1 ? 16 : 0) }}
              />
            ))}
          </div>
          {!readOnly && (
            <div role="toolbar" aria-label="Selection" className={cn("absolute z-10 flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-sm", phone ? "inset-x-3 bottom-16 justify-center" : "-translate-y-full")} style={phone ? undefined : { left: screenBox.x, top: Math.max(screenBox.y - (hasDots ? 28 : 12), 52) }}>
              {noteSel && (
                <div className="flex items-center gap-1 px-1.5">
                  {(Object.entries(NOTE_COLORS) as [NoteColor, (typeof NOTE_COLORS)[NoteColor]][]).map(([key, c]) => (
                    <button key={key} type="button" aria-label={`Colour ${c.label}`} onClick={() => commit(selection.map((id) => ({ op: "update", id, patch: { color: key } }) as Op), { groupId: newId("col") })} className={cn("size-5 rounded-full ring-1 ring-black/10 transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) hover:ring-2 hover:ring-black/25 pointer-coarse:size-7", c.swatch, focusRing)} />
                  ))}
                </div>
              )}
              {actions.map((a) => (
                <IconButton key={a.id} label={a.label} onClick={() => single && patchAction(a.run(single) as Record<string, unknown> | void, single.id)}>
                  <Svg>{a.icon}</Svg>
                </IconButton>
              ))}
              <IconButton label="Bring to front" onClick={() => order("front")}>
                <Svg><path d="M7 7h9v9H7z M4 4h6v3" /></Svg>
              </IconButton>
              <IconButton label="Send to back" onClick={() => order("back")}>
                <Svg><path d="M4 4h9v9H4z M10 16h6v-6" /></Svg>
              </IconButton>
              <IconButton label="Duplicate" onClick={() => duplicate(selObjs)}>
                <Svg><path d="M7 7h9v9H7zM4 13V4h9" /></Svg>
              </IconButton>
              <IconButton label="Delete" onClick={() => remove(selection)}>
                <Svg><path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" /></Svg>
              </IconButton>
            </div>
          )}
        </>
      )}

      {!readOnly && (
        <div role="toolbar" aria-label="Whiteboard tools" aria-orientation={phone ? "horizontal" : "vertical"} className={cn("absolute z-10 flex rounded-xl border border-border bg-card shadow-sm", phone ? "inset-x-3 bottom-3 gap-0 p-0.5" : "top-1/2 left-3 -translate-y-1/2 flex-col gap-0.5 p-1")}>
          <TooltipGroup>
            {!phone && <TooltipGroupHighlight />}
            {toolbar?.before}
            {toolBtn("select", "Select", "v", SELECT_ICON)}
            {toolBtn("hand", "Hand", "h", HAND_ICON)}
            {tools.map((t) => toolBtn(t.id, t.label, t.key, t.icon))}
            {toolbar?.after}
          </TooltipGroup>
        </div>
      )}

      <div data-slot="whiteboard-bar" className="absolute top-3 right-3 z-10 flex gap-0.5 rounded-xl border border-border bg-card p-1 shadow-sm">
        <IconButton label="Undo" onClick={undo} disabled={!can.undo || readOnly}>
          <Svg><path d="M7 5L3.5 8.5 7 12M4 8.5h8a4 4 0 010 8H9" /></Svg>
        </IconButton>
        <IconButton label="Redo" onClick={redo} disabled={!can.redo || readOnly}>
          <Svg><path d="M13 5l3.5 3.5L13 12M16 8.5H8a4 4 0 000 8h3" /></Svg>
        </IconButton>
        <IconButton label="Zoom to fit" onClick={fit}>
          <Svg><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" /></Svg>
        </IconButton>
        <span className="flex w-11 items-center justify-center text-[11.5px] text-muted-foreground tabular-nums" aria-label="Zoom">
          {Math.round(k * 100)}%
        </span>
        <span aria-hidden className="mx-0.5 my-1.5 w-px bg-border" />
        <IconButton label="Export as PNG" onClick={() => void exportPng().then((b) => download(b, "board.png"))} className="w-auto px-2 text-[12px] font-medium">
          PNG
        </IconButton>
        <IconButton label="Export as SVG" onClick={() => download(new Blob([exportSvg()], { type: "image/svg+xml" }), "board.svg")} className="w-auto px-2 text-[12px] font-medium">
          SVG
        </IconButton>
      </div>

      {!phone && <div role="img" aria-label="Board overview" data-slot="whiteboard-minimap" onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), onMinimap(e))} onPointerMove={onMinimap} className={cn("absolute right-3 z-10 cursor-pointer touch-none overflow-hidden rounded-xl border border-border bg-card shadow-sm", phone ? "bottom-16" : "bottom-3")} style={{ width: MW, height: MH }}>
        <svg width={MW} height={MH} aria-hidden>
          {mm.boxes.map((b, i) => (
            <rect key={i} x={b.x * mm.s + mm.ox} y={b.y * mm.s + mm.oy} width={Math.max(2, b.w * mm.s)} height={Math.max(2, b.h * mm.s)} rx="1.5" fill={b.frame ? "none" : "color-mix(in srgb, var(--foreground) 38%, transparent)"} stroke={b.frame ? "color-mix(in srgb, var(--foreground) 22%, transparent)" : "none"} />
          ))}
          <rect x={mm.vb.x * mm.s + mm.ox} y={mm.vb.y * mm.s + mm.oy} width={mm.vb.w * mm.s} height={mm.vb.h * mm.s} rx="2" fill="none" stroke="var(--border)" strokeWidth="1" />
        </svg>
      </div>}
    </div>
  );

  function patchAction(p: Record<string, unknown> | void, id: string) {
    if (p) patch(id, p);
  }
}

/** The board as lines a model can read: what is where, who made it, what the text says. */
export function boardToContext(doc: BoardDoc, kinds: AnyKind[] = builtinKinds): string {
  const map = new Map(kinds.map((k) => [k.type, k]));
  return doc.objects.map((o) => `${map.get(o.type)?.context(o as never) ?? `${o.type} ${o.id}`}${o.ai ? " [by AI]" : ""}`).join("\n");
}

export default Whiteboard;
