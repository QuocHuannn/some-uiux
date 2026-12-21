"use client";
/** @registry part-of="template-canvas-editor" */
// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/canvas-editor/page.tsx @ a934e92.
/**
 * Canvas editor parts: the artboard (layers, selection box, handles, snapping guides), the layer rail and the
 * inspector. The editor owns the document and the history; these draw it and report edits.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { ScrubInput } from "@/components/ui/some-uiux/scrub-input/scrub-input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { HANDLES, PAINTS, kindLabel, paintCss, paintLabel, snapMove, snapResize, snapTargets, type Artboard, type Box, type Edges, type Guides, type Layer, type Paint, type TextAlign, type Weight } from "./canvas-editor-data";

/* ------------------------------------------------------------------ glyphs */

const svg = "size-4 shrink-0";
export const Glyph = {
  text: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={svg}>
      <path d="M3.5 4h9M8 4v8.5M6 12.5h4" />
    </svg>
  ),
  shape: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={svg}>
      <rect x="3" y="3" width="10" height="10" rx="2.5" />
    </svg>
  ),
  eye: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="size-3.5">
      <path d="M1.75 8s2.25-4.25 6.25-4.25S14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8Z" />
      <circle cx="8" cy="8" r="1.9" />
    </svg>
  ),
  eyeOff: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" className="size-3.5">
      <path d="M2.5 2.5l11 11M6.4 4a6.6 6.6 0 0 1 1.6-.25C12 3.75 14.25 8 14.25 8a10.9 10.9 0 0 1-1.7 2.2M4.2 5.2C2.6 6.4 1.75 8 1.75 8S4 12.25 8 12.25c.9 0 1.7-.2 2.45-.55" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="size-3.5">
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
      <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
    </svg>
  ),
  unlock: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="size-3.5">
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
      <path d="M5.5 7V5.25a2.5 2.5 0 0 1 4.9-.6" />
    </svg>
  ),
  up: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={svg}>
      <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
    </svg>
  ),
  down: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={svg}>
      <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />
    </svg>
  ),
  copy: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className={svg}>
      <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" />
      <path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H4.5A1.5 1.5 0 0 0 3 3v4.5A1.5 1.5 0 0 0 4.5 9H5" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" className={svg}>
      <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.25a1 1 0 0 0 1 .75h3.8a1 1 0 0 0 1-.75l.6-8.25" />
    </svg>
  ),
  alignStart: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-3.5">
      <path d="M2.5 4h11M2.5 8h7M2.5 12h9" />
    </svg>
  ),
  alignCenter: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-3.5">
      <path d="M2.5 4h11M4.5 8h7M3.5 12h9" />
    </svg>
  ),
  alignEnd: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-3.5">
      <path d="M2.5 4h11M6.5 8h7M4.5 12h9" />
    </svg>
  ),
};

/* ---------------------------------------------------------------- artboard */

interface Gesture {
  kind: "move" | "resize";
  id: string;
  name: string;
  start: Box;
  edges: Edges;
  px: number;
  py: number;
  pointer: number;
  moved: boolean;
  /** Pressed on the selection box: a click with no drag picks the front layer under the pointer instead. */
  pick: boolean;
  base: Layer[];
  targets: Guides;
  now: Box;
}

/** A drag in progress: the box the dragged layer has now. The editor lays it over the current document. */
export interface DragDraft {
  id: string;
  box: Box;
}

export interface ArtboardViewProps {
  board: Artboard;
  layers: Layer[];
  selected: Layer | null;
  onSelect: (id: string | null, focus: boolean) => void;
  /** A drag in progress (null when it ends or is cancelled). */
  onDraft: (draft: DragDraft | null) => void;
  /** A drag ended: the layer's new box. Applied to the document as it is then, so an edit made mid-drag survives. */
  onCommit: (id: string, box: Box, label: string) => void;
  onBoxKey: (e: KeyboardEvent<HTMLElement>) => void;
  onStageKey: (e: KeyboardEvent<HTMLElement>) => void;
  onEditText: () => void;
  boxRef: Ref<HTMLDivElement>;
  stageRef: { current: HTMLDivElement | null };
  compact: boolean;
  labelPrefix?: string;
}

