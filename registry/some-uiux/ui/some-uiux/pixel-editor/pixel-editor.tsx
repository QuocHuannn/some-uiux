"use client";
/** @registry name="pixel-editor" type="ui" title="Pixel Editor" description="A small pixel art editor for icons, avatars and patterns: draw, erase, fill and straight lines on a grid of any size, with a mirror for symmetric shapes, undo and redo, and live previews at real size. Everything works from the keyboard, and the drawing comes out as a list of colours, an SVG or a PNG." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/pixel-brush-canvas at dae24ee. */

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { emptyPixels, fitPixels, floodCells, lineCells, mirrored, paintPixels, type Pixels } from "./pixel-art";

export { emptyPixels, fitPixels, pixelsToPng, pixelsToSvg, readPixels, type Pixels } from "./pixel-art";

export type PixelTool = "draw" | "erase" | "fill" | "line";

export interface PixelColor {
  /** Said when it is picked and when a cell is read out. */
  name: string;
  /** Any CSS colour a file can carry, such as "#3e63dd". Not a variable. */
  value: string;
}

export interface PixelEditorLabels extends Record<PixelTool, string> {
  mirror: string;
  undo: string;
  redo: string;
  clear: string;
  /** Names of the two rows of choices, for screen readers, as is everything below. */
  tool: string;
  colour: string;
  grid: (label: string, cols: number, rows: number) => string;
  gridRole: string;
  help: string;
  place: (row: number, column: number) => string;
  empty: string;
  filled: (cells: number, colour: string) => string;
  erased: string;
  lineStart: (place: string) => string;
  lineEnd: (place: string) => string;
  lineDropped: string;
  mirrorOn: string;
  mirrorOff: string;
  /** `left` is how many more steps there are that way. */
  undone: (left: number) => string;
  redone: (left: number) => string;
  cleared: string;
}

export interface PixelEditorProps {
  /** Colours row by row, null for an empty cell: cols × rows of them. */
  value?: Pixels;
  defaultValue?: Pixels;
  /** Called once for each stroke, fill, line, undo, redo and clear. */
  onValueChange?: (pixels: Pixels) => void;
  /** Default 16. */
  cols?: number;
  /** Default: as many as cols. */
  rows?: number;
  /** Nine or fewer can be picked with the number keys. */
  palette?: readonly PixelColor[];
  /** Names the drawing. Default "Pixel drawing". */
  label?: string;
  defaultTool?: PixelTool;
  /** Every stroke is repeated on the other half. */
  defaultMirror?: boolean;
  /** Sizes of the live previews beside the tools, in px. Default [32, 64]; [] for none. */
  previews?: readonly number[];
  /** Colour behind the empty cells, any CSS colour. Not part of the drawing. Default: the card, and in dark a lighter grey that dark colours show on. */
  paper?: string;
  /** Every word, for another language. */
  labels?: Partial<PixelEditorLabels>;
  /** Under the previews: your own buttons, or figures worked out from the drawing. */
  children?: ReactNode;
  className?: string;
}

/** Artwork colours, not interface colours: they go into the file and must not change with the theme. */
export const PIXEL_PALETTE: readonly PixelColor[] = [
  { name: "Ink", value: "#1f2430" },
  { name: "Brick", value: "#c8452f" },
  { name: "Amber", value: "#eea11a" },
  { name: "Leaf", value: "#3f9142" },
  { name: "Sea", value: "#1c84a6" },
  { name: "Violet", value: "#6a55c8" },
  { name: "Rose", value: "#e58ba0" },
  { name: "Clay", value: "#9a6a45" },
  { name: "Paper", value: "#f6f2e8" },
];

