"use client";

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { Tooltip, TooltipGroup, TooltipGroupHighlight } from "@/components/ui/some-uiux/tooltip";
import { cn } from "@/lib/some-uiux/utils";
import { BOARD_CSS, ConnectorLayer, ObjectView, SWATCH_CLASS } from "./board-objects";
import { boardToPng, boardToSvg, download } from "./board-export";
import { applyOps, boxOf, byId, connectorPoints, contentBox, fitBox, frameAt, isConnector, isEndRef, isSized, newId, NOTE_COLORS, overlaps, toBoard, toScreen, unionBox, viewBox, withDependents, zoomAt, type ApplyOptions, type ApplyResult, type BoardDoc, type BoardObject, type BoardOp, type Box, type ConnectorObject, type NoteColor, type SizedObject, type Viewport } from "./whiteboard-model";

export type ToolId = "select" | "hand" | "note" | "rect" | "ellipse" | "diamond" | "text" | "frame" | "connector" | "pen";

export interface ChangeMeta {
  author: string;
  /** Ops with the same group undo as one step. */
  group: string;
  ops: BoardOp[];
  inverse: BoardOp[];
  touched: string[];
  kind: "apply" | "undo" | "redo";
}

export interface WhiteboardApplyOptions extends ApplyOptions {
  /** false: change the document without an undo step (marking an AI run kept). */
  record?: boolean;
}

export interface WhiteboardHandle {
  apply(ops: BoardOp[], opts?: WhiteboardApplyOptions): ApplyResult;
  undo(): void;
  redo(): void;
  undoGroup(group: string): void;
  fit(): void;
  /** Pans (and zooms out when needed) so the box is in view. */
  reveal(box: Box): void;
  getDoc(): BoardDoc;
  getView(): Box;
  getViewport(): Viewport;
  getSelection(): string[];
  select(ids: string[]): void;
  exportSvg(): string;
  exportPng(): Promise<Blob | null>;
}

export interface OverlayArgs {
  viewport: Viewport;
  toScreen: (p: { x: number; y: number }) => { x: number; y: number };
  size: { w: number; h: number };
}

export interface WhiteboardProps {
  doc: BoardDoc;
  onChange?: (doc: BoardDoc, meta: ChangeMeta) => void;
  viewport?: Viewport;
  onViewportChange?: (v: Viewport) => void;
  /** Start here when the viewport is not controlled. Default { x: 40, y: 24, k: 1 }. */
  defaultViewport?: Viewport;
  /** Fit the content once the board has a size. */
  fitOnMount?: boolean;
  onSelectionChange?: (ids: string[]) => void;
  /** Drawn above the objects in screen space, never takes the pointer. For cursors and bars. */
  renderOverlay?: (args: OverlayArgs) => ReactNode;
  readOnly?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<WhiteboardHandle>;
}

/** Below this width the tool rail sits at the bottom and the minimap goes. */
export const NARROW = 520;

const TOOLS: { id: ToolId; label: string; key: string; icon: ReactNode }[] = [
  { id: "select", label: "Select", key: "V", icon: <path d="M5 3l12 7-5.5 1.6L9 17z" /> },
  { id: "hand", label: "Hand", key: "H", icon: <path d="M6.5 11V6a1 1 0 012 0v4M8.5 10V4a1 1 0 012 0v6M10.5 10V5a1 1 0 012 0v5M12.5 10V7a1 1 0 012 0v5.5c0 3-2 4.5-4.5 4.5S6 16 5 14l-1.6-3a1 1 0 011.6-1l1.5 2" /> },
  { id: "note", label: "Sticky note", key: "N", icon: <path d="M4 4h12v8l-4 4H4zM12 16v-4h4" /> },
  { id: "rect", label: "Rectangle", key: "R", icon: <rect x="3.5" y="5" width="13" height="10" rx="2" /> },
  { id: "ellipse", label: "Ellipse", key: "O", icon: <ellipse cx="10" cy="10" rx="7" ry="5" /> },
  { id: "diamond", label: "Diamond", key: "D", icon: <path d="M10 3l7 7-7 7-7-7z" /> },
  { id: "text", label: "Text", key: "T", icon: <path d="M5 5h10M10 5v11M8 16h4" /> },
  { id: "frame", label: "Frame", key: "F", icon: <path d="M6 3v14M14 3v14M3 6h14M3 14h14" /> },
  { id: "connector", label: "Connector", key: "C", icon: <path d="M4 15c0-6 12-2 12-9M13 6h3v3" /> },
  { id: "pen", label: "Pen", key: "P", icon: <path d="M4 16l1-4 8-8 3 3-8 8zM11 6l3 3" /> },
];

const BTN =
  "relative inline-flex size-9 shrink-0 items-center justify-center rounded-[9px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) not-disabled:hover:text-foreground disabled:opacity-40 pointer-coarse:size-11 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const BTN_HOVER = "not-disabled:hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)]";
const PANEL = "absolute z-10 flex rounded-xl border border-border bg-card shadow-sm";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function BarButton({ label, path, disabled, onClick }: { label: string; path: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className={cn(BTN, BTN_HOVER)}>
      <Icon>
        <path d={path} />
      </Icon>
    </button>
  );
}

