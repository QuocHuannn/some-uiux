"use client";
/** @registry name="beeswarm" type="ui" title="Beeswarm" description="Every item as a dot on one axis, packed without overlap and optionally split into rows: a new measure, split or set of visible categories moves every dot along its own spring path, the leftmost first, so the change ripples across. Drag to brush a range with a live summary of what it holds, toggle categories from a counted legend, read the nearest dot on hover, and walk dots by value or row from the keyboard, with a screen-reader table." */

/*
 * Beeswarm. The layout (x scale, rows, dot radius and a packed offset for every dot) is computed whenever the measure,
 * the split, the visible categories or the width changes: dot size comes from the plot width and is reduced step by step
 * while any lane is taller than its band.
 * Every dot then runs three springs (x, y, radius) in one requestAnimationFrame loop that writes circle attributes
 * directly; each dot waits for a delay proportional to where it is going, so a change travels from left to right. The first
 * view unfurls each row from its centre line. Hidden categories shrink to nothing while the rest re-pack. Brushing,
 * isolation and the reading only change opacities, also written in the loop. Reduced motion: dots land at once.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { isSettled, prefersReducedMotion, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { SERIES_COLORS, compact } from "../chart/chart-utils";
import { ChartDataTable, ChartTooltip, PLOT_FOCUS, useSeen, useWidth } from "../chart/chart-parts";
import { makeScale, packRow, type BeeswarmCategory, type BeeswarmDatum, type BeeswarmMetric } from "./beeswarm-utils";

export type { BeeswarmCategory, BeeswarmDatum, BeeswarmMetric } from "./beeswarm-utils";

export interface BeeswarmProps {
  /** One dot per item. */
  data: BeeswarmDatum[];
  /** The measures the axis can show. */
  metrics: BeeswarmMetric[];
  /** Key of the metric on the axis. A change flows every dot to its new place and clears the brush. */
  metric: string;
  /** Legend entries and dot colours, in order. Colour follows the category, never its rank. Three reads best. */
  categories: BeeswarmCategory[];
  /** Attribute key (in each item's `groups`) that gives every value its own lane. null draws a single lane. */
  groupBy?: string | null;
  /** Row order per grouping key; values not listed follow in order of appearance. */
  groupOrder?: Record<string, string[]>;
  /** Names the chart for assistive tech and captions the table. */
  label: string;
  /** Controlled selection in metric units. */
  brush?: [number, number] | null;
  defaultBrush?: [number, number] | null;
  /** While brushing, with the items inside; null and [] when cleared (also when the metric changes). */
  onBrushChange?: (range: [number, number] | null, selected: BeeswarmDatum[]) => void;
  /** Controlled hidden category keys. */
  hiddenCategories?: string[];
  defaultHiddenCategories?: string[];
  onHiddenCategoriesChange?: (hidden: string[]) => void;
  /** The live line above the plot, given the brushed items (brushed = true) or every shown item. */
  summarize?: (items: BeeswarmDatum[], brushed: boolean) => string;
  /** Plot height in px, axis included, shared by the rows. Default 340. */
  height?: number;
  /** Shown in the plot when every category is hidden. */
  empty?: ReactNode;
  className?: string;
}

/** A dot travelling to its new place: a little give, no visible bounce. */
const DOT: SpringConfig = { stiffness: 150, damping: 20, rest: 0.05 };
const HUES = [0, 2, 3, 1].map((i) => SERIES_COLORS[i]!);
const AXIS = 26;
const ROW_LABEL = 18;
const PAD = 10;
const WAVE = 320;
const UNFURL = 560;
const HIT = 24;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Target {
  x: number;
  y: number;
  r: number;
  row: number;
  cy: number;
}
interface Dot {
  x: SpringState;
  y: SpringState;
  r: SpringState;
  release: number;
}