const NO_GUIDES: Guides = { x: [], y: [] };

/**
 * The artboard, scaled to fit its stage (no free zoom: the whole page is always in view). Layers paint in their
 * order; the selected one gets a box with eight handles drawn at screen size. Dragging a layer moves it, dragging a
 * handle resizes it, both snapping to the artboard's edges and centre and to other layers (hold Alt to place freely);
 * Escape during a drag puts it back. The artboard is always left to right: its coordinates are physical.
 */
export function ArtboardView({ board, layers, selected, onSelect, onDraft, onCommit, onBoxKey, onStageKey, onEditText, boxRef, stageRef, compact, labelPrefix }: ArtboardViewProps) {
  const stage = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0);
  const [guides, setGuides] = useState<Guides>(NO_GUIDES);
  const [live, setLive] = useState<{ kind: "move" | "resize" } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const boardEl = useRef<HTMLDivElement>(null);
  const pad = compact ? 12 : 20;

  /** The front layer under a screen point that takes the pointer (not locked, not hidden), on the visible page only. */
  const pickAt = (from: Layer[], cx: number, cy: number) => {
    const r = boardEl.current?.getBoundingClientRect();
    if (!r || scale <= 0) return null;
    const ax = (cx - r.left) / scale;
    const ay = (cy - r.top) / scale;
    if (ax < 0 || ay < 0 || ax > board.w || ay > board.h) return null;
    for (let i = from.length - 1; i >= 0; i--) {
      const l = from[i]!;
      if (!l.locked && !l.hidden && ax >= l.x && ax <= l.x + l.w && ay >= l.y && ay <= l.y + l.h) return l;
    }
    return null;
  };

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      const s = Math.min((el.clientWidth - pad * 2) / board.w, (el.clientHeight - pad * 2) / board.h);
      setScale(Math.max(0.05, Math.floor(s * 10000) / 10000));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [board.w, board.h, pad]);

  const finish = (commit: boolean) => {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    window.removeEventListener("keydown", escape, true);
    setGuides(NO_GUIDES);
    setLive(null);
    if (commit && g.moved) onCommit(g.id, g.now, `${g.kind === "move" ? "Move" : "Resize"} ${g.name}`);
    onDraft(null);
    if (commit && !g.moved && g.pick) {
      const hit = pickAt(g.base, g.px, g.py);
      if (hit && hit.id !== g.id) onSelect(hit.id, true);
    }
  };
  // Escape anywhere while a drag is held puts the layer back. Stable through the gesture's life via the ref.
  const escapeRef = useRef<(e: globalThis.KeyboardEvent) => void>(() => {});
  const [escape] = useState(() => (e: globalThis.KeyboardEvent) => escapeRef.current(e));
  useEffect(() => {
    escapeRef.current = (e) => {
      if (e.key !== "Escape" || !gesture.current) return;
      e.preventDefault();
      e.stopPropagation();
      finish(false);
    };
  });
  useEffect(() => () => window.removeEventListener("keydown", escape, true), [escape]);

  const begin = (e: ReactPointerEvent<HTMLElement>, layer: Layer, kind: "move" | "resize", edges: Edges = { x: 0, y: 0 }, pick = false) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(layer.id, true);
    if (layer.locked || layer.hidden) return;
    stage.current?.setPointerCapture(e.pointerId);
    gesture.current = {
      kind,
      id: layer.id,
      name: layer.name,
      start: { x: layer.x, y: layer.y, w: layer.w, h: layer.h },
      edges,
      px: e.clientX,
      py: e.clientY,
      pointer: e.pointerId,
      moved: false,
      pick,
      base: layers,
      targets: snapTargets(layers, layer.id, board),
      now: { x: layer.x, y: layer.y, w: layer.w, h: layer.h },
    };
    window.addEventListener("keydown", escape, true);
  };
  // The selection box sits over everything inside the selected layer's bounds. A drag on it moves the selection; a
  // plain click picks the front layer under the pointer, and a locked or hidden selection never hides what is under it.
  const onBoxDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!selected) return;
    if (selected.locked || selected.hidden) return begin(e, pickAt(layers, e.clientX, e.clientY) ?? selected, "move");
    begin(e, selected, "move", undefined, true);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId || scale <= 0) return;
    const sx = e.clientX - g.px;
    const sy = e.clientY - g.py;
    if (!g.moved && Math.hypot(sx, sy) < 3) return;
    if (!g.moved) {
      g.moved = true;
      setLive({ kind: g.kind });
    }
    const within = e.altKey ? -1 : 6 / scale;
    const r = g.kind === "move" ? snapMove(g.start, sx / scale, sy / scale, g.targets, within) : snapResize(g.start, g.edges, sx / scale, sy / scale, g.targets, within);
    g.now = r.box;
    setGuides(r.guides);
    onDraft({ id: g.id, box: r.box });
  };

  const shown = selected && !selected.hidden ? selected : null;
  const W = board.w * scale;
  const H = board.h * scale;
  const editable = selected && !selected.locked && !selected.hidden;
  // Small boxes: edge handles go first, then a lone corner handle moves outside, so the box itself stays draggable.
  const sw = selected ? selected.w * scale : 0;
  const sh = selected ? selected.h * scale : 0;
  const tiny = sw < 24 && sh < 24;
  const handles = tiny ? HANDLES.filter((h) => h.id === "se") : HANDLES.filter((h) => (h.edges.x !== 0 || sh >= 40) && (h.edges.y !== 0 || sw >= 40));
  return (
    <div
      ref={(el) => {
        stage.current = el;
        stageRef.current = el;
      }}
      role="region"
      aria-label={labelPrefix ? `${labelPrefix} artboard` : "Artboard"}
      tabIndex={selected ? -1 : 0}
      onKeyDown={onStageKey}
      onPointerDown={(e) => {
        if (e.button === 0 && e.isPrimary) onSelect(null, false);
      }}
      onPointerMove={onMove}
      onPointerUp={() => finish(true)}
      onPointerCancel={() => finish(false)}
      onLostPointerCapture={() => finish(true)}
      className={cn("relative flex min-h-0 min-w-0 flex-1 touch-none items-center justify-center overflow-hidden bg-[color-mix(in_srgb,var(--muted)_60%,var(--background))] outline-none select-none", "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring")}
      style={{ backgroundImage: "radial-gradient(color-mix(in srgb, var(--foreground) 12%, transparent) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
    >
      <div ref={boardEl} dir="ltr" className={cn("relative shrink-0", scale === 0 && "invisible")} style={{ width: W, height: H }}>
        <div className="absolute inset-0 overflow-hidden rounded-[3px] bg-background shadow-[0_0_0_1px_var(--border),0_8px_24px_-12px_rgb(0_0_0/0.35)]">
          <div role="img" aria-label={`${board.name}, ${layers.length} ${layers.length === 1 ? "layer" : "layers"}`} className="absolute top-0 left-0 origin-top-left" style={{ width: board.w, height: board.h, transform: `scale(${scale})` }}>
            {layers.map((l) => (
              <div
                key={l.id}
                data-layer={l.id}
                onPointerDown={(e) => begin(e, l, "move")}
                className={cn("absolute overflow-visible", l.locked || l.hidden ? "pointer-events-none" : "cursor-default")}
                style={{
                  left: l.x,
                  top: l.y,
                  width: l.w,
                  height: l.h,
                  background: paintCss(l.fill),
                  borderRadius: Math.min(l.radius, l.w / 2, l.h / 2),
                  opacity: l.hidden ? 0 : l.opacity / 100,
                  visibility: l.hidden ? "hidden" : undefined,
                  display: l.kind === "text" ? "flex" : undefined,
                  alignItems: "center",
                }}
              >
                {l.kind === "text" && (
                  <p
                    className="w-full [overflow-wrap:anywhere] whitespace-pre-wrap"
                    style={{ fontSize: l.size, fontWeight: l.weight, color: paintCss(l.color), textAlign: l.align === "end" ? "right" : l.align === "center" ? "center" : "left", lineHeight: 1.04, letterSpacing: (l.size ?? 0) > 80 ? "-0.02em" : undefined }}
                  >
                    {l.text}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        {guides.x.map((g) => (
          <span key={`x${g}`} aria-hidden="true" className="pointer-events-none absolute -inset-y-3 w-px bg-chart-5" style={{ left: g * scale }} />
        ))}
        {guides.y.map((g) => (
          <span key={`y${g}`} aria-hidden="true" className="pointer-events-none absolute -inset-x-3 h-px bg-chart-5" style={{ top: g * scale }} />
        ))}
        {selected && (
          <div
            ref={boxRef}
            tabIndex={0}
            role="button"
            aria-roledescription="layer"
            aria-label={`${selected.name}, ${kindLabel(selected.kind).toLowerCase()}${selected.locked ? ", locked" : ""}${selected.hidden ? ", hidden" : ""}, x ${selected.x}, y ${selected.y}, ${selected.w} by ${selected.h}`}
            aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Alt+ArrowRight Alt+ArrowDown Delete Escape"
            onKeyDown={onBoxKey}
            onPointerDown={onBoxDown}
            onDoubleClick={() => selected.kind === "text" && onEditText()}
            data-locked={selected.locked || undefined}
            className={cn(
              "absolute rounded-[1px] outline-none",
              shown ? "border border-chart-1" : "border border-dashed border-muted-foreground",
              editable ? "cursor-move" : "cursor-default",
              "focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_45%,transparent)]",
            )}
            style={{ left: selected.x * scale - 1, top: selected.y * scale - 1, width: selected.w * scale + 2, height: selected.h * scale + 2 }}
          >
            {editable &&
              handles.map((h) => (
                <span
                  key={h.id}
                  aria-hidden="true"
                  data-handle={h.id}
                  onPointerDown={(e) => begin(e, selected, "resize", h.edges)}
                  className={cn("absolute flex size-5 pointer-coarse:size-7", tiny ? "items-start justify-start p-0.5" : "-translate-x-1/2 -translate-y-1/2 items-center justify-center")}
                  style={{ left: `${(h.edges.x + 1) * 50}%`, top: `${(h.edges.y + 1) * 50}%`, cursor: `${h.id}-resize` }}
                >
                  <span className="size-2 rounded-[2px] border border-chart-1 bg-background shadow-xs pointer-coarse:size-2.5" />
                </span>
              ))}
            {live && (
              <span aria-hidden="true" className="pointer-events-none absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-md bg-foreground px-1.5 py-0.5 font-mono text-[11px] whitespace-nowrap text-background tabular-nums">
                {live.kind === "move" ? `${selected.x}, ${selected.y}` : `${selected.w} × ${selected.h}`}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- layer rail */

export interface LayerRailProps {
  layers: Layer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string, what: "hidden" | "locked") => void;
  onRestack: (id: string, step: 1 | -1) => void;
  onRemove: (id: string) => void;
  /** Set by the editor when a row should take focus after the next render (selection by keys, reorder, removal). */
  focusIdRef: { current: string | null };
  className?: string;
}

/**
 * Layers front to back. One row is a tab stop (the selected one): Up and Down move the selection, Home and End go to
 * the ends, Alt with Up or Down moves the layer forward or back, Delete removes it. The eye and lock buttons are for
 * the pointer; the inspector has the same switches for the keyboard.
 */
export function LayerRail({ layers, selectedId, onSelect, onToggle, onRestack, onRemove, focusIdRef, className }: LayerRailProps) {
  const list = useRef<HTMLUListElement>(null);
  const rows = layers.slice().reverse();
  const stop = rows.some((l) => l.id === selectedId) ? selectedId : (rows[0]?.id ?? null);

  // Reordering moves the focused row's node, and the browser drops focus when a node moves: put it back.
  useLayoutEffect(() => {
    const id = focusIdRef.current;
    if (!id) return;
    const el = list.current?.querySelector<HTMLButtonElement>(`[data-row="${CSS.escape(id)}"]`);
    if (el) {
      focusIdRef.current = null;
      el.focus();
    }
  });

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const l = rows[i]!;
    const go = (j: number) => {
      const t = rows[Math.max(0, Math.min(rows.length - 1, j))];
      if (!t) return;
      e.preventDefault();
      focusIdRef.current = t.id;
      onSelect(t.id);
    };
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      focusIdRef.current = l.id;
      onRestack(l.id, e.key === "ArrowUp" ? 1 : -1);
    } else if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(rows.length - 1);
    else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onRemove(l.id);
    }
  };

  return (
    <ul ref={list} aria-label="Layers, front to back" className={cn("flex flex-col gap-px p-1.5", className)}>
      {rows.map((l, i) => {
        const active = l.id === selectedId;
        return (
          <li key={l.id} className={cn("group/row flex items-center gap-0.5 rounded-lg pe-1", active ? "bg-[color-mix(in_srgb,var(--primary)_12%,transparent)]" : "hover:bg-muted")}>
            <button
              type="button"
              data-row={l.id}
              tabIndex={l.id === stop ? 0 : -1}
              aria-current={active || undefined}
              aria-label={`${l.name}, ${kindLabel(l.kind).toLowerCase()}${l.hidden ? ", hidden" : ""}${l.locked ? ", locked" : ""}`}
              aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Delete"
              onClick={() => onSelect(l.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn("flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg ps-2 text-start text-[13px] outline-none pointer-coarse:h-10", focusRing, active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground", l.hidden && "opacity-60")}
            >
              <span className={cn(active ? "text-primary" : "text-muted-foreground")}>{Glyph[l.kind]}</span>
              <span dir="auto" className="truncate">{l.name}</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-pressed={l.hidden}
              aria-label={`Hide ${l.name}`}
              title={l.hidden ? "Show" : "Hide"}
              onClick={() => onToggle(l.id, "hidden")}
              className={cn("flex size-7 shrink-0 items-center justify-center rounded-md outline-none pointer-coarse:size-9", l.hidden ? "text-foreground" : "text-muted-foreground/70 hover:text-foreground", !l.hidden && !active && "hidden group-hover/row:flex pointer-coarse:flex")}
            >
              {l.hidden ? Glyph.eyeOff : Glyph.eye}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-pressed={l.locked}
              aria-label={`Lock ${l.name}`}
              title={l.locked ? "Unlock" : "Lock"}
              onClick={() => onToggle(l.id, "locked")}
              className={cn("flex size-7 shrink-0 items-center justify-center rounded-md outline-none pointer-coarse:size-9", l.locked ? "text-foreground" : "text-muted-foreground/70 hover:text-foreground", !l.locked && !active && "hidden group-hover/row:flex pointer-coarse:flex")}
            >
              {l.locked ? Glyph.lock : Glyph.unlock}
            </button>
          </li>
        );
      })}
      {rows.length === 0 && <li className="px-2 py-6 text-center text-[13px] text-muted-foreground">No layers. Add text or a shape.</li>}
    </ul>
  );
}

/* --------------------------------------------------------------- inspector */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-border px-3 py-3 last:border-b-0">
      <h3 className="mb-2 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

/** Theme paints as a radio group: arrow keys move between them, the checked one is the tab stop. */
function Swatches({ label, value, onChange, allowNone, disabled }: { label: string; value: Paint | undefined; onChange: (p: Paint) => void; allowNone?: boolean; disabled?: boolean }) {
  const options: Paint[] = [...(allowNone ? (["none"] as Paint[]) : []), ...PAINTS.map((p) => p.value)];
  const current = value ?? "none";
  const at = Math.max(0, options.indexOf(current));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const fwd = e.key === "ArrowDown" || e.key === (rtl ? "ArrowLeft" : "ArrowRight");
    const back = e.key === "ArrowUp" || e.key === (rtl ? "ArrowRight" : "ArrowLeft");
    if (!fwd && !back) return;
    e.preventDefault();
    const j = (i + (fwd ? 1 : -1) + options.length) % options.length;
    onChange(options[j]!);
    refs.current[j]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} className="flex flex-wrap gap-1.5">
      {options.map((p, i) => (
        <button
          key={p}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={p === current}
          aria-label={paintLabel(p)}
          title={paintLabel(p)}
          tabIndex={i === at ? 0 : -1}
          disabled={disabled}
          onClick={() => onChange(p)}
          onKeyDown={(e) => onKey(e, i)}
          className={cn("relative size-6 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent)] outline-none disabled:opacity-50 pointer-coarse:size-8", focusRing, p === current && "ring-2 ring-primary ring-offset-2 ring-offset-card")}
          style={{ background: p === "none" ? "linear-gradient(135deg, transparent 45%, var(--destructive) 45%, var(--destructive) 55%, transparent 55%), var(--card)" : paintCss(p) }}
        />
      ))}
    </div>
  );
}

export interface InspectorProps {
  layer: Layer | null;
  board: Artboard;
  count: number;
  index: number;
  onPatch: (patch: Partial<Layer>, label: string, key: string | null) => void;
  onSettle: () => void;
  onRestack: (step: 1 | -1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  textRef: Ref<HTMLTextAreaElement>;
}

const WEIGHTS: { value: string; label: string }[] = [
  { value: "400", label: "Regular" },
  { value: "600", label: "Semibold" },
  { value: "800", label: "Heavy" },
];

/** Fields for the selected layer, retargeted when the selection changes. With nothing selected it shows the page and the shortcuts. */
export function Inspector({ layer, board, count, index, onPatch, onSettle, onRestack, onDuplicate, onRemove, textRef }: InspectorProps) {
  if (!layer) {
    return (
      <div className="px-3 py-3 text-[13px]">
        <h3 className="font-medium text-foreground">{board.name}</h3>
        <p className="mt-0.5 text-muted-foreground tabular-nums">
          <bdi>
            {board.w} × {board.h} px
          </bdi>{" "}
          · {count} {count === 1 ? "layer" : "layers"}
        </p>
        <h4 className="mt-4 mb-1.5 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">Keys</h4>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
          {[
            ["Arrows", "Move 1px, Shift 10px"],
            ["Alt + arrows", "Resize"],
            ["Delete", "Remove the layer"],
            ["Ctrl/⌘ D", "Duplicate"],
            ["Ctrl/⌘ Z", "Undo, Shift to redo"],
            ["Esc", "Clear the selection"],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-mono text-[11.5px] whitespace-nowrap text-foreground">{k}</dt>
              <dd className="text-muted-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  const off = layer.locked;
  const key = (f: string) => `${f}:${layer.id}`;
  const num = (f: "x" | "y" | "w" | "h" | "radius" | "opacity" | "size", label: string, extra: { min?: number; max?: number; unit?: string } = {}) => (
    <ScrubInput
      size="sm"
      label={label}
      aria-label={extra.unit === "%" ? `${label} (percent)` : undefined}
      value={(layer[f] as number | undefined) ?? 0}
      min={extra.min}
      max={extra.max}
      unit={extra.unit}
      track={false}
      disabled={off}
      onValueChange={(v) => onPatch({ [f]: Math.round(v) }, `Change ${layer.name}`, key(f))}
      onValueCommit={onSettle}
    />
  );
  const atFront = index === count - 1;
  const atBack = index === 0;
  const dim = "aria-disabled:opacity-50 aria-disabled:cursor-not-allowed";
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <span className="text-muted-foreground">{Glyph[layer.kind]}</span>
        <Input size="sm" aria-label="Layer name" value={layer.name} onChange={(e) => onPatch({ name: e.target.value }, "Rename layer", key("name"))} onBlur={onSettle} className="min-w-0 flex-1" />
      </div>
      {off && <p className="border-b border-border px-3 py-2 text-[12.5px] text-muted-foreground">Locked. Unlock it to move or edit it.</p>}
      <Section title="Layout">
        <div className="grid grid-cols-2 gap-1.5">
          {num("x", "X")}
          {num("y", "Y")}
          {num("w", "W", { min: 16, max: 4000 })}
          {num("h", "H", { min: 16, max: 4000 })}
        </div>
      </Section>
      {layer.kind === "text" && (
        <Section title="Text">
          <Textarea ref={textRef} aria-label="Text" minRows={2} resize="none" value={layer.text ?? ""} disabled={off} onChange={(e) => onPatch({ text: e.target.value }, `Edit ${layer.name}`, key("text"))} onBlur={onSettle} className="text-[13px]" />
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {num("size", "Size", { min: 8, max: 400 })}
            <Select size="sm" aria-label="Weight" options={WEIGHTS} value={String(layer.weight ?? 400)} disabled={off} onChange={(e) => onPatch({ weight: Number(e.target.value) as Weight }, `Change ${layer.name}`, null)} />
          </div>
          <div className="mt-2">
            <SegmentedControl
              size="sm"
              aria-label="Alignment"
              disabled={off}
              value={layer.align ?? "start"}
              onValueChange={(v) => onPatch({ align: v as TextAlign }, `Align ${layer.name}`, null)}
              options={[
                { value: "start", label: "", icon: Glyph.alignStart, ariaLabel: "Align left", title: "Align left" },
                { value: "center", label: "", icon: Glyph.alignCenter, ariaLabel: "Centre", title: "Centre" },
                { value: "end", label: "", icon: Glyph.alignEnd, ariaLabel: "Align right", title: "Align right" },
              ]}
              className="w-full"
            />
          </div>
          <p aria-hidden="true" className="mt-3 mb-1.5 text-[12px] text-muted-foreground">
            Colour
          </p>
          <Swatches label="Text colour" value={layer.color} disabled={off} onChange={(p) => onPatch({ color: p }, `Recolour ${layer.name}`, null)} />
        </Section>
      )}
      <Section title="Fill">
        <Swatches label="Fill" allowNone value={layer.fill} disabled={off} onChange={(p) => onPatch({ fill: p }, `Fill ${layer.name}`, null)} />
        <div className="mt-2.5 grid gap-1.5">
          {num("radius", "Radius", { min: 0, max: 2000 })}
          {num("opacity", "Opacity", { min: 0, max: 100, unit: "%" })}
        </div>
      </Section>
      <Section title="Arrange">
        <div className="grid grid-cols-2 gap-1.5">
          <Button size="sm" variant="secondary" icon={Glyph.up} aria-disabled={atFront || undefined} onClick={() => onRestack(1)} className={dim}>
            Forward
          </Button>
          <Button size="sm" variant="secondary" icon={Glyph.down} aria-disabled={atBack || undefined} onClick={() => onRestack(-1)} className={dim}>
            Backward
          </Button>
          <Button size="sm" variant="secondary" aria-pressed={layer.hidden} icon={layer.hidden ? Glyph.eyeOff : Glyph.eye} onClick={() => onPatch({ hidden: !layer.hidden }, `${layer.hidden ? "Show" : "Hide"} ${layer.name}`, null)}>
            {layer.hidden ? "Hidden" : "Visible"}
          </Button>
          <Button size="sm" variant="secondary" aria-pressed={layer.locked} icon={layer.locked ? Glyph.lock : Glyph.unlock} onClick={() => onPatch({ locked: !layer.locked }, `${layer.locked ? "Unlock" : "Lock"} ${layer.name}`, null)}>
            {layer.locked ? "Locked" : "Lock"}
          </Button>
          <Button size="sm" variant="secondary" icon={Glyph.copy} onClick={onDuplicate}>
            Duplicate
          </Button>
          <Button size="sm" variant="destructive" icon={Glyph.trash} onClick={onRemove}>
            Delete
          </Button>
        </div>
      </Section>
    </div>
  );
}
