"use client";
/** @registry name="flame-graph" type="ui" title="Flame Graph" description="A sampled call tree as stacked frames whose width is their total time: root on top (icicle) or at the bottom (flame), coloured by module, click or Enter to zoom into a frame with a breadcrumb back, search that highlights matching frames and their share, arrow keys between callers, callees and siblings, a tooltip with total and self time, and a self-time legend." */
/* Adapted from klar-run/klar (MIT, © 2026 The Klar authors) src/components/charts/tech/FlameGraph.tsx @dff08d8. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { niceTicks } from "@/components/ui/some-uiux/chart/chart-utils";

export interface FlameNode {
  /** The function or span name: "router.pick_model". */
  name: string;
  /** The package, service or kind; frames are coloured by it. Default "other". */
  module?: string;
  /** Time spent in this frame itself, not in its children (samples or ms). */
  self?: number;
  children?: FlameNode[];
}

export interface FlameGraphProps {
  root: FlameNode;
  /** Names the graph for assistive tech and captions its table: "CPU profile of the agent worker, 60 s". */
  label: string;
  /** "icicle" puts the root on top; "flame" grows upward from it. Default "icicle". */
  orientation?: "icicle" | "flame";
  /** A total or self value as text. Default: grouped integers + " samples". */
  format?: (n: number) => string;
  /** A ruler tick as text. Default: compact numbers. */
  ruler?: (n: number) => string;
  /** A colour per module; others take the chart palette by drawn area. */
  colors?: Record<string, string>;
  /** The search field, the breadcrumb and Reset over the graph. Default true. */
  toolbar?: boolean;
  /** The self time by module under the graph; hover one to light its frames. Default true. */
  legend?: boolean;
  /** Height of one row of frames in px. Default 22. */
  rowHeight?: number;
  /** Search text to start with. */
  defaultQuery?: string;
  /** Shown when the profile has no time. Default "No samples". */
  empty?: string;
  className?: string;
}

interface Frame {
  id: number;
  name: string;
  module: string;
  self: number;
  total: number;
  depth: number;
  /** Start and end from the left edge of the root, in the profile's unit. */
  x0: number;
  x1: number;
  parent: number;
}

/** Flatten the tree into frames laid left to right, children sorted by total (widest first). */
export function flameFrames(root: FlameNode): { frames: Frame[]; depth: number } {
  const frames: Frame[] = [];
  const totals = new Map<FlameNode, number>();
  const total = (n: FlameNode): number => {
    const t = Math.max(0, n.self ?? 0) + (n.children ?? []).reduce((a, c) => a + total(c), 0);
    totals.set(n, t);
    return t;
  };
  total(root);
  let depth = 0;
  const walk = (n: FlameNode, d: number, x0: number, parent: number) => {
    const id = frames.length;
    const t = totals.get(n) ?? 0;
    frames.push({ id, name: n.name, module: n.module ?? "other", self: Math.max(0, n.self ?? 0), total: t, depth: d, x0, x1: x0 + t, parent });
    depth = Math.max(depth, d);
    let x = x0;
    for (const c of [...(n.children ?? [])].sort((a, b) => (totals.get(b) ?? 0) - (totals.get(a) ?? 0))) {
      if (!(totals.get(c)! > 0)) continue;
      walk(c, d + 1, x, id);
      x += totals.get(c)!;
    }
  };
  walk(root, 0, 0, -1);
  return { frames, depth };
}

const PALETTE = [
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-5, oklch(0.62 0.19 20))",
  "var(--chart-2, oklch(0.62 0 0))",
  "color-mix(in oklab, var(--chart-1, oklch(0.585 0.2 277)) 55%, var(--chart-3, oklch(0.66 0.14 160)))",
  "color-mix(in oklab, var(--chart-4, oklch(0.74 0.15 75)) 55%, var(--chart-5, oklch(0.62 0.19 20)))",
  "color-mix(in oklab, var(--chart-1, oklch(0.585 0.2 277)) 55%, var(--chart-5, oklch(0.62 0.19 20)))",
];
const BG = "var(--su-chart-bg, var(--card))";
const RULER = 22;
const CHAR = 6.6; // An 11 px monospace glyph.
const groupInt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const share = (v: number) => `${v >= 0.1 ? Number((v * 100).toFixed(1)) : Number((v * 100).toFixed(2))}%`;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-52 max-w-80 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";
const ease = (t: number) => 1 - (1 - t) ** 3;