interface Entry {
  group: string;
  author: string;
  forward: BoardOp[];
  inverse: BoardOp[];
}
type Pt = { x: number; y: number };
type Draft = { kind: "box"; tool: ToolId; box: Box } | { kind: "line"; a: Pt; b: Pt; target?: string } | { kind: "pen"; pts: Pt[] } | { kind: "marquee"; box: Box } | null;
type Drag =
  | { kind: "pan"; sx: number; sy: number; v0: Viewport }
  | { kind: "move"; ids: string[]; last: Pt; start: Pt; moved: boolean; group: string }
  | { kind: "resize"; id: string; handle: string; box0: Box; group: string }
  | { kind: "marquee"; start: Pt; base: string[] }
  | { kind: "create"; tool: ToolId; start: Pt }
  | { kind: "connect"; from: Pt; fromId?: string }
  | { kind: "pen"; pts: Pt[] }
  | null;

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
const HANDLE_CURSOR: Record<string, string> = { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize" };
const MIN_SIZE = 16;

const EDITABLE: Record<string, "text" | "title" | "src" | "label"> = { note: "text", shape: "text", text: "text", frame: "title", math: "src", connector: "label" };

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** The topmost object under a board point: connectors first, then sized objects (a frame only by its title bar). */
function hitTest(doc: BoardDoc, p: Pt, tol: number, skip?: Set<string>): BoardObject | undefined {
  const map = byId(doc);
  for (let i = doc.objects.length - 1; i >= 0; i--) {
    const o = doc.objects[i];
    if (!isConnector(o) || skip?.has(o.id)) continue;
    const pts = connectorPoints(o, map);
    for (let j = 1; j < pts.length; j++) if (segDist(p, pts[j - 1], pts[j]) <= tol) return o;
  }
  for (let i = doc.objects.length - 1; i >= 0; i--) {
    const o = doc.objects[i];
    if (isConnector(o) || skip?.has(o.id)) continue;
    const hitBox = o.type === "frame" ? { x: o.x, y: o.y, w: o.w, h: Math.min(30, o.h) } : { x: o.x, y: o.y, w: o.w, h: o.h };
    if (p.x >= hitBox.x - tol && p.x <= hitBox.x + hitBox.w + tol && p.y >= hitBox.y - tol && p.y <= hitBox.y + hitBox.h + tol) return o;
  }
  return undefined;
}

/** The ids that move with these: frame contents, nested. Connectors only when picked themselves. */
function movers(doc: BoardDoc, ids: string[]): string[] {
  const out = new Set(ids);
  let grew = true;
  while (grew) {
    grew = false;
    for (const o of doc.objects) {
      if (out.has(o.id) || !o.frameId || !out.has(o.frameId) || isConnector(o)) continue;
      out.add(o.id);
      grew = true;
    }
  }
  return doc.objects.filter((o) => out.has(o.id)).map((o) => o.id);
}

function cloneObjects(doc: BoardDoc, ids: string[], offset: number): BoardObject[] {
  const set = new Set(withDependents(doc, ids).filter((id) => ids.includes(id) || doc.objects.find((o) => o.id === id && isConnector(o))));
  const remap = new Map<string, string>();
  const picked = doc.objects.filter((o) => set.has(o.id));
  for (const o of picked) remap.set(o.id, newId(o.type[0]));
  const out: BoardObject[] = [];
  for (const o of picked) {
    if (isConnector(o)) {
      const end = (e: ConnectorObject["from"]) => (isEndRef(e) ? (remap.has(e.id) ? { ...e, id: remap.get(e.id)! } : null) : { x: e.x + offset, y: e.y + offset });
      const from = end(o.from);
      const to = end(o.to);
      if (from && to) out.push({ ...o, id: remap.get(o.id)!, from, to, ai: false });
    } else out.push({ ...o, id: remap.get(o.id)!, x: o.x + offset, y: o.y + offset, frameId: o.frameId && remap.get(o.frameId), ai: false } as BoardObject);
  }
  return out;
}

export function Whiteboard({ doc, onChange, viewport, onViewportChange, defaultViewport, fitOnMount, onSelectionChange, renderOverlay, readOnly, label = "Whiteboard", className, style, ref }: WhiteboardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const sizeRef = useRef(size);
  const narrow = size.w > 0 && size.w < NARROW;

  const docRef = useRef(doc);
  const onChangeRef = useRef(onChange);
  const [initialIds] = useState(() => new Set(doc.objects.map((o) => o.id)));

  // Viewport
  const [vpState, setVpState] = useState<Viewport>(defaultViewport ?? { x: 40, y: 24, k: 1 });
  const vp = viewport ?? vpState;
  const vpRef = useRef(vp);
  const [smooth, setSmooth] = useState(false);
  const smoothTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const setVp = useCallback(
    (v: Viewport, animated = false) => {
      vpRef.current = v;
      if (!viewport) setVpState(v);
      onViewportChange?.(v);
      if (animated) {
        setSmooth(true);
        clearTimeout(smoothTimer.current);
        smoothTimer.current = setTimeout(() => setSmooth(false), 360);
      }
    },
    [viewport, onViewportChange],
  );
  useEffect(() => () => clearTimeout(smoothTimer.current), []);

  const [tool, setToolState] = useState<ToolId>("select");
  const toolRef = useRef(tool);
  const setTool = useCallback((t: ToolId) => {
    toolRef.current = t;
    setToolState(t);
  }, []);
  const [sel, setSelState] = useState<string[]>([]);
  const selRef = useRef(sel);
  const select = useCallback(
    (ids: string[]) => {
      selRef.current = ids;
      setSelState(ids);
      onSelectionChange?.(ids);
    },
    [onSelectionChange],
  );
  const [editing, setEditing] = useState<{ id: string; fresh?: boolean } | null>(null);
  const [draft, setDraft] = useState<Draft>(null);
  const [dropFrame, setDropFrame] = useState<string | null>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const spaceRef = useRef(false);
  const drag = useRef<Drag>(null);
  // An object is being moved or resized: the selection's bar stays out of the way.
  const [dragging, setDragging] = useState(false);
  const clipboard = useRef<BoardObject[]>([]);

  // What pointer handlers and the handle read. Written as each render reaches the screen, so an event never sees an
  // older value; the setters above also write them at once, for the next event of the same tick.
  useLayoutEffect(() => {
    sizeRef.current = size;
    onChangeRef.current = onChange;
    vpRef.current = vp;
    toolRef.current = tool;
    selRef.current = sel;
  });
  // The document: the prop is the truth, but ops applied in the same tick must see each other.
  useLayoutEffect(() => {
    docRef.current = doc;
  }, [doc]);
  // True once the start view is set, or somebody draws; "empty" after the start view of a board with nothing on it.
  const fitted = useRef<boolean | "empty">(false);

  // History
  const hist = useRef<{ undo: Entry[]; redo: Entry[] }>({ undo: [], redo: [] });
  const [can, setCan] = useState({ undo: false, redo: false });
  const historyChanged = useCallback(() => setCan({ undo: hist.current.undo.length > 0, redo: hist.current.redo.length > 0 }), []);
  const emit = useCallback((res: ApplyResult, author: string, group: string, kind: ChangeMeta["kind"]) => {
    docRef.current = res.doc;
    fitted.current = true;
    onChangeRef.current?.(res.doc, { author, group, ops: res.applied, inverse: res.inverse, touched: res.touched, kind });
  }, []);

  const apply = useCallback(
    (ops: BoardOp[], o: WhiteboardApplyOptions = {}): ApplyResult => {
      const author = o.author ?? "human";
      const res = applyOps(docRef.current, ops, { author });
      if (!res.applied.length) return res;
      const group = o.groupId ?? newId("g");
      if (o.record !== false) {
        const top = hist.current.undo[hist.current.undo.length - 1];
        if (top && top.group === group && top.author === author) {
          top.forward = [...top.forward, ...res.applied];
          top.inverse = [...res.inverse, ...top.inverse];
        } else hist.current.undo.push({ group, author, forward: res.applied, inverse: res.inverse });
        hist.current.redo = [];
        historyChanged();
      }
      emit(res, author, group, "apply");
      return res;
    },
    [emit, historyChanged],
  );

  const undo = useCallback(() => {
    const h = hist.current;
    const group = h.undo[h.undo.length - 1]?.group;
    if (!group) return;
    while (h.undo.length && h.undo[h.undo.length - 1].group === group) {
      const e = h.undo.pop()!;
      emit(applyOps(docRef.current, e.inverse, { author: "human" }), e.author, group, "undo");
      h.redo.push(e);
    }
    historyChanged();
  }, [emit, historyChanged]);

  const redo = useCallback(() => {
    const h = hist.current;
    const group = h.redo[h.redo.length - 1]?.group;
    if (!group) return;
    while (h.redo.length && h.redo[h.redo.length - 1].group === group) {
      const e = h.redo.pop()!;
      emit(applyOps(docRef.current, e.forward, { author: e.author }), e.author, group, "redo");
      h.undo.push(e);
    }
    historyChanged();
  }, [emit, historyChanged]);

  const undoGroup = useCallback(
    (group: string) => {
      const h = hist.current;
      const mine = h.undo.filter((e) => e.group === group);
      if (!mine.length) return;
      h.undo = h.undo.filter((e) => e.group !== group);
      for (const e of mine.reverse()) emit(applyOps(docRef.current, e.inverse, { author: "human" }), e.author, group, "undo");
      historyChanged();
    },
    [emit, historyChanged],
  );

  const insets = useCallback(() => (sizeRef.current.w > 0 && sizeRef.current.w < NARROW ? { top: 8, right: 8, bottom: 64, left: 8 } : { top: 64, right: 12, bottom: 12, left: 72 }), []);
  const fit = useCallback(() => {
    const box = contentBox(docRef.current);
    setVp(fitBox(box, sizeRef.current, { maxK: 1, inset: sizeRef.current.w > 0 && sizeRef.current.w < NARROW ? { bottom: 64 } : {} }), true);
  }, [setVp]);

  const reveal = useCallback(
    (box: Box) => {
      const s = sizeRef.current;
      if (!s.w) return;
      const area = insets();
      const left = area.left;
      const top = area.top;
      const right = s.w - area.right;
      const bottom = s.h - area.bottom;
      let v = vpRef.current;
      if (box.w * v.k > right - left - 24 || box.h * v.k > bottom - top - 24) {
        const k = Math.max(0.1, Math.min(v.k, (right - left - 48) / box.w, (bottom - top - 48) / box.h));
        v = { ...v, k };
      }
      const sx = box.x * v.k + v.x;
      const sy = box.y * v.k + v.y;
      const m = 24;
      let dx = 0;
      let dy = 0;
      if (sx < left + m) dx = left + m - sx;
      else if (sx + box.w * v.k > right - m) dx = right - m - (sx + box.w * v.k);
      if (sy < top + m) dy = top + m - sy;
      else if (sy + box.h * v.k > bottom - m) dy = bottom - m - (sy + box.h * v.k);
      if (!dx && !dy && v.k === vpRef.current.k) return;
      setVp({ x: v.x + dx, y: v.y + dy, k: v.k }, true);
    },
    [insets, setVp],
  );

  useImperativeHandle(
    ref,
    () => ({
      apply,
      undo,
      redo,
      undoGroup,
      fit,
      reveal,
      getDoc: () => docRef.current,
      getView: () => viewBox(vpRef.current, sizeRef.current),
      getViewport: () => vpRef.current,
      getSelection: () => selRef.current,
      select,
      exportSvg: () => boardToSvg(docRef.current).svg,
      exportPng: () => boardToPng(docRef.current),
    }),
    [apply, undo, redo, undoGroup, fit, reveal, select],
  );

  // Size, and the first fit
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // An empty board fits once a document comes from outside; what is drawn here never moves the view.
  const filled = doc.objects.length > 0;
  useLayoutEffect(() => {
    if (fitOnMount && fitted.current !== true && size.w > 0 && (filled || !fitted.current)) {
      fitted.current = filled || "empty";
      setVp(fitBox(contentBox(docRef.current), size, { maxK: 1, inset: size.w < NARROW ? { bottom: 64 } : {} }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once at the start and once when the first objects come; following the setter would loop on an empty board
  }, [fitOnMount, size, filled]);

  // Drop selected ids that no longer exist
  useEffect(() => {
    const ids = new Set(doc.objects.map((o) => o.id));
    if (selRef.current.some((id) => !ids.has(id))) select(selRef.current.filter((id) => ids.has(id)));
  }, [doc, select]);
  if (editing && !doc.objects.some((o) => o.id === editing.id)) setEditing(null);

  // Wheel: pan, or zoom about the pointer with Ctrl or Cmd
  useEffect(() => {
    const el = rootRef.current?.querySelector<HTMLElement>("[data-canvas]");
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const v = vpRef.current;
      if (e.ctrlKey || e.metaKey) setVp(zoomAt(v, v.k * Math.exp(-e.deltaY * 0.0025), { x: e.clientX - r.left, y: e.clientY - r.top }));
      else setVp({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setVp]);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = rootRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const at = (e: { clientX: number; clientY: number }) => toBoard(vpRef.current, local(e));

  const commitEdit = useCallback(
    (id: string, value: string, fresh?: boolean) => {
      setEditing(null);
      const o = docRef.current.objects.find((x) => x.id === id);
      if (!o) return;
      const field = EDITABLE[o.type];
      if (!field) return;
      const group = `edit-${id}`;
      if (fresh && !value.trim() && (o.type === "text" || o.type === "note")) {
        apply([{ op: "remove", id }], { groupId: group });
        return;
      }
      const cur = (o as unknown as Record<string, string | undefined>)[field] ?? "";
      if (cur !== value) apply([{ op: "update", id, patch: { [field]: value } as Partial<BoardObject> }], { groupId: group });
    },
    [apply],
  );

  const create = (tool: ToolId, box: Box, clicked: boolean) => {
    const d = docRef.current;
    let o: BoardObject;
    const mk = (w: number, h: number) => ({ x: clicked ? box.x - w / 2 : box.x, y: clicked ? box.y - h / 2 : box.y, w: clicked ? w : Math.max(MIN_SIZE, box.w), h: clicked ? h : Math.max(MIN_SIZE, box.h) });
    if (tool === "note") o = { type: "note", id: newId("n"), ...mk(168, 112), text: "", color: "yellow" };
    else if (tool === "frame") o = { type: "frame", id: newId("f"), ...mk(320, 220), title: "Frame" };
    else if (tool === "text") o = { type: "text", id: newId("t"), x: box.x, y: box.y, w: clicked ? 200 : Math.max(60, box.w), h: 28, text: "" };
    else o = { type: "shape", id: newId("s"), shape: tool === "ellipse" ? "ellipse" : tool === "diamond" ? "diamond" : "rect", ...mk(140, 90), text: "" };
    const target = o.type === "frame" ? null : frameAt(d, { x: o.x, y: o.y, w: (o as SizedObject).w, h: (o as SizedObject).h }, new Set());
    if (target) o = { ...o, frameId: target } as BoardObject;
    apply([{ op: "add", object: o }]);
    select([o.id]);
    setTool("select");
    if (o.type !== "frame" || true) setEditing({ id: o.id, fresh: true });
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("textarea,input,button,[role=toolbar]")) return;
    rootRef.current?.querySelector<HTMLElement>("[data-canvas]")?.focus({ preventScroll: true });
    const p = at(e);
    const sp = local(e);
    const v = vpRef.current;
    const panning = e.button === 1 || ((tool === "hand" || spaceRef.current) && e.button === 0);
    const capture = () => e.currentTarget.setPointerCapture(e.pointerId);
    if (panning) {
      drag.current = { kind: "pan", sx: sp.x, sy: sp.y, v0: v };
      capture();
      return;
    }
    if (e.button !== 0) return;
    if (readOnly) {
      drag.current = { kind: "pan", sx: sp.x, sy: sp.y, v0: v };
      capture();
      return;
    }
    const d = docRef.current;
    const tol = 6 / v.k;
    const handle = target.closest<HTMLElement>("[data-handle]")?.dataset.handle;
    if (handle && selRef.current.length === 1) {
      const o = d.objects.find((x) => x.id === selRef.current[0]);
      if (o && isSized(o)) {
        drag.current = { kind: "resize", id: o.id, handle, box0: { x: o.x, y: o.y, w: o.w, h: o.h }, group: newId("g") };
        capture();
        return;
      }
    }
    const t = toolRef.current;
    if (t === "select") {
      const hit = hitTest(d, p, tol);
      if (!hit) {
        if (e.pointerType === "touch") {
          drag.current = { kind: "pan", sx: sp.x, sy: sp.y, v0: v };
        } else {
          const base = e.shiftKey ? selRef.current : [];
          if (!e.shiftKey) select([]);
          drag.current = { kind: "marquee", start: p, base };
        }
        capture();
        return;
      }
      let next = selRef.current;
      if (e.shiftKey) next = next.includes(hit.id) ? next.filter((id) => id !== hit.id) : [...next, hit.id];
      else if (!next.includes(hit.id)) next = [hit.id];
      const picked = next !== selRef.current;
      select(next);
      if (hit.locked || !next.includes(hit.id)) return;
      drag.current = { kind: "move", ids: movers(d, next), last: p, start: p, moved: false, group: newId("g") };
      // The bar of a newly picked object waits for the release, so it does not flash before a drag.
      if (picked) setDragging(true);
      capture();
      return;
    }
    if (t === "connector") {
      const hit = hitTest(d, p, tol);
      const from = hit && isSized(hit) ? hit : undefined;
      drag.current = { kind: "connect", from: p, fromId: from?.id };
      setDraft({ kind: "line", a: p, b: p });
      capture();
      return;
    }
    if (t === "pen") {
      drag.current = { kind: "pen", pts: [p] };
      setDraft({ kind: "pen", pts: [p] });
      capture();
      return;
    }
    drag.current = { kind: "create", tool: t, start: p };
    setDraft({ kind: "box", tool: t, box: { x: p.x, y: p.y, w: 0, h: 0 } });
    capture();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g) return;
    const p = at(e);
    const sp = local(e);
    const v = vpRef.current;
    if (g.kind === "pan") {
      setVp({ ...g.v0, x: g.v0.x + sp.x - g.sx, y: g.v0.y + sp.y - g.sy });
    } else if (g.kind === "move") {
      if (!g.moved && Math.hypot(p.x - g.start.x, p.y - g.start.y) * v.k < 3) return;
      g.moved = true;
      setDragging(true);
      const dx = p.x - g.last.x;
      const dy = p.y - g.last.y;
      g.last = p;
      apply(g.ids.map((id) => ({ op: "move" as const, id, dx, dy })), { groupId: g.group });
      const lead = docRef.current.objects.find((o) => o.id === selRef.current[0]);
      if (selRef.current.length === 1 && lead && isSized(lead) && lead.type !== "frame") setDropFrame(frameAt(docRef.current, { x: lead.x, y: lead.y, w: lead.w, h: lead.h }, new Set(g.ids)));
    } else if (g.kind === "resize") {
      const dx = p.x - (g.box0.x + (g.handle.includes("w") ? 0 : g.handle.includes("e") ? g.box0.w : 0));
      const dy = p.y - (g.box0.y + (g.handle.includes("n") ? 0 : g.handle.includes("s") ? g.box0.h : 0));
      let { x, y, w, h } = g.box0;
      if (g.handle.includes("e")) w = Math.max(MIN_SIZE, g.box0.w + dx);
      if (g.handle.includes("s")) h = Math.max(MIN_SIZE, g.box0.h + dy);
      if (g.handle.includes("w")) {
        w = Math.max(MIN_SIZE, g.box0.w - dx);
        x = g.box0.x + g.box0.w - w;
      }
      if (g.handle.includes("n")) {
        h = Math.max(MIN_SIZE, g.box0.h - dy);
        y = g.box0.y + g.box0.h - h;
      }
      setDragging(true);
      apply([{ op: "update", id: g.id, patch: { x, y, w, h } }], { groupId: g.group });
    } else if (g.kind === "marquee") {
      const box = { x: Math.min(g.start.x, p.x), y: Math.min(g.start.y, p.y), w: Math.abs(p.x - g.start.x), h: Math.abs(p.y - g.start.y) };
      setDraft({ kind: "marquee", box });
      const map = byId(docRef.current);
      const inside = docRef.current.objects.filter((o) => !isConnector(o) && overlaps(boxOf(o, map), box)).map((o) => o.id);
      select([...new Set([...g.base, ...inside])]);
    } else if (g.kind === "create") {
      setDraft({ kind: "box", tool: g.tool, box: { x: Math.min(g.start.x, p.x), y: Math.min(g.start.y, p.y), w: Math.abs(p.x - g.start.x), h: Math.abs(p.y - g.start.y) } });
    } else if (g.kind === "connect") {
      const hit = hitTest(docRef.current, p, 6 / v.k, g.fromId ? new Set([g.fromId]) : undefined);
      setDraft({ kind: "line", a: g.from, b: p, target: hit && isSized(hit) ? hit.id : undefined });
    } else if (g.kind === "pen") {
      g.pts.push(p);
      setDraft({ kind: "pen", pts: g.pts.slice() });
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    drag.current = null;
    if (!g) return;
    const p = at(e);
    const v = vpRef.current;
    setDraft(null);
    setDropFrame(null);
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (g.kind === "move") {
      if (!g.moved) {
        if (!e.shiftKey && selRef.current.length > 1) select([selRef.current.find((id) => hitTest(docRef.current, p, 6 / v.k)?.id === id) ?? selRef.current[0]]);
        return;
      }
      const lead = docRef.current.objects.find((o) => o.id === selRef.current[0]);
      if (selRef.current.length === 1 && lead && isSized(lead) && lead.type !== "frame") {
        const target = frameAt(docRef.current, { x: lead.x, y: lead.y, w: lead.w, h: lead.h }, new Set(g.ids));
        if ((target ?? undefined) !== lead.frameId) apply([{ op: "reparent", id: lead.id, frameId: target }], { groupId: g.group });
      }
    } else if (g.kind === "create") {
      const box = { x: Math.min(g.start.x, p.x), y: Math.min(g.start.y, p.y), w: Math.abs(p.x - g.start.x), h: Math.abs(p.y - g.start.y) };
      create(g.tool, box.w * v.k < 6 && box.h * v.k < 6 ? { x: p.x, y: p.y, w: 0, h: 0 } : box, box.w * v.k < 6 && box.h * v.k < 6);
    } else if (g.kind === "connect") {
      if (Math.hypot(p.x - g.from.x, p.y - g.from.y) * v.k < 8) return;
      const hit = hitTest(docRef.current, p, 6 / v.k, g.fromId ? new Set([g.fromId]) : undefined);
      const to = hit && isSized(hit) ? { id: hit.id } : { x: p.x, y: p.y };
      const c: ConnectorObject = { type: "connector", id: newId("c"), x: 0, y: 0, from: g.fromId ? { id: g.fromId } : { x: g.from.x, y: g.from.y }, to, route: "elbow", arrow: true };
      apply([{ op: "add", object: c }]);
      select([c.id]);
      setTool("select");
    } else if (g.kind === "pen") {
      if (g.pts.length < 2) return;
      const box = unionBox(g.pts.map((q) => ({ x: q.x, y: q.y, w: 0, h: 0 })))!;
      apply([{ op: "add", object: { type: "pen", id: newId("p"), x: box.x, y: box.y, w: Math.max(1, box.w), h: Math.max(1, box.h), points: g.pts.map((q) => [Math.round((q.x - box.x) * 10) / 10, Math.round((q.y - box.y) * 10) / 10] as [number, number]) } }]);
    }
  };

  const startEdit = (o: BoardObject) => {
    if (readOnly || o.locked || !EDITABLE[o.type]) return;
    select([o.id]);
    setEditing({ id: o.id });
  };

  const onDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("textarea,input")) return;
    const hit = hitTest(docRef.current, at(e), 6 / vpRef.current.k);
    if (hit) startEdit(hit);
  };

  // Keyboard
  const alignOps = (mode: "left" | "centre" | "top" | "distribute"): BoardOp[] => {
    const d = docRef.current;
    const map = byId(d);
    const items = selRef.current.map((id) => map.get(id)).filter((o): o is SizedObject => !!o && isSized(o));
    if (items.length < 2) return [];
    const boxes = items.map((o) => boxOf(o, map));
    const delta = new Map<string, { dx: number; dy: number }>();
    const set = (o: SizedObject, dx: number, dy: number) => {
      for (const id of movers(d, [o.id])) if (!delta.has(id)) delta.set(id, { dx, dy });
    };
    if (mode === "left") {
      const x = Math.min(...boxes.map((b) => b.x));
      items.forEach((o, i) => set(o, x - boxes[i].x, 0));
    } else if (mode === "top") {
      const y = Math.min(...boxes.map((b) => b.y));
      items.forEach((o, i) => set(o, 0, y - boxes[i].y));
    } else if (mode === "centre") {
      const u = unionBox(boxes)!;
      items.forEach((o, i) => set(o, u.x + u.w / 2 - (boxes[i].x + boxes[i].w / 2), 0));
    } else {
      const order = items.map((o, i) => ({ o, b: boxes[i] })).sort((a, b) => a.b.x - b.b.x);
      const u = unionBox(boxes)!;
      const gap = (u.w - order.reduce((s, r) => s + r.b.w, 0)) / (order.length - 1);
      let x = u.x;
      for (const r of order) {
        set(r.o, x - r.b.x, 0);
        x += r.b.w + gap;
      }
    }
    return [...delta].filter(([, v]) => v.dx || v.dy).map(([id, v]) => ({ op: "move" as const, id, dx: v.dx, dy: v.dy }));
  };

  const reorderSel = (front: boolean) => {
    const d = docRef.current;
    const ids = d.objects.filter((o) => selRef.current.includes(o.id)).map((o) => o.id);
    const ops: BoardOp[] = ids.map((id, i) => ({ op: "reorder", id, index: front ? d.objects.length - 1 : i }));
    apply(front ? ops : ops.reverse().map((o, i) => ({ ...o, index: ids.length - 1 - i })).reverse());
  };

  const duplicate = () => {
    const copies = cloneObjects(docRef.current, selRef.current, 24);
    if (!copies.length) return;
    apply(copies.map((object) => ({ op: "add" as const, object })));
    select(copies.filter((c) => !isConnector(c)).map((c) => c.id));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("textarea,input")) return;
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (key === " ") {
      e.preventDefault();
      if (!spaceRef.current) {
        spaceRef.current = true;
        setSpaceHeld(true);
      }
      return;
    }
    if (mod && key === "z") {
      e.preventDefault();
      if (readOnly) return;
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && key === "y") {
      e.preventDefault();
      if (!readOnly) redo();
      return;
    }
    if (mod && key === "a") {
      e.preventDefault();
      select(docRef.current.objects.map((o) => o.id));
      return;
    }
    if (readOnly) return;
    if (mod && key === "d") {
      e.preventDefault();
      duplicate();
      return;
    }
    if (mod && key === "c") {
      clipboard.current = cloneObjects(docRef.current, selRef.current, 0);
      return;
    }
    if (mod && key === "v") {
      if (!clipboard.current.length) return;
      e.preventDefault();
      const copies = cloneObjects({ objects: clipboard.current }, clipboard.current.map((o) => o.id), 24);
      apply(copies.map((object) => ({ op: "add" as const, object })));
      clipboard.current = copies;
      select(copies.filter((c) => !isConnector(c)).map((c) => c.id));
      return;
    }
    if (key === "delete" || key === "backspace") {
      e.preventDefault();
      if (selRef.current.length) apply(selRef.current.map((id) => ({ op: "remove" as const, id })));
      return;
    }
    if (key === "escape") {
      select([]);
      setTool("select");
      return;
    }
    if (key === "enter") {
      const o = docRef.current.objects.find((x) => x.id === selRef.current[0]);
      if (o) {
        e.preventDefault();
        startEdit(o);
      }
      return;
    }
    if (key === "0") {
      fit();
      return;
    }
    if (key === "[" || key === "]") {
      e.preventDefault();
      const d = docRef.current;
      for (const id of selRef.current) {
        const i = d.objects.findIndex((o) => o.id === id);
        const to = mod ? (key === "]" ? d.objects.length - 1 : 0) : Math.max(0, Math.min(d.objects.length - 1, i + (key === "]" ? 1 : -1)));
        if (i >= 0 && to !== i) apply([{ op: "reorder", id, index: to }], { groupId: "reorder" });
      }
      return;
    }
    if (key.startsWith("arrow") && selRef.current.length) {
      e.preventDefault();
      const n = e.shiftKey ? 10 : 1;
      const dx = key === "arrowleft" ? -n : key === "arrowright" ? n : 0;
      const dy = key === "arrowup" ? -n : key === "arrowdown" ? n : 0;
      apply(movers(docRef.current, selRef.current).map((id) => ({ op: "move" as const, id, dx, dy })), { groupId: `nudge-${selRef.current.join(",")}` });
      return;
    }
    if (!mod && !e.altKey) {
      const t = TOOLS.find((x) => x.key.toLowerCase() === key);
      if (t) setTool(t.id);
    }
  };
  const onKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== " ") return;
    spaceRef.current = false;
    setSpaceHeld(false);
  };

  // What to draw
  const objects = doc.objects;
  const map = useMemo(() => byId(doc), [doc]);
  const selBox = useMemo(() => unionBox(sel.map((id) => map.get(id)).filter((o): o is BoardObject => !!o).map((o) => boxOf(o, map))), [sel, map]);
  const single = sel.length === 1 ? map.get(sel[0]) : undefined;
  const selScreen = selBox ? { x: selBox.x * vp.k + vp.x, y: selBox.y * vp.k + vp.y, w: selBox.w * vp.k, h: selBox.h * vp.k } : null;
  const content = useMemo(() => contentBox(doc), [doc]);
  const cursorStyle = tool === "hand" || spaceHeld ? "grab" : tool === "select" ? "default" : "crosshair";
  const noteSel = sel.some((id) => map.get(id)?.type === "note");

  return (
    <div ref={rootRef} data-slot="whiteboard" data-tool={tool} className={cn("relative isolate overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)} style={style}>
      <style>{BOARD_CSS}</style>
      <div
        data-canvas=""
        role="application"
        aria-label={label}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        className="absolute inset-0 touch-none rounded-[inherit] outline-none select-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)]"
        style={{ cursor: cursorStyle, backgroundSize: `${24 * vp.k}px ${24 * vp.k}px`, backgroundPosition: `${vp.x}px ${vp.y}px`, transition: smooth ? "background-position 320ms cubic-bezier(.22,1,.36,1), background-size 320ms cubic-bezier(.22,1,.36,1)" : undefined }}
      >
        <div className="absolute top-0 left-0 origin-top-left will-change-transform" style={{ transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.k})`, transition: smooth ? "transform 320ms cubic-bezier(.22,1,.36,1)" : undefined }}>
          {objects.map((o) => (isConnector(o) ? null : <ObjectView key={o.id} o={o} editing={editing?.id === o.id} dropTarget={dropFrame === o.id} animate={!initialIds.has(o.id)} />))}
          <ConnectorLayer objects={objects} fresh={new Set(objects.filter((o) => !initialIds.has(o.id)).map((o) => o.id))} editing={editing?.id ?? null} />
          {draft?.kind === "box" && <div className="pointer-events-none absolute rounded-[3px] ring-1 ring-[color:var(--su-accent,var(--primary))]" style={{ left: draft.box.x, top: draft.box.y, width: draft.box.w, height: draft.box.h }} />}
          {draft?.kind === "marquee" && <div className="pointer-events-none absolute rounded-[3px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_8%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--su-accent,var(--primary))_50%,transparent)]" style={{ left: draft.box.x, top: draft.box.y, width: draft.box.w, height: draft.box.h }} />}
          {draft?.kind === "line" && (
            <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
              <path d={`M${draft.a.x} ${draft.a.y}L${draft.b.x} ${draft.b.y}`} stroke="var(--su-accent, var(--primary))" strokeWidth="1.8" strokeDasharray="4 4" fill="none" />
            </svg>
          )}
          {draft?.kind === "line" && draft.target && map.get(draft.target) && (() => {
            const b = boxOf(map.get(draft.target)!, map);
            return <div className="pointer-events-none absolute rounded-[3px] ring-2 ring-[color:var(--su-accent,var(--primary))]" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} />;
          })()}
          {draft?.kind === "pen" && (
            <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
              <path d={draft.pts.map((q, i) => `${i ? "L" : "M"}${q.x} ${q.y}`).join("")} stroke="var(--foreground)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          {editing && map.get(editing.id) && <EditField o={map.get(editing.id)!} map={map} fresh={editing.fresh} onCommit={commitEdit} onCancel={() => (editing.fresh ? commitEdit(editing.id, "", true) : setEditing(null))} />}
        </div>
        {selScreen && !editing && (
          <div className="pointer-events-none absolute top-0 left-0" style={{ transform: `translate(${selScreen.x}px, ${selScreen.y}px)`, width: selScreen.w, height: selScreen.h, transition: smooth ? "transform 320ms cubic-bezier(.22,1,.36,1)" : undefined }}>
            <div className="absolute inset-0 rounded-[3px] ring-1 ring-[color:var(--su-accent,var(--primary))]" />
            {!readOnly && single && isSized(single) && single.type !== "pen" && !single.locked &&
              HANDLES.map((h) => (
                <span
                  key={h}
                  data-handle={h}
                  className="pointer-events-auto absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border border-[color:var(--su-accent,var(--primary))] bg-card pointer-coarse:size-4"
                  style={{ left: h.includes("w") ? 0 : h.includes("e") ? "100%" : "50%", top: h.includes("n") ? 0 : h.includes("s") ? "100%" : "50%", cursor: HANDLE_CURSOR[h] }}
                />
              ))}
          </div>
        )}
        {renderOverlay && <div className="pointer-events-none absolute inset-0 overflow-hidden">{renderOverlay({ viewport: vp, toScreen: (q) => toScreen(vp, q), size })}</div>}
      </div>

      {!readOnly && (
        <TooltipGroup>
          <div
            role="toolbar"
            aria-label="Whiteboard tools"
            aria-orientation={narrow ? "horizontal" : "vertical"}
            className={cn(PANEL, narrow ? "gap-0 p-px" : "gap-0.5 p-1", narrow ? "bottom-3 left-1/2 -translate-x-1/2 flex-row" : "top-1/2 left-3 -translate-y-1/2 flex-col")}
          >
            <TooltipGroupHighlight />
            {TOOLS.map((t) => (
              <Tooltip key={t.id} content={`${t.label}  ${t.key}`} side={narrow ? "top" : "right"}>
                <button type="button" aria-label={t.label} aria-pressed={tool === t.id} onClick={() => setTool(t.id)} className={cn(BTN, narrow && "h-10 w-[35.8px]", tool === t.id && "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_12%,transparent)] text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--primary))_30%,transparent)]")}>
                  <Icon>{t.icon}</Icon>
                </button>
              </Tooltip>
            ))}
          </div>
        </TooltipGroup>
      )}

      <div data-slot="whiteboard-bar" className={cn(PANEL, "top-3 right-3 gap-0.5 p-1")}>
        {!readOnly && <BarButton label="Undo" onClick={undo} disabled={!can.undo} path="M7 5L3.5 8.5 7 12M4 8.5h8a4 4 0 010 8H9" />}
        {!readOnly && <BarButton label="Redo" onClick={redo} disabled={!can.redo} path="M13 5l3.5 3.5L13 12M16 8.5H8a4 4 0 000 8h3" />}
        <BarButton label="Zoom to fit" onClick={fit} path="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" />
        <span className="flex w-11 items-center justify-center text-[11.5px] text-muted-foreground tabular-nums" aria-label="Zoom">
          {Math.round(vp.k * 100)}%
        </span>
        <span aria-hidden="true" className="mx-0.5 my-1.5 w-px bg-border" />
        <button type="button" aria-label="Export as PNG" onClick={async () => { const b = await boardToPng(docRef.current); if (b) download("board.png", b); }} className={cn(BTN, BTN_HOVER, "w-auto px-2 text-[12px] font-medium")}>
          PNG
        </button>
        <button type="button" aria-label="Export as SVG" onClick={() => download("board.svg", boardToSvg(docRef.current).svg, "image/svg+xml")} className={cn(BTN, BTN_HOVER, "w-auto px-2 text-[12px] font-medium")}>
          SVG
        </button>
      </div>

      {!readOnly && selScreen && !editing && !dragging && sel.length > 0 && (
        <div role="toolbar" aria-label="Selection" className={cn(PANEL, "items-center gap-1 p-1", selScreen.y < 64 ? "" : "-translate-y-full")} style={{ left: Math.max(8, Math.min(selScreen.x, size.w - 8 - (noteSel ? 340 : 160))), top: selScreen.y < 64 ? selScreen.y + selScreen.h + 8 : selScreen.y - 8 }}>
          {noteSel && (
            <div className="flex items-center gap-1 px-1.5">
              {NOTE_COLORS.map((c: NoteColor) => (
                <button key={c} type="button" aria-label={`Colour ${c === "yellow" ? "yellow" : c === "green" ? "green" : c === "blue" ? "blue" : c}`} onClick={() => apply(sel.filter((id) => map.get(id)?.type === "note").map((id) => ({ op: "update" as const, id, patch: { color: c } })))} className={cn("size-5 rounded-full ring-1 ring-black/10 transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) hover:ring-2 hover:ring-black/25 pointer-coarse:size-7 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", SWATCH_CLASS[c])} />
              ))}
            </div>
          )}
          {sel.length > 1 && (
            <>
              {(["left", "centre", "top"] as const).map((m) => (
                <button key={m} type="button" aria-label={m === "left" ? "Align left" : m === "centre" ? "Align centre" : "Align top"} onClick={() => apply(alignOps(m))} className={cn(BTN, BTN_HOVER)}>
                  <span className="text-[11px] font-semibold">{m === "left" ? "L" : m === "centre" ? "C" : "T"}</span>
                </button>
              ))}
              {sel.length > 2 && (
                <button type="button" aria-label="Distribute horizontally" onClick={() => apply(alignOps("distribute"))} className={cn(BTN, BTN_HOVER)}>
                  <span className="text-[11px] font-semibold">H</span>
                </button>
              )}
            </>
          )}
          <button type="button" aria-label="Bring to front" onClick={() => reorderSel(true)} className={cn(BTN, BTN_HOVER)}>
            <Icon><path d="M7 7h9v9H7z M4 4h6v3" /></Icon>
          </button>
          <button type="button" aria-label="Send to back" onClick={() => reorderSel(false)} className={cn(BTN, BTN_HOVER)}>
            <Icon><path d="M4 4h9v9H4z M10 16h6v-6" /></Icon>
          </button>
          <button type="button" aria-label="Duplicate" onClick={duplicate} className={cn(BTN, BTN_HOVER)}>
            <Icon><path d="M7 7h9v9H7zM4 13V4h9" /></Icon>
          </button>
          <button type="button" aria-label="Delete" onClick={() => apply(sel.map((id) => ({ op: "remove" as const, id })))} className={cn(BTN, BTN_HOVER)}>
            <Icon><path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" /></Icon>
          </button>
        </div>
      )}

      {!narrow && size.w > 0 && content && <Minimap content={content} view={viewBox(vp, size)} objects={objects} map={map} onCentre={(pt) => setVp({ ...vp, x: size.w / 2 - pt.x * vp.k, y: size.h / 2 - pt.y * vp.k }, true)} />}
    </div>
  );
}

const MAP_W = 168;
const MAP_H = 108;
const MAP_PAD = 8.6;

function Minimap({ content, view, objects, map, onCentre }: { content: Box | null; view: Box; objects: BoardObject[]; map: Map<string, BoardObject>; onCentre: (p: Pt) => void }) {
  const u = unionBox(content ? [content, view] : [view])!;
  const s = Math.min((MAP_W - MAP_PAD * 2) / u.w, (MAP_H - MAP_PAD * 2) / u.h);
  const ox = (MAP_W - u.w * s) / 2 - u.x * s;
  const oy = (MAP_H - u.h * s) / 2 - u.y * s;
  const toBoardPoint = (e: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left - ox) / s, y: (e.clientY - r.top - oy) / s };
  };
  return (
    <div
      role="img"
      aria-label="Board overview"
      data-slot="whiteboard-minimap"
      className="absolute right-3 bottom-3 z-10 cursor-pointer touch-none overflow-hidden rounded-xl border border-border bg-card shadow-sm"
      style={{ width: MAP_W, height: MAP_H }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onCentre(toBoardPoint(e));
      }}
    >
      <svg width={MAP_W} height={MAP_H} aria-hidden="true">
        {objects.map((o) => {
          if (isConnector(o)) return null;
          const b = boxOf(o, map);
          return <rect key={o.id} x={b.x * s + ox} y={b.y * s + oy} width={Math.max(1.5, b.w * s)} height={Math.max(1.5, b.h * s)} rx="1.5" fill={o.type === "frame" ? "none" : "color-mix(in srgb, var(--foreground) 38%, transparent)"} stroke={o.type === "frame" ? "color-mix(in srgb, var(--foreground) 30%, transparent)" : "none"} />;
        })}
        <rect x={view.x * s + ox} y={view.y * s + oy} width={view.w * s} height={view.h * s} rx="2" fill="none" stroke="var(--border)" strokeWidth="1" />
      </svg>
    </div>
  );
}

/** The text field over an object being edited. Enter saves, Shift+Enter breaks the line, Escape cancels. */
function EditField({ o, map, fresh, onCommit, onCancel }: { o: BoardObject; map: Map<string, BoardObject>; fresh?: boolean; onCommit: (id: string, value: string, fresh?: boolean) => void; onCancel: () => void }) {
  const field = EDITABLE[o.type];
  const initial = ((o as unknown as Record<string, string | undefined>)[field] ?? "") as string;
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  const done = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    if (save) onCommit(o.id, value, fresh);
    else onCancel();
  };
  const common = {
    ref,
    value,
    spellCheck: false,
    autoFocus: true,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setValue(e.target.value),
    onBlur: () => finish(true),
    onKeyDown: (e: React.KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        finish(false);
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        finish(true);
      }
    },
  };
  const area = "absolute resize-none overflow-hidden bg-transparent outline-none";
  if (o.type === "connector") {
    const pts = connectorPoints(o, map);
    const m = pts[Math.floor(pts.length / 2)] ?? { x: 0, y: 0 };
    return <textarea {...common} rows={1} aria-label="Label" className={cn(area, "w-24 -translate-x-1/2 -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 text-center text-[12px]")} style={{ left: m.x, top: m.y }} />;
  }
  if (!isSized(o)) return null;
  if (o.type === "frame") return <textarea {...common} rows={1} aria-label="Frame title" className={cn(area, "px-3 text-[12.5px] font-medium text-muted-foreground")} style={{ left: o.x, top: o.y, width: o.w, height: 30, paddingTop: 7 }} />;
  if (o.type === "math") return <textarea {...common} aria-label="LaTeX" className={cn(area, "rounded-lg border bg-card p-2 font-mono text-[13px]")} style={{ left: o.x, top: o.y, width: o.w, height: o.h }} />;
  const centred = o.type === "note" || o.type === "shape";
  const size = o.type === "text" ? ((o as { size?: number }).size ?? 14) : o.type === "shape" ? 13 : 14;
  const lines = Math.max(1, Math.ceil((value.length * size * 0.55) / Math.max(20, o.w - 24)) + (value.split("\n").length - 1));
  const pad = centred ? Math.max(8, (o.h - lines * size * 1.4) / 2) : 0;
  return (
    <textarea
      {...common}
      aria-label="Text"
      className={cn(area, "leading-snug font-medium", centred ? "px-3 text-center" : "px-3 py-2", o.type === "note" && "rounded-[6px]")}
      style={{ left: o.x, top: o.y, width: o.w, height: o.type === "text" ? Math.max(o.h, lines * size * 1.4 + 16) : o.h, fontSize: size, paddingTop: centred ? pad : undefined, color: "inherit" }}
    />
  );
}