const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;
const TOOLS: { id: PixelTool; key: string; glyph: ReactNode }[] = [
  {
    id: "draw",
    key: "D",
    glyph: (
      <svg {...G}>
        <path d="M10.6 2.9 13.1 5.4 5.5 13H3v-2.5zM9 4.5 11.5 7" />
      </svg>
    ),
  },
  {
    id: "erase",
    key: "E",
    glyph: (
      <svg {...G}>
        <path d="M6.2 13 2.9 9.7a1 1 0 0 1 0-1.4l5.4-5.4a1 1 0 0 1 1.4 0l3.4 3.4a1 1 0 0 1 0 1.4L7.8 13zM13.5 13H6M5.6 5.6l4.8 4.8" />
      </svg>
    ),
  },
  {
    id: "fill",
    key: "F",
    glyph: (
      <svg {...G}>
        <path d="M6.8 2.5 12 7.7l-4.6 4.6a1 1 0 0 1-1.4 0L2.6 8.9a1 1 0 0 1 0-1.4l4.6-4.6M2.4 8.2h9.2" />
        <path d="M13.4 10.4c.7 1 1 1.6 1 2.1a1 1 0 1 1-2 0c0-.5.3-1.100 1-2.100z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: "line",
    key: "L",
    glyph: (
      <svg {...G}>
        <path d="M4.300 11.700 11.700 4.300M2.500 11.500h2v2h-2zM11.500 2.500h2v2h-2z" />
      </svg>
    ),
  },
];
const LABELS: PixelEditorLabels = {
  draw: "Draw",
  erase: "Erase",
  fill: "Fill",
  line: "Line",
  mirror: "Mirror",
  undo: "Undo",
  redo: "Redo",
  clear: "Clear",
  tool: "Tool",
  colour: "Colour",
  grid: (label, cols, rows) => `${label}, ${cols} by ${rows} cells`,
  gridRole: "drawing grid",
  help: "Arrow keys move between cells, Space uses the tool, Shift with an arrow paints on the way. D draws, E erases, F fills, L draws a line, M mirrors, 1 to 9 pick a colour, Control Z takes a step back.",
  place: (row, column) => `row ${row}, column ${column}`,
  empty: "empty",
  filled: (cells, colour) => `Filled ${cells} ${cells === 1 ? "cell" : "cells"} with ${colour}`,
  erased: "Erased",
  lineStart: (place) => `Line starts at ${place}. Move and press Space to end it.`,
  lineEnd: (place) => `Line to ${place}`,
  lineDropped: "Line dropped",
  mirrorOn: "Mirror on",
  mirrorOff: "Mirror off",
  undone: (left) => `Undone, ${left} more to undo`,
  redone: (left) => `Redone, ${left} more to redo`,
  cleared: "Cleared",
};
const HISTORY = 100;
const TOOL = "grid size-9 flex-none cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground motion-reduce:transition-none pointer-coarse:size-10";
const ON = "bg-foreground/10 text-foreground hover:bg-foreground/10 dark:bg-foreground/16 dark:hover:bg-foreground/16";

/** The drawing at its real size. */
function Preview({ pixels, cols, rows, size }: { pixels: Pixels; cols: number; rows: number; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) paintPixels(ref.current, pixels, cols, rows);
  }, [pixels, cols, rows]);
  return <canvas ref={ref} width={cols} height={rows} className="block [image-rendering:pixelated]" style={{ width: size, height: (size * rows) / cols }} />;
}

/**
 * PixelEditor: one focusable drawing surface with a cell cursor. The pointer and the keyboard go through the same
 * strokes, so a line, a fill or a mirrored shape is the same work either way.
 */