/** Eases one range into another over 360 ms and hands `draw` each step. Returns what stops it. */
function glide([a0, b0]: [number, number], [a1, b1]: [number, number], draw: (view: [number, number]) => void) {
  const t0 = performance.now();
  const tick = (now: number) => {
    // The first frame's time can be just before t0.
    const k = ease(Math.max(0, Math.min(1, (now - t0) / 360)));
    draw([a0 + (a1 - a0) * k, b0 + (b1 - b0) * k]);
    if (k < 1) id = requestAnimationFrame(tick);
  };
  let id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}

/** A flame graph. One tab stop: arrow keys walk the frames, Enter zooms in, Escape hides the tooltip and then zooms out. */
export function FlameGraph({
  root,
  label,
  orientation = "icicle",
  format = (n) => `${groupInt.format(n)} samples`,
  ruler = compact,
  colors,
  toolbar = true,
  legend = true,
  rowHeight = 22,
  defaultQuery = "",
  empty = "No samples",
  className,
}: FlameGraphProps) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const stopZoom = useRef<(() => void) | null>(null);
  const [width, setWidth] = useState(0);
  const { frames, depth: maxDepth } = useMemo(() => flameFrames(root), [root]);
  const rootTotal = frames[0]?.total ?? 0;
  const drawn = rootTotal > 0;
  const [focusId, setFocusId] = useState(0);
  const [view, setView] = useState<[number, number]>([0, rootTotal || 1]);
  const [hover, setHover] = useState<number | null>(null);
  const [keyed, setKeyed] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [query, setQuery] = useState(defaultQuery);
  const [lit, setLit] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
    // The box is only there with samples to draw: a profile can start empty and fill in later.
  }, [drawn]);
  // A zoom under way belongs to the profile it started on.
  useLayoutEffect(() => () => stopZoom.current?.(), [root]);

  // A new profile resets the zoom.
  const [seen, setSeen] = useState(root);
  if (seen !== root) {
    setSeen(root);
    setFocusId(0);
    setView([0, rootTotal || 1]);
    setKeyed(null);
    setHover(null);
  }

  const zoomTo = (id: number) => {
    const f = frames[id];
    if (!f) return;
    setFocusId(id);
    stopZoom.current?.();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setView([f.x0, f.x1]);
    else stopZoom.current = glide(view, [f.x0, f.x1], setView);
  };

  const modules = useMemo(() => {
    const area = new Map<string, number>();
    const self = new Map<string, number>();
    const order: string[] = [];
    for (const f of frames) {
      if (!area.has(f.module)) order.push(f.module);
      area.set(f.module, (area.get(f.module) ?? 0) + f.total);
      self.set(f.module, (self.get(f.module) ?? 0) + f.self);
    }
    // The most visible modules get the most distinct colours.
    const ranked = [...order].sort((a, b) => (area.get(b) ?? 0) - (area.get(a) ?? 0));
    const color = new Map<string, string>();
    let k = 0;
    for (const m of ranked) color.set(m, colors?.[m] ?? PALETTE[k++ % PALETTE.length]!);
    const list = order.map((m) => ({ id: m, color: color.get(m)!, self: self.get(m) ?? 0 })).filter((m) => m.self > 0).sort((a, b) => b.self - a.self);
    return { color, list };
  }, [frames, colors]);

  const q = query.trim().toLowerCase();
  const match = useMemo(() => {
    if (!q) return null;
    const set = new Set<number>();
    for (const f of frames) if (f.name.toLowerCase().includes(q) || f.module.toLowerCase().includes(q)) set.add(f.id);
    // Time under a match, not counting a match nested in another one twice.
    let covered = 0;
    for (const id of set) {
      let p = frames[id]!.parent;
      let nested = false;
      while (p >= 0 && !nested) {
        nested = set.has(p);
        p = frames[p]!.parent;
      }
      if (!nested) covered += frames[id]!.total;
    }
    return { set, covered };
  }, [q, frames]);

  const path = useMemo(() => {
    const out: Frame[] = [];
    for (let p = focusId; p >= 0 && frames[p]; p = frames[p]!.parent) out.unshift(frames[p]!);
    return out;
  }, [focusId, frames]);
  const focusFrame = frames[focusId];

  const [v0, v1] = view;
  const span = v1 - v0 || 1;
  const px = (x: number) => ((x - v0) / span) * width;
  const yOf = (d: number) => (orientation === "icicle" ? RULER + d * rowHeight : RULER + (maxDepth - d) * rowHeight);
  const H = RULER + (maxDepth + 1) * rowHeight;
  const visible = (f: Frame) => f.x1 > v0 && f.x0 < v1 && px(Math.min(v1, f.x1)) - px(Math.max(v0, f.x0)) >= 0.7;
  const ticks = useMemo(() => (width ? niceTicks(v0, v1, Math.max(2, Math.floor(width / 120))).filter((t) => t >= v0 - 1e-9 && t <= v1 + 1e-9) : []), [v0, v1, width]);

  const active = hidden ? null : hover ?? keyed;
  const [tipId, setTipId] = useState<number | null>(null);
  if (active !== null && active !== tipId) setTipId(active);
  const tipFrame = tipId !== null ? frames[tipId] : undefined;

  useLayoutEffect(() => {
    const el = box.current;
    const t = tipRef.current;
    if (active === null || !el || !t) return;
    const f = frames[active];
    if (!f) return;
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    // At the pointer, or under the frame's left edge for the keyboard.
    const ax = hover !== null && at ? at.x : Math.max(0, px(Math.max(v0, f.x0))) + 8;
    const ay = hover !== null && at ? at.y : yOf(f.depth) + rowHeight;
    const x = Math.max(0, Math.min(el.clientWidth - w, ax + 12 + w <= el.clientWidth ? ax + 12 : ax - 12 - w));
    const y = ay + 14 + h <= el.clientHeight || ay - 14 - h < 0 ? ay + 14 : ay - 14 - h;
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, hover, at, view, width, rowHeight, orientation, tipId]); // eslint-disable-line react-hooks/exhaustive-deps -- px and yOf derive from these

  if (!drawn) {
    return (
      <div role="img" aria-label={`${label}: no samples`} className={cn("grid min-h-32 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        {empty}
      </div>
    );
  }

  const fillOf = (f: Frame) => {
    const base = modules.color.get(f.module)!;
    if (match) return match.set.has(f.id) ? `color-mix(in oklab, ${base} 62%, ${BG})` : `color-mix(in oklab, var(--foreground) 7%, ${BG})`;
    if (lit && lit !== f.module) return `color-mix(in oklab, ${base} 14%, ${BG})`;
    return `color-mix(in oklab, ${base} ${36 + (f.depth % 3) * 6}%, ${BG})`;
  };
  const describe = (f: Frame) => {
    const parent = f.parent >= 0 ? frames[f.parent] : undefined;
    return `${f.name}, ${f.module}. Total ${format(f.total)}, ${share(f.total / rootTotal)} of the profile${parent ? `, ${share(f.total / (parent.total || 1))} of ${parent.name}` : ""}. Self ${format(f.self)}. Depth ${f.depth}.`;
  };
  const crumbs = path.length > 4 ? [path[0]!, null, ...path.slice(-2)] : path;

  const fromPointer = (e: ReactPointerEvent<SVGGElement>, id: number) => {
    const el = box.current;
    if (!el) return;
    const R = el.getBoundingClientRect();
    const s = layoutScale(el);
    setAt({ x: (e.clientX - R.left) / s.x, y: (e.clientY - R.top) / s.y });
    setHidden(false);
    setKeyed(null);
    setHover(id);
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const cur = keyed !== null ? frames[keyed] : undefined;
    const show = (f: Frame | undefined) => {
      e.preventDefault();
      if (!f) return;
      setHover(null);
      setHidden(false);
      setKeyed(f.id);
    };
    if (e.key === "Escape") {
      if (active !== null) {
        e.preventDefault();
        setHidden(true);
        return;
      }
      if (focusFrame && focusFrame.parent >= 0) {
        e.preventDefault();
        zoomTo(focusFrame.parent);
      }
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && cur) {
      e.preventDefault();
      zoomTo(cur.id);
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(e.key)) return;
    if (!cur || e.key === "Home") return show(focusFrame);
    const callee = orientation === "icicle" ? "ArrowDown" : "ArrowUp";
    if (e.key === callee) return show(frames.filter((f) => f.parent === cur.id && visible(f)).sort((a, b) => a.x0 - b.x0)[0] ?? cur);
    if (e.key === "ArrowUp" || e.key === "ArrowDown") return show(cur.parent >= 0 ? frames[cur.parent] : cur);
    const row = frames.filter((f) => f.depth === cur.depth && visible(f)).sort((a, b) => a.x0 - b.x0);
    const i = row.findIndex((f) => f.id === cur.id);
    return show(row[Math.max(0, Math.min(row.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))] ?? cur);
  };

  return (
    <figure data-slot="flame-graph" className={cn("relative m-0 flex w-full flex-col gap-3", className)}>
      {toolbar && (
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Zoom path" className="flex min-w-0 flex-1 basis-60 items-center gap-0.5 overflow-hidden font-mono text-[12px]">
            {crumbs.map((f, i) =>
              f === null ? (
                <span key={`gap${i}`} aria-hidden="true" className="px-1 text-muted-foreground">
                  …
                </span>
              ) : (
                <span key={f.id} className="flex min-w-0 items-center gap-0.5">
                  {i > 0 && (
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 4l4 4-4 4" />
                    </svg>
                  )}
                  <button
                    type="button"
                    aria-current={f.id === focusId ? "location" : undefined}
                    onClick={() => zoomTo(f.id)}
                    className={cn(
                      "max-w-48 truncate rounded-md px-1.5 py-0.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                      f.id === focusId ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      focusRing,
                    )}
                  >
                    {f.name}
                  </button>
                </span>
              ),
            )}
            {focusId !== 0 && focusFrame && <span className="ml-1 flex-none text-[11.5px] text-muted-foreground tabular-nums">{share(focusFrame.total / rootTotal)} of profile</span>}
          </nav>
          <div className="flex flex-none items-center gap-2">
            <Input
              size="sm"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search frames"
              aria-label="Search frames by name or module"
              className="w-44"
              icon={
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
                  <circle cx="7" cy="7" r="4.25" />
                  <path d="M10.25 10.25L13.5 13.5" />
                </svg>
              }
              trailing={
                query ? (
                  <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className={cn("grid size-6 place-items-center rounded-[7px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
                      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                    </svg>
                  </button>
                ) : undefined
              }
            />
            <Button variant="secondary" size="sm" disabled={focusId === 0} onClick={() => zoomTo(0)}>
              Reset zoom
            </Button>
          </div>
          <p role="status" className={cn("w-full text-[12px] text-muted-foreground tabular-nums", !match && "sr-only")}>
            {match ? (match.set.size ? `${match.set.size} ${match.set.size === 1 ? "frame matches" : "frames match"}, ${share(match.covered / rootTotal)} of the profile` : "No frame matches") : ""}
          </p>
        </div>
      )}

      <div ref={box} className="relative w-full" style={{ height: H }}>
        {width > 0 && (
          <svg
            width={width}
            height={H}
            viewBox={`0 0 ${width} ${H}`}
            role="img"
            tabIndex={0}
            aria-label={`${label}. Flame graph of ${format(rootTotal)}, ${frames.length} frames, zoomed to ${focusFrame?.name ?? ""}. Arrow keys walk the frames, Enter zooms in, Escape zooms out; the table of frames follows.`}
            aria-describedby={`${uid}-live`}
            className={cn("block touch-pan-y overflow-hidden rounded-md text-muted-foreground select-none", focusRing)}
            onKeyDown={onKey}
            onFocus={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) return;
              setHidden(false);
              setKeyed((k) => k ?? focusId);
            }}
            onBlur={() => {
              setKeyed(null);
              setHover(null);
            }}
            onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
          >
            <rect x={0} y={0} width={width} height={RULER - 6} rx={4} fill="currentColor" fillOpacity={0.07} />
            {ticks.map((t) => (
              <g key={t}>
                <line x1={px(t)} x2={px(t)} y1={RULER - 10} y2={H} stroke="currentColor" strokeOpacity={0.12} strokeDasharray="1 3" />
                {px(t) < width - 30 && (
                  <text x={px(t) + 4} y={11.5} fontSize={10.5} fill="currentColor" className="tabular-nums">
                    {ruler(t)}
                  </text>
                )}
              </g>
            ))}
            {frames.map((f) => {
              // Callers of the zoomed frame span the full width as context.
              const ancestor = focusFrame !== undefined && f.depth < focusFrame.depth && f.x0 <= focusFrame.x0 && f.x1 >= focusFrame.x1;
              if (!ancestor && !visible(f)) return null;
              const a = ancestor ? 0 : Math.max(0, px(f.x0));
              const b = ancestor ? width : Math.min(width, px(f.x1));
              const w = b - a;
              const y = yOf(f.depth);
              const on = active === f.id;
              const chars = Math.floor((w - 10) / CHAR);
              const text = chars >= 3 ? (f.name.length <= chars ? f.name : `${f.name.slice(0, chars - 1)}…`) : "";
              const dim = match ? !match.set.has(f.id) : false;
              return (
                <g
                  key={f.id}
                  className="cursor-pointer"
                  onPointerEnter={(e) => fromPointer(e, f.id)}
                  onPointerMove={(e) => fromPointer(e, f.id)}
                  onClick={() => zoomTo(f.id)}
                >
                  <rect
                    x={a + 0.5}
                    y={y + 0.5}
                    width={Math.max(0.5, w - 1)}
                    height={rowHeight - 1.5}
                    rx={Math.min(3, w / 3)}
                    fill={ancestor ? `color-mix(in oklab, var(--foreground) 9%, ${BG})` : fillOf(f)}
                    stroke={on ? "var(--foreground)" : match?.set.has(f.id) ? modules.color.get(f.module) : "none"}
                    strokeWidth={on ? 1.5 : 1}
                  />
                  {text && (
                    <text x={a + 6} y={y + rowHeight / 2} dy="0.35em" fontSize={11} className="font-mono" fill={ancestor || dim ? "var(--muted-foreground)" : "var(--foreground)"}>
                      {text}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        <div ref={tipRef} aria-hidden="true" className={cn(TIP, active !== null && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
          {tipFrame && (
            <>
              <div className="flex items-center gap-2">
                <span className="size-2 flex-none rounded-[3px]" style={{ background: modules.color.get(tipFrame.module) }} />
                <span className="min-w-0 font-mono text-[12px] font-medium break-all">{tipFrame.name}</span>
              </div>
              <div className="mb-1 pl-4 text-[11.5px] text-muted-foreground">{tipFrame.module}</div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Total</span>
                <span className="ml-auto pl-3 font-medium tabular-nums">
                  {format(tipFrame.total)} <span className="font-normal text-muted-foreground">{share(tipFrame.total / rootTotal)}</span>
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="text-muted-foreground">Self</span>
                <span className="ml-auto pl-3 font-medium tabular-nums">
                  {format(tipFrame.self)} <span className="font-normal text-muted-foreground">{share(tipFrame.self / rootTotal)}</span>
                </span>
              </div>
              {tipFrame.parent >= 0 && (
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-muted-foreground">Of caller</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{share(tipFrame.total / (frames[tipFrame.parent]!.total || 1))}</span>
                </div>
              )}
              <div className="mt-1.5 border-t border-border pt-1.5 text-[11.5px] text-muted-foreground">{tipFrame.id === focusId ? (tipFrame.id === 0 ? "The whole profile" : "Escape to zoom out") : hover !== null ? "Click to zoom in" : "Enter to zoom in"}</div>
            </>
          )}
        </div>
      </div>

      <div id={`${uid}-live`} className="sr-only" aria-live="polite">
        {keyed !== null && frames[keyed] && !hidden ? describe(frames[keyed]) : ""}
      </div>

      {legend && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]" onPointerLeave={() => setLit(null)}>
          <span className="text-muted-foreground">Self time by module</span>
          <ul className="contents">
            {modules.list.map((m) => (
              <li key={m.id} className={cn("inline-flex items-center gap-1.5 font-mono text-[11.5px] transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", lit && lit !== m.id && "opacity-45")} onPointerEnter={() => setLit(m.id)}>
                <span className="size-2 flex-none rounded-[3px]" style={{ background: `color-mix(in oklab, ${m.color} 70%, ${BG})` }} />
                {m.id}
                <span className="font-sans text-muted-foreground tabular-nums">{share(m.self / rootTotal)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="sr-only">
        {/* A table ignores width: 1px, so sr-only on the table itself still widens the page; the wrapper collapses. */}
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Frame</th>
              <th scope="col">Module</th>
              <th scope="col">Depth</th>
              <th scope="col">Total</th>
              <th scope="col">Self</th>
            </tr>
          </thead>
          <tbody>
            {frames.slice(0, 500).map((f) => (
              <tr key={f.id}>
                <th scope="row">{f.name}</th>
                <td>{f.module}</td>
                <td>{f.depth}</td>
                <td>{format(f.total)}</td>
                <td>{format(f.self)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default FlameGraph;