/** A beeswarm with a brush, counted category toggles and keyboard reading. */
export function Beeswarm({
  data,
  metrics,
  metric,
  categories,
  groupBy = null,
  groupOrder,
  label,
  brush: brushProp,
  defaultBrush = null,
  onBrushChange,
  hiddenCategories,
  defaultHiddenCategories = [],
  onHiddenCategoriesChange,
  summarize,
  height = 340,
  empty = "Nothing to show",
  className,
}: BeeswarmProps) {
  const uid = useId();
  const figure = useRef<HTMLElement>(null);
  const [plotRef, width] = useWidth<HTMLDivElement>();
  const seen = useSeen(figure);
  const def = metrics.find((m) => m.key === metric) ?? metrics[0];
  const fmt = def?.format ?? compact;
  const fmtTick = def?.formatTick ?? fmt;
  const log = def?.scale === "log";

  const [ownHidden, setOwnHidden] = useState(defaultHiddenCategories);
  const hidden = useMemo(() => new Set(hiddenCategories ?? ownHidden), [hiddenCategories, ownHidden]);
  const [ownBrush, setOwnBrush] = useState<{ metric: string; range: [number, number] | null }>({ metric, range: defaultBrush });
  const brush = brushProp !== undefined ? brushProp : ownBrush.metric === metric ? ownBrush.range : null;
  const [iso, setIso] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [keyRead, setKeyRead] = useState(false);
  const [announce, setAnnounce] = useState("");

  const catIndex = useMemo(() => new Map(categories.map((c, i) => [c.key, i])), [categories]);
  const colorOf = (cat: string) => {
    const i = catIndex.get(cat);
    return i === undefined ? "var(--muted-foreground)" : (categories[i]!.color ?? HUES[i] ?? "var(--muted-foreground)");
  };
  const valueOf = (d: BeeswarmDatum) => d.values[def?.key ?? ""];
  const usable = (d: BeeswarmDatum) => {
    const v = valueOf(d);
    return typeof v === "number" && Number.isFinite(v) && (!log || v > 0);
  };
  const shown = useMemo(() => data.filter((d) => !hidden.has(d.category) && usable(d)), [data, hidden, def?.key, log]); // eslint-disable-line react-hooks/exhaustive-deps
  const byValue = useMemo(() => [...shown].sort((a, b) => valueOf(a)! - valueOf(b)! || a.label.localeCompare(b.label)), [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    if (!groupBy) return [{ key: "", label: "" }];
    const seenKeys: string[] = [];
    for (const d of data) {
      const g = d.groups?.[groupBy];
      if (g !== undefined && !seenKeys.includes(g)) seenKeys.push(g);
    }
    const order = groupOrder?.[groupBy] ?? [];
    const keys = [...order.filter((k) => seenKeys.includes(k)), ...seenKeys.filter((k) => !order.includes(k))];
    return keys.map((k) => ({ key: k, label: k }));
  }, [data, groupBy, groupOrder]);
  const rowOf = (d: BeeswarmDatum) => (groupBy ? Math.max(0, rows.findIndex((r) => r.key === d.groups?.[groupBy])) : 0);

  // The layout: scale, bands, a radius that lets the densest row fit, and every dot's target.
  const layout = useMemo(() => {
    if (!width || !def) return null;
    const scale = makeScale(shown.map((d) => valueOf(d)!), log, width < 480 ? 4 : 6);
    const plotW = Math.max(40, width - PAD * 2);
    const label = groupBy ? ROW_LABEL : 0;
    const band = (height - AXIS) / rows.length;
    const room = (band - label) / 2 - 3;
    const xs = new Map(shown.map((d) => [d.id, PAD + scale.at(valueOf(d)!) * plotW]));
    const perRow = rows.map((_, ri) => shown.filter((d) => rowOf(d) === ri).map((d) => ({ id: d.id, x: xs.get(d.id)! })));
    let r = clamp(width / 140, 2.4, 5);
    let packs = perRow.map((list) => packRow(list, r));
    for (let k = 0; k < 14 && r > 1.4 && packs.some((p) => p.extent + r > room); k++) {
      r = Math.max(1.4, r * 0.88);
      packs = perRow.map((list) => packRow(list, r));
    }
    const targets = new Map<string, Target>();
    rows.forEach((_, ri) => {
      const cy = ri * band + label + (band - label) / 2;
      for (const p of perRow[ri]!) targets.set(p.id, { x: p.x, y: cy + (packs[ri]!.ys.get(p.id) ?? 0), r, row: ri, cy });
    });
    return { scale, plotW, band, targets, r };
  }, [width, shown, rows, height, log, def?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const dots = useRef(new Map<string, Dot>());
  const circles = useRef(new Map<string, SVGCircleElement>());
  const ring = useRef<SVGCircleElement>(null);
  const raf = useRef(0);
  const view = useRef({ brush, iso, active, metric: def?.key ?? "" });

  const opacityOf = (d: BeeswarmDatum) => {
    const v = view.current;
    if (v.iso) return d.category === v.iso ? 1 : 0.14;
    if (v.brush) {
      const x = d.values[v.metric];
      return typeof x === "number" && x >= v.brush[0] && x <= v.brush[1] ? 1 : 0.2;
    }
    return 1;
  };
  /** One frame: step every released dot, write circles, and report whether anything still moves. */
  const frame = (now: number, dt: number) => {
    const reduced = prefersReducedMotion();
    const t = layout?.targets;
    let moving = false;
    for (const d of data) {
      const dot = dots.current.get(d.id);
      const el = circles.current.get(d.id);
      if (!dot || !el) continue;
      const goal = t?.get(d.id);
      const gx = goal ? goal.x : dot.x.x;
      const gy = goal ? goal.y : dot.y.x;
      const gr = goal ? goal.r : 0;
      if (reduced) {
        dot.x = { x: gx, v: 0 };
        dot.y = { x: gy, v: 0 };
        dot.r = { x: gr, v: 0 };
      } else if (now >= dot.release) {
        dot.x = stepSpring(dot.x, gx, dt, DOT);
        dot.y = stepSpring(dot.y, gy, dt, DOT);
        dot.r = stepSpring(dot.r, gr, dt, DOT);
        if (isSettled(dot.x, gx, DOT) && isSettled(dot.y, gy, DOT) && Math.abs(dot.r.x - gr) < 0.02) {
          dot.x = { x: gx, v: 0 };
          dot.y = { x: gy, v: 0 };
          dot.r = { x: gr, v: 0 };
        } else moving = true;
      } else moving = true;
      el.setAttribute("cx", dot.x.x.toFixed(2));
      el.setAttribute("cy", dot.y.x.toFixed(2));
      el.setAttribute("r", Math.max(0, dot.r.x).toFixed(2));
      el.style.opacity = opacityOf(d).toFixed(2);
    }
    const a = view.current.active ? dots.current.get(view.current.active) : undefined;
    if (ring.current) {
      if (a && a.r.x > 0.5) {
        ring.current.setAttribute("cx", a.x.x.toFixed(2));
        ring.current.setAttribute("cy", a.y.x.toFixed(2));
        ring.current.setAttribute("r", (a.r.x + 3.5).toFixed(2));
        ring.current.style.visibility = "visible";
      } else ring.current.style.visibility = "hidden";
    }
    return moving;
  };
  const frameRef = useRef(frame);
  useLayoutEffect(() => {
    frameRef.current = frame;
    view.current = { brush, iso, active, metric: def?.key ?? "" };
  });
  const kick = () => {
    if (raf.current) return;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      raf.current = frameRef.current(now, dt) ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      // Reset, or a remount (strict mode, fast refresh) would think a loop is still running and never start one.
      raf.current = 0;
    },
    [],
  );

  // A new layout releases every dot after a delay set by its new x, so the change sweeps left to right. The first
  // layout seen unfurls each row from its centre line.
  useLayoutEffect(() => {
    if (!layout || !seen) return;
    const now = performance.now();
    const first = dots.current.size === 0;
    const W = Math.max(1, layout.plotW);
    for (const d of data) {
      const goal = layout.targets.get(d.id);
      const at = goal ? (goal.x - PAD) / W : 0.5;
      const dot = dots.current.get(d.id);
      if (!dot) {
        dots.current.set(d.id, { x: { x: goal?.x ?? PAD + W / 2, v: 0 }, y: { x: goal?.cy ?? height / 2, v: 0 }, r: { x: 0, v: 0 }, release: now + at * (first ? UNFURL : WAVE) });
      } else dot.release = now + at * WAVE;
    }
    kick();
  }, [layout, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  // Opacity changes (brush, isolation, reading) need one frame even when nothing moves.
  useLayoutEffect(() => {
    kick();
  }, [brush, iso, active]);

  // A metric change clears the brush, and a Shift+Arrow brush starts again from the dot in focus.
  const brushAnchor = useRef<number | null>(null);
  const lastMetric = useRef(metric);
  useEffect(() => {
    if (lastMetric.current === metric) return;
    lastMetric.current = metric;
    brushAnchor.current = null;
    onBrushChange?.(null, []);
  }, [metric]); // eslint-disable-line react-hooks/exhaustive-deps

  const inRange = (d: BeeswarmDatum, b: [number, number]) => {
    const v = valueOf(d)!;
    return v >= b[0] && v <= b[1];
  };
  const setBrush = (b: [number, number] | null) => {
    if (brushProp === undefined) setOwnBrush({ metric, range: b });
    onBrushChange?.(b, b ? shown.filter((d) => inRange(d, b)) : []);
  };
  const toggleCategory = (key: string) => {
    const next = hidden.has(key) ? [...hidden].filter((k) => k !== key) : [...hidden, key];
    if (hiddenCategories === undefined) setOwnHidden(next);
    onHiddenCategoriesChange?.(next);
    setIso(null);
    const cat = categories.find((c) => c.key === key);
    const left = data.filter((d) => !next.includes(d.category) && usable(d)).length;
    setAnnounce(`${cat?.label ?? key} ${hidden.has(key) ? "shown" : "hidden"}. ${left} ${left === 1 ? "item" : "items"} on the plot.`);
  };

  /** The summary line for a range (or every shown item); also what is announced when a brush ends. */
  const summaryFor = (b: [number, number] | null) => {
    const items = b ? shown.filter((d) => inRange(d, b)) : shown;
    if (summarize) return summarize(items, !!b);
    return b ? `${items.length} of ${shown.length} between ${fmt(b[0])} and ${fmt(b[1])}` : `${shown.length} ${shown.length === 1 ? "item" : "items"} by ${def?.label ?? ""}`;
  };
  const summary = summaryFor(brush);
  const rowLabel = (d: BeeswarmDatum) => (groupBy ? (d.groups?.[groupBy] ?? "") : "");
  const describe = (d: BeeswarmDatum) => {
    const cat = categories.find((c) => c.key === d.category);
    return `${d.label}, ${fmt(valueOf(d)!)}, ${cat?.label ?? d.category}${rowLabel(d) ? `, ${rowLabel(d)}` : ""}.`;
  };
  const read = (id: string | null, keys: boolean) => {
    setActive(id);
    setKeyRead(keys);
    const d = id ? shown.find((x) => x.id === id) : undefined;
    if (keys && d) setAnnounce(describe(d));
  };

  // Pointer: the nearest dot within reach reads; a horizontal drag brushes; a tap on nothing clears.
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const local = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const nearest = (p: { x: number; y: number }) => {
    let best: string | null = null;
    let dist = HIT * HIT;
    for (const d of shown) {
      const t = layout?.targets.get(d.id);
      if (!t) continue;
      const q = (t.x - p.x) ** 2 + (t.y - p.y) ** 2;
      if (q < dist) {
        dist = q;
        best = d.id;
      }
    }
    return best;
  };
  const rangeFrom = (a: number, b: number): [number, number] | null => {
    if (!layout) return null;
    const t0 = clamp((Math.min(a, b) - PAD) / layout.plotW, 0, 1);
    const t1 = clamp((Math.max(a, b) - PAD) / layout.plotW, 0, 1);
    return [layout.scale.invert(t0), layout.scale.invert(t1)];
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: local(e).x, id: e.pointerId, moved: false };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = local(e);
    const g = drag.current;
    if (g && g.id === e.pointerId) {
      if (!g.moved && Math.abs(p.x - g.x) > 5) {
        g.moved = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        read(null, false);
      }
      if (g.moved) setBrush(rangeFrom(g.x, p.x));
      return;
    }
    if (e.pointerType === "mouse") {
      const id = nearest(p);
      if (id !== active || keyRead) read(id, false);
    }
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    drag.current = null;
    if (g?.moved) {
      // Spoken once, when the drag ends, not on every move.
      setAnnounce(summaryFor(rangeFrom(g.x, local(e).x)));
      return;
    }
    if (!g) return;
    const id = nearest(local(e));
    if (id) read(id === active && e.pointerType !== "mouse" ? null : id, false);
    else {
      read(null, false);
      if (brush) setBrush(null);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!byValue.length) return;
    const at = active ? byValue.findIndex((d) => d.id === active) : -1;
    const cur = at >= 0 ? byValue[at]! : undefined;
    let next: BeeswarmDatum | undefined;
    let range: string | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const d = e.key === "ArrowRight" ? 1 : -1;
      next = cur ? byValue[clamp(at + d, 0, byValue.length - 1)] : byValue[d > 0 ? 0 : byValue.length - 1];
      if (e.shiftKey && next) {
        brushAnchor.current ??= valueOf(cur ?? next)!;
        const v = valueOf(next)!;
        const b: [number, number] = [Math.min(brushAnchor.current, v), Math.max(brushAnchor.current, v)];
        setBrush(b);
        range = summaryFor(b);
      } else brushAnchor.current = null;
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (!cur) next = byValue[0];
      else {
        const t = layout?.targets.get(cur.id);
        const target = (t?.row ?? 0) + (e.key === "ArrowDown" ? 1 : -1);
        const inRow = byValue.filter((d) => rowOf(d) === target);
        if (inRow.length && t) next = inRow.reduce((b, d) => (Math.abs(layout!.targets.get(d.id)!.x - t.x) < Math.abs(layout!.targets.get(b.id)!.x - t.x) ? d : b), inRow[0]!);
        else next = cur;
      }
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      next = byValue[e.key === "Home" ? 0 : byValue.length - 1];
    } else if (e.key === "Escape") {
      if (active || brush) {
        e.preventDefault();
        read(null, false);
        brushAnchor.current = null;
        if (brush) setBrush(null);
        setAnnounce("Selection cleared.");
      }
      return;
    } else return;
    if (!next) return;
    // One announcement: the dot, and with Shift what the brush now holds.
    read(next.id, !range);
    if (range) setAnnounce(`${describe(next)} ${range}.`);
  };

  const activeItem = active ? shown.find((d) => d.id === active) : undefined;
  const activeT = activeItem ? layout?.targets.get(activeItem.id) : undefined;
  const xOf = (v: number) => (layout ? PAD + layout.scale.at(v) * layout.plotW : 0);
  const plotH = height - AXIS;
  const counts = new Map(categories.map((c) => [c.key, data.filter((d) => d.category === c.key && usable(d)).length]));

  return (
    <figure
      ref={figure}
      data-slot="beeswarm"
      className={cn("relative m-0 grid min-w-0 gap-3", className)}
      aria-label={label}
      onKeyDown={(e) => {
        // Escape anywhere in the figure (a category toggle too) clears the dot and the brush; the plot handles its own keys first.
        if (e.key !== "Escape" || e.defaultPrevented || !(active || brush)) return;
        e.preventDefault();
        read(null, false);
        brushAnchor.current = null;
        if (brush) setBrush(null);
        setAnnounce("Selection cleared.");
      }}
    >
      <ul aria-label="Categories" className="m-0 -ml-1.5 flex list-none flex-wrap gap-x-1 gap-y-1 p-0 text-[13px]" onPointerLeave={() => setIso(null)}>
        {categories.map((c) => {
          const on = !hidden.has(c.key);
          return (
            <li key={c.key} className="min-w-0">
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${c.label}, ${counts.get(c.key) ?? 0}`}
                onClick={() => toggleCategory(c.key)}
                onPointerEnter={(e) => e.pointerType === "mouse" && on && setIso(c.key)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setIso(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && on && setIso(c.key)}
                onBlur={() => setIso(null)}
                className={cn(
                  "inline-flex min-h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-[9px] px-1.5 transition-[color,background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.96] motion-reduce:transition-none",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted",
                  on ? "text-foreground" : "text-muted-foreground line-through",
                )}
              >
                <span aria-hidden="true" className={cn("size-2.5 flex-none rounded-full transition-[opacity,scale] duration-(--su-dur-fast)", !on && "scale-75 opacity-35")} style={{ background: colorOf(c.key) }} />
                <span className="truncate">{c.label}</span>
                <span className="text-muted-foreground tabular-nums">{counts.get(c.key) ?? 0}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="m-0 min-h-5 text-[13px] text-muted-foreground tabular-nums">
        {summary}
      </p>

      <div
        ref={plotRef}
        role="group"
        tabIndex={0}
        aria-roledescription="beeswarm"
        aria-label={`${label}. ${shown.length} dots by ${def?.label ?? ""}. Left and Right move by value, Up and Down move between rows, Shift with Left or Right brushes, Escape clears.`}
        className={cn("relative min-w-0 touch-pan-y rounded-md select-none", PLOT_FOCUS)}
        style={{ height }}
        onKeyDown={onKeyDown}
        onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && !active && byValue[0] && read(byValue[0].id, true)}
        onBlur={() => {
          read(null, false);
          brushAnchor.current = null;
        }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
        onPointerLeave={(e) => e.pointerType === "mouse" && !drag.current && !keyRead && read(null, false)}
      >
        {layout && (
          <>
            {groupBy &&
              rows.map((r, i) => (
                <span key={r.key} aria-hidden="true" className="pointer-events-none absolute left-0 truncate text-[12px] leading-4 font-medium text-muted-foreground" style={{ top: i * layout.band + 1, maxWidth: "60%" }}>
                  {r.label}
                </span>
              ))}
            <svg aria-hidden="true" width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 block overflow-visible">
              {groupBy && rows.slice(1).map((r, i) => <line key={r.key} x1={0} x2={width} y1={(i + 1) * layout.band - 0.5} y2={(i + 1) * layout.band - 0.5} stroke="var(--border)" strokeDasharray="2 4" />)}
              {layout.scale.ticks.map((t) => (
                <line key={t} x1={xOf(t)} x2={xOf(t)} y1={0} y2={plotH} stroke="var(--border)" strokeOpacity={0.7} />
              ))}
              <line x1={0} x2={width} y1={plotH + 0.5} y2={plotH + 0.5} stroke="var(--border)" />
              {brush && (
                <g>
                  <rect x={xOf(brush[0])} width={Math.max(1, xOf(brush[1]) - xOf(brush[0]))} y={0} height={plotH} fill="var(--foreground)" fillOpacity={0.05} />
                  <line x1={xOf(brush[0])} x2={xOf(brush[0])} y1={0} y2={plotH} stroke="var(--foreground)" strokeOpacity={0.4} />
                  <line x1={xOf(brush[1])} x2={xOf(brush[1])} y1={0} y2={plotH} stroke="var(--foreground)" strokeOpacity={0.4} />
                </g>
              )}
              {data.map((d) => (
                <circle
                  key={d.id}
                  ref={(el) => {
                    if (el) circles.current.set(d.id, el);
                    else circles.current.delete(d.id);
                  }}
                  r={0}
                  fill={colorOf(d.category)}
                  className="transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
                />
              ))}
              <circle ref={ring} r={0} fill="none" stroke={activeItem ? colorOf(activeItem.category) : "currentColor"} strokeWidth={2} style={{ visibility: "hidden" }} pointerEvents="none" />
            </svg>
            {layout.scale.ticks.map((t) => (
              <span key={t} aria-hidden="true" className="pointer-events-none absolute -translate-x-1/2 text-[11.5px] leading-4 whitespace-nowrap text-muted-foreground tabular-nums" style={{ left: xOf(t), top: plotH + 7 }}>
                {fmtTick(t)}
              </span>
            ))}
            {!shown.length && <p className="absolute inset-x-0 top-1/2 m-0 -translate-y-1/2 text-center text-[13px] text-muted-foreground">{empty}</p>}
            <ChartTooltip anchor={activeT ? { x: activeT.x, y: activeT.y } : null} bounds={{ width, height }} placement="above" instant={keyRead} gap={12} className="min-w-40">
              {activeItem && (
                <>
                  <div className="flex min-w-0 items-center gap-1.5 font-medium">
                    <span className="size-2 flex-none rounded-full" style={{ background: colorOf(activeItem.category) }} />
                    <span className="min-w-0 truncate">{activeItem.label}</span>
                  </div>
                  <div className="mb-0.5 truncate text-[11.5px] text-muted-foreground">
                    {categories.find((c) => c.key === activeItem.category)?.label}
                    {rowLabel(activeItem) ? ` · ${rowLabel(activeItem)}` : ""}
                  </div>
                  {metrics.map((m) => {
                    const v = activeItem.values[m.key];
                    return (
                      <div key={m.key} className="flex justify-between gap-3">
                        <span className={m.key === def?.key ? "text-foreground" : "text-muted-foreground"}>{m.label}</span>
                        <span className="font-medium tabular-nums">{typeof v === "number" && Number.isFinite(v) ? (m.format ?? compact)(v) : "–"}</span>
                      </div>
                    );
                  })}
                </>
              )}
            </ChartTooltip>
          </>
        )}
      </div>

      <p id={`${uid}-live`} className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <ChartDataTable
        caption={`${label}, in order of ${def?.label ?? "value"}`}
        head={["Item", "Category", ...(groupBy ? [groupBy] : []), ...metrics.map((m) => m.label)]}
        rows={byValue.map((d) => ({
          key: d.id,
          cells: [d.label, categories.find((c) => c.key === d.category)?.label ?? d.category, ...(groupBy ? [rowLabel(d)] : []), ...metrics.map((m) => (typeof d.values[m.key] === "number" ? (m.format ?? compact)(d.values[m.key]!) : "–"))],
        }))}
      />
    </figure>
  );
}

export default Beeswarm;