export function PixelEditor({ value, defaultValue, onValueChange, cols = 16, rows = cols, palette = PIXEL_PALETTE, label = "Pixel drawing", defaultTool = "draw", defaultMirror = false, previews = [32, 64], paper, labels, children, className }: PixelEditorProps) {
  const words = { ...LABELS, ...labels };
  const uid = useId();
  const [own, setOwn] = useState<Pixels>(() => defaultValue ?? emptyPixels(cols, rows));
  // A new grid size crops or extends the drawing instead of scrambling its rows.
  const [grid, setGrid] = useState({ cols, rows });
  // What a stroke in progress looks like: kept out of `pixels` until the hand lifts.
  const [draft, setDraft] = useState<Pixels | null>(null);
  /** Where a line drawn with the keys starts. */
  const [anchor, setAnchor] = useState<number | null>(null);
  let base = own;
  if (grid.cols !== cols || grid.rows !== rows) {
    base = fitPixels(own, cols, rows, grid.cols);
    setGrid({ cols, rows });
    setOwn(base);
    // Cells are counted row by row, so nothing half drawn means the same on another grid.
    setDraft(null);
    setAnchor(null);
  }
  const pixels = fitPixels(value ?? base, cols, rows);

  const [tool, setTool] = useState(defaultTool);
  const [colorAt, setColorAt] = useState(0);
  const [mirror, setMirror] = useState(defaultMirror);
  const color = palette[Math.min(colorAt, palette.length - 1)] ?? PIXEL_PALETTE[0]!;
  const [cursor, setCursor] = useState(() => Math.floor(rows / 2) * cols + Math.floor(cols / 2));
  const cell = Math.min(cursor, cols * rows - 1);
  const [keys, setKeys] = useState(false);
  const [said, setSaid] = useState("");
  const [past, setPast] = useState<{ back: Pixels[]; forward: Pixels[]; of: string; tip: Pixels | null }>({ back: [], forward: [], of: `${cols}x${rows}`, tip: null });
  const same = (a: Pixels, b: Pixels) => a === b || (a.length === b.length && a.every((c, i) => c === b[i]));
  // Steps of another grid size, or of a drawing the page has replaced since, cannot be taken back into this one.
  const history = past.of === `${cols}x${rows}` && (!past.tip || same(past.tip, pixels)) ? past : { back: [], forward: [], of: `${cols}x${rows}`, tip: null };

  const both = (cells: readonly number[]) => (mirror ? cells.flatMap((c) => [c, mirrored(c, cols)]) : cells);
  const ink = tool === "erase" ? null : color.value;
  const over = (on: Pixels, cells: readonly number[]) => {
    const next = on.slice();
    for (const c of both(cells)) next[c] = ink;
    return next;
  };
  // A line with one end set follows the cursor, the colour and the mirror until the other end is.
  const shown = draft ?? (anchor === null ? pixels : over(pixels, lineCells(anchor, cell, cols)));

  const surface = useRef<HTMLCanvasElement>(null);
  const pour = useRef<{ cells: number[]; from: Pixels } | null>(null);
  useLayoutEffect(() => {
    const el = surface.current;
    if (!el) return;
    const run = pour.current;
    pour.current = null;
    if (!run || run.cells.length < 6 || prefersReducedMotion()) return paintPixels(el, shown, cols, rows);
    // A fill spreads from where it was poured, in about a quarter of a second whatever its size.
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 260);
      const mix = run.from.slice();
      for (let k = 0; k < Math.ceil(t * run.cells.length); k++) mix[run.cells[k]!] = shown[run.cells[k]!]!;
      paintPixels(el, t < 1 ? mix : shown, cols, rows);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      paintPixels(el, shown, cols, rows);
    };
  }, [shown, cols, rows]);

  /* ── Changes ── */
  const put = (next: Pixels) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const commit = (next: Pixels, words?: string) => {
    if (same(next, pixels)) return false;
    setPast({ back: [...history.back.slice(-(HISTORY - 1)), pixels], forward: [], of: history.of, tip: next });
    put(next);
    if (words) setSaid(words);
    return true;
  };
  const undo = () => {
    const prev = history.back.at(-1);
    if (!prev || draft) return;
    setPast({ back: history.back.slice(0, -1), forward: [...history.forward, pixels], of: history.of, tip: prev });
    put(prev);
    setSaid(words.undone(history.back.length - 1));
  };
  const redo = () => {
    const next = history.forward.at(-1);
    if (!next || draft) return;
    setPast({ back: [...history.back, pixels], forward: history.forward.slice(0, -1), of: history.of, tip: next });
    put(next);
    setSaid(words.redone(history.forward.length - 1));
  };
  const blank = pixels.every((c) => c === null);
  const clear = () => !blank && !draft && commit(emptyPixels(cols, rows), words.cleared);

  const place = (i: number) => words.place(Math.floor(i / cols) + 1, (i % cols) + 1);
  const nameOf = (c: string | null | undefined) => (c ? (palette.find((p) => p.value.toLowerCase() === c.toLowerCase())?.name ?? c) : words.empty);
  const fill = (at: number) => {
    const cells = [...new Set([at, ...(mirror ? [mirrored(at, cols)] : [])].flatMap((s) => floodCells(pixels, s, cols)))];
    const next = pixels.slice();
    for (const c of cells) next[c] = ink;
    pour.current = { cells, from: pixels };
    if (!commit(next, words.filled(cells.length, color.name))) pour.current = null;
  };

  /* ── Pointer ── */
  const stroke = useRef<{ id: number; from: number; last: number; on: Pixels } | null>(null);
  const cellAt = (e: ReactPointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.min(cols - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * cols)));
    const y = Math.min(rows - 1, Math.max(0, Math.floor(((e.clientY - box.top) / box.height) * rows)));
    return y * cols + x;
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !e.isPrimary || stroke.current) return;
    const at = cellAt(e);
    setCursor(at);
    setKeys(false);
    setAnchor(null);
    if (tool === "fill") return fill(at);
    e.currentTarget.setPointerCapture(e.pointerId);
    const on = over(pixels, [at]);
    stroke.current = { id: e.pointerId, from: at, last: at, on };
    setDraft(on);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const at = cellAt(e);
    if (at !== cell) setCursor(at);
    if (keys) setKeys(false);
    const s = stroke.current;
    if (!s || s.id !== e.pointerId || at === s.last) return;
    s.on = tool === "line" ? over(pixels, lineCells(s.from, at, cols)) : over(s.on, lineCells(s.last, at, cols));
    s.last = at;
    setDraft(s.on);
  };
  const lift = (e: ReactPointerEvent<HTMLElement>, keep: boolean) => {
    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    stroke.current = null;
    setDraft(null);
    if (keep && s.on.length === pixels.length) commit(s.on);
  };

  /* ── Keyboard ── */
  const pick = (next: PixelTool) => {
    setTool(next);
    setAnchor(null);
    setSaid(words[next]);
  };
  // A colour is for painting: with the eraser in hand it brings the pencil back.
  const dip = (i: number) => {
    setColorAt(i);
    if (tool === "erase") setTool("draw");
  };
  const act = (at: number) => {
    if (tool === "fill") return fill(at);
    if (tool !== "line") return commit(over(pixels, [at]), `${tool === "erase" ? words.erased : color.name}, ${place(at)}`);
    if (anchor === null) {
      setAnchor(at);
      setSaid(words.lineStart(place(at)));
      return;
    }
    setAnchor(null);
    commit(over(pixels, lineCells(anchor, at, cols)), words.lineEnd(place(at)));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const command = e.metaKey || e.ctrlKey;
    if (command && e.key.toLowerCase() === "z") {
      e.preventDefault();
      return e.shiftKey ? redo() : undo();
    }
    if (command && e.key.toLowerCase() === "y") {
      e.preventDefault();
      return redo();
    }
    if (command || e.altKey || stroke.current) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      e.preventDefault();
      const x = Math.min(cols - 1, Math.max(0, (cell % cols) + step[0]!));
      const y = Math.min(rows - 1, Math.max(0, Math.floor(cell / cols) + step[1]!));
      const to = y * cols + x;
      setCursor(to);
      setKeys(true);
      // Shift paints on the way, like dragging.
      if (e.shiftKey && (tool === "draw" || tool === "erase")) commit(over(pixels, [cell, to]));
      setSaid(`${place(to)}, ${nameOf((e.shiftKey && tool === "draw" ? color.value : e.shiftKey && tool === "erase" ? null : pixels[to]) ?? null)}`);
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setKeys(true);
      if (!e.repeat) act(cell);
      return;
    }
    if (e.key === "Escape" && anchor !== null) {
      e.preventDefault();
      e.stopPropagation();
      setAnchor(null);
      setSaid(words.lineDropped);
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      const next = pixels.slice();
      for (const c of both([cell])) next[c] = null;
      commit(next, `${words.erased}, ${place(cell)}`);
      return;
    }
    if (/^[1-9]$/.test(e.key) && palette[Number(e.key) - 1]) {
      dip(Number(e.key) - 1);
      setSaid(palette[Number(e.key) - 1]!.name);
      return;
    }
    const by = TOOLS.find((t) => t.key.toLowerCase() === e.key.toLowerCase());
    if (by) return pick(by.id);
    if (e.key.toLowerCase() === "m") {
      setMirror(!mirror);
      setSaid(mirror ? words.mirrorOff : words.mirrorOn);
    }
  };

  /** Arrow keys inside a row of choices. */
  const walk = (e: KeyboardEvent<HTMLElement>, n: number, at: number, set: (i: number) => void) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const to = { ArrowRight: at + rtl, ArrowLeft: at - rtl, ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + n) % n;
    set(next);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[next]?.focus();
  };
  const [active, setActive] = useState(false);
  const [hover, setHover] = useState(false);
  const marks = active || hover ? both([cell]) : [];

  return (
    <div role="group" aria-label={label} className={cn("@container w-full", className)}>
      <div className="grid gap-4 @md:grid-cols-[minmax(0,1fr)_auto]">
        <div
          role="application"
          aria-label={words.grid(label, cols, rows)}
          aria-roledescription={words.gridRole}
          aria-describedby={`${uid}-help`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={(e) => {
            setActive(true);
            if (e.currentTarget.matches(":focus-visible")) setKeys(true);
          }}
          onBlur={() => {
            setActive(false);
            setKeys(false);
            // A line left half drawn is dropped, not kept waiting.
            setAnchor(null);
          }}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => lift(e, true)}
          onPointerCancel={(e) => lift(e, false)}
          onLostPointerCapture={(e) => lift(e, true)}
          dir="ltr"
          className={cn("relative w-full cursor-crosshair touch-none self-start overflow-hidden rounded-lg bg-card dark:bg-[color-mix(in_oklab,var(--card)_68%,var(--foreground))] shadow-[0_0_0_1px_var(--border)] select-none", focusRing)}
          style={{ aspectRatio: `${cols} / ${rows}`, background: paper }}
        >
          <canvas ref={surface} aria-hidden="true" width={cols} height={rows} className="absolute inset-0 block size-full [image-rendering:pixelated]" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: "linear-gradient(to right, rgb(128 128 128 / 0.26) 1px, transparent 1px), linear-gradient(to bottom, rgb(128 128 128 / 0.26) 1px, transparent 1px)",
              backgroundSize: `${100 / cols}% 100%, 100% ${100 / rows}%`,
              // Drawn over the art too, so the cells can be counted; the outer edge is the frame's.
              backgroundPosition: "-1px 0, 0 -1px",
            }}
          />
          {mirror ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[color:var(--su-accent,var(--primary))]/60" /> : null}
          {marks.map((m, i) => (
            <span
              key={i}
              aria-hidden="true"
              data-su-cursor=""
              className={cn("pointer-events-none absolute rounded-[2px] outline-2 -outline-offset-1 outline-solid", keys ? "outline-foreground" : "outline-foreground/45", i > 0 && "opacity-50")}
              style={{ left: `${((m % cols) / cols) * 100}%`, top: `${(Math.floor(m / cols) / rows) * 100}%`, width: `${100 / cols}%`, height: `${100 / rows}%`, boxShadow: "inset 0 0 0 1.5px var(--card)" }}
            />
          ))}
        </div>

        <div className="flex flex-col gap-4 @md:w-[156px]">
          <div className="flex flex-wrap items-center gap-1 @md:-ms-1">
            <div role="radiogroup" aria-label={words.tool} className="flex gap-1" onKeyDown={(e) => walk(e, TOOLS.length, TOOLS.findIndex((t) => t.id === tool), (i) => pick(TOOLS[i]!.id))}>
              {TOOLS.map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={tool === t.id} aria-label={words[t.id]} title={`${words[t.id]} (${t.key})`} tabIndex={tool === t.id ? 0 : -1} onClick={() => pick(t.id)} className={cn(TOOL, tool === t.id && ON, focusRing)}>
                  {t.glyph}
                </button>
              ))}
            </div>
            <button type="button" aria-pressed={mirror} aria-label={words.mirror} title={`${words.mirror} (M)`} onClick={() => setMirror(!mirror)} className={cn(TOOL, mirror && ON, focusRing)}>
              <svg {...G}>
                <path d="M8 2.500v11M5.500 4.500v7L2 11.500zM10.500 4.500v7l3.500 0z" />
              </svg>
            </button>
            <button type="button" aria-label={words.undo} title={words.undo} aria-disabled={!history.back.length || undefined} onClick={undo} className={cn(TOOL, focusRing)}>
              <svg {...G}>
                <path d="M5.500 3.500 2.750 6.250 5.500 9M3 6.250h6.250a3.250 3.250 0 0 1 0 6.500H6.500" />
              </svg>
            </button>
            <button type="button" aria-label={words.redo} title={words.redo} aria-disabled={!history.forward.length || undefined} onClick={redo} className={cn(TOOL, focusRing)}>
              <svg {...G}>
                <path d="M10.500 3.500 13.250 6.250 10.500 9M13 6.250H6.750a3.250 3.250 0 0 0 0 6.500H9.500" />
              </svg>
            </button>
            <button type="button" aria-label={words.clear} title={words.clear} aria-disabled={blank || undefined} onClick={clear} className={cn(TOOL, focusRing)}>
              <svg {...G}>
                <path d="M3 4.500h10M6.250 4.500V3h3.500v1.500M4.250 4.500l.6 8.500h6.300l.6-8.500" />
              </svg>
            </button>
          </div>

          <div role="radiogroup" aria-label={words.colour} className="flex flex-wrap gap-2" onKeyDown={(e) => walk(e, palette.length, Math.min(colorAt, palette.length - 1), dip)}>
            {palette.map((c, i) => {
              const on = i === Math.min(colorAt, palette.length - 1);
              return (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={c.name}
                  title={i < 9 ? `${c.name} (${i + 1})` : c.name}
                  tabIndex={on ? 0 : -1}
                  onClick={() => dip(i)}
                  className={cn("size-6 cursor-pointer rounded-md shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent)] transition-[box-shadow] duration-(--su-dur-fast) motion-reduce:transition-none pointer-coarse:size-8", on && "shadow-[0_0_0_2px_var(--background),0_0_0_3.5px_var(--foreground)]!", focusRing, on && "focus-visible:outline-offset-5!")}
                  style={{ background: c.value }}
                />
              );
            })}
          </div>

          {previews.length ? (
            <div aria-hidden="true" className="flex items-end gap-4">
              {previews.map((size) => (
                <Preview key={size} pixels={shown} cols={cols} rows={rows} size={size} />
              ))}
            </div>
          ) : null}
          {children}
        </div>
      </div>
      <p id={`${uid}-help`} className="sr-only">
        {words.help}
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default PixelEditor;
