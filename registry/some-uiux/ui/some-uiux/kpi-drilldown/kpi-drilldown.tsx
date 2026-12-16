"use client";
/** @registry name="kpi-drilldown" type="block" title="KPI Drilldown" description="Headline metric cards (figure, change against the span before, sparkline) where pressing one expands it over the grid: its box widens to fill the block while the label and figure slide up to the corner, and a daily chart with an optional prior-period line plus a split-by table fade in. Close or Escape shrinks it back to where it came from. Switching between 7, 30 and 90 days reshapes every sparkline and counts every figure, and optional tabs flip between metrics without closing." */

/*
 * KPI Drilldown. Each card's figure is the range aggregated (the last day, a sum or a mean) and compared with the same
 * number of days just before it. All ranges become the same count of samples (straight lines between days), which lets
 * a range switch glide the card lines and the big line rather than redraw them, on one spring. Opening a card mounts the detail over the
 * grid and plays three WAAPI animations: the panel's clip-path from the card's box to its own, the header (label and
 * figure) translating from the card's spot to its own, and the rest fading in. Closing reverses them into the card of
 * the metric shown; if a close or reopen arrives mid-flight, the running animations are reversed rather than restarted.
 * The stage grows to the detail's height while it is open, so nothing scrolls inside it. Focus goes to the close button
 * on open and back to the card on close; the grid is inert while the detail is open. Escape clears the chart cursor,
 * then folds the detail. Reduced motion: a short fade only.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, TickNumber, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { CHART_SURFACE, ChartTooltip, PLOT_FOCUS, playSpring, useWidth } from "../chart/chart-parts";
import { areaPath, linePath, niceTicks } from "../chart/chart-utils";
import { changeTone, changeWords, dateBefore, formatChange, formatValue, normalise, periodOf, resample, windows, type Kpi } from "./kpi-drilldown-utils";

export type { Kpi, KpiBreakdownRow, Period } from "./kpi-drilldown-utils";
export { periodOf } from "./kpi-drilldown-utils";

export interface KpiDrilldownProps {
  kpis: Kpi[];
  /** Breakdown dimensions; each value is a key in the metrics' `breakdowns`. Default: the keys of the first metric that has any. */
  dimensions?: { value: string; label: string }[];
  /** Date of the final daily value (shared by all metrics), YYYY-MM-DD. */
  end: string;
  /** Ranges in days for the switch. Default [7, 30, 90]. */
  ranges?: number[];
  range?: number;
  /** Default: 30 when offered, else the first range. */
  defaultRange?: number;
  onRangeChange?: (days: number) => void;
  /** Which metric is expanded (controlled); null shows the cards. Keep it in the URL to share a detail. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** Dashed previous-period line in the detail and its figures. */
  compare?: boolean;
  defaultCompare?: boolean;
  onCompareChange?: (on: boolean) => void;
  /** Metric tabs across the top of the open detail, to move between metrics without folding back. */
  tabs?: boolean;
  /** chart: a tall filled sparkline. compact: a short line with an end dot and the range beside the change. */
  card?: "chart" | "compact";
  /** Most cards per row on a wide container. Default 3. */
  columns?: 2 | 3 | 4;
  /** Symbol for currency metrics. Default "$". */
  currency?: string;
  title?: ReactNode;
  /** Beside the title, such as when the data was refreshed. */
  meta?: ReactNode;
  className?: string;
}

const SPARK_N = 40;
const LINE_N = 91;
const TONE = { good: "text-emerald-700 dark:text-emerald-400", bad: "text-red-700 dark:text-red-400", flat: "text-muted-foreground" };
const COLS = { 2: "@min-[520px]:grid-cols-2", 3: "@min-[520px]:grid-cols-2 @min-[760px]:grid-cols-3", 4: "@min-[520px]:grid-cols-2 @min-[760px]:grid-cols-4" };
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring/70";

interface Line {
  id: string;
  lo: number;
  hi: number;
  cur: number[];
  prev: number[] | null;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function Arrow({ tone, change }: { tone: "good" | "bad" | "flat"; change: number | null }) {
  const dir = change === null || tone === "flat" ? "flat" : change > 0 ? "up" : "down";
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 flex-none" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      {dir === "flat" ? <path d="M3 8h10m-3-3 3 3-3 3" /> : dir === "up" ? <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" /> : <path d="m4.5 4.5 7 7M6 11.5h5.5V6" />}
    </svg>
  );
}

function Change({ kpi, change, className }: { kpi: Kpi; change: number | null; className?: string }) {
  const tone = changeTone(change, kpi);
  return (
    <span className={cn("inline-flex items-center gap-1 text-[12.5px] font-medium whitespace-nowrap tabular-nums", TONE[tone], className)}>
      <Arrow tone={tone} change={change} />
      {change === null ? "no earlier data" : formatChange(change, kpi.unit)}
    </span>
  );
}

/** A KPI overview whose cards open in place into a detail chart with a period comparison and a breakdown. */
export function KpiDrilldown({
  kpis,
  dimensions: dimensionsProp,
  end,
  ranges = [7, 30, 90],
  range: rangeProp,
  defaultRange,
  onRangeChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  compare: compareProp,
  defaultCompare = false,
  onCompareChange,
  tabs = false,
  card = "chart",
  columns = 3,
  currency = "$",
  title = "Key metrics",
  meta,
  className,
}: KpiDrilldownProps) {
  const uid = useId();
  const [ownRange, setOwnRange] = useState(defaultRange ?? (ranges.includes(30) ? 30 : (ranges[0] ?? 30)));
  const range = rangeProp ?? ownRange;
  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelected);
  const wanted = selectedProp !== undefined ? selectedProp : ownSelected;
  // An id that is not among the metrics (removed from the data) reads as closed.
  const selected = wanted !== null && kpis.some((k) => k.id === wanted) ? wanted : null;
  const [ownCompare, setOwnCompare] = useState(defaultCompare);
  const compare = compareProp ?? ownCompare;
  const dimensions = useMemo(() => dimensionsProp ?? Object.keys(kpis.find((k) => k.breakdowns)?.breakdowns ?? {}).map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1) })), [dimensionsProp, kpis]);
  const [ownDim, setDim] = useState(dimensions[0]?.value ?? "");
  const dim = dimensions.some((d) => d.value === ownDim) ? ownDim : (dimensions[0]?.value ?? "");

  // The detail stays mounted for the metric it shows while it folds back.
  const [mountedId, setMountedId] = useState<string | null>(selected);
  if (selected !== null && selected !== mountedId) setMountedId(selected);
  const detailKpi = kpis.find((k) => k.id === mountedId) ?? null;
  if (mountedId !== null && !detailKpi) setMountedId(null);
  const open = selected !== null;

  const periods = useMemo(() => new Map(kpis.map((k) => [k.id, periodOf(k.values, range, k)])), [kpis, range]);

  // Sparklines: every range resampled to SPARK_N points and scaled to its own min and max; they morph on one spring.
  const sparkTarget = useMemo(() => new Map(kpis.map((k) => [k.id, normalise(resample(windows(k.values, range).now, SPARK_N))])), [kpis, range]);
  const [spark, setSpark] = useState(sparkTarget);
  const sparkRef = useRef(sparkTarget);
  useEffect(() => {
    const from = sparkRef.current;
    if (from === sparkTarget) return;
    return playSpring((t) => {
      const next = t >= 1 ? sparkTarget : new Map([...sparkTarget].map(([id, b]) => [id, b.map((v, i) => lerp(from.get(id)?.[i] ?? v, v, t))]));
      sparkRef.current = next;
      setSpark(next);
    });
  }, [sparkTarget]);

  // The detail line and its domain; a metric change glides each point as a share of the domain.
  const lineTarget = useMemo<Line | null>(() => {
    if (!detailKpi) return null;
    const w = windows(detailKpi.values, range);
    const cur = resample(w.now, LINE_N);
    const prev = compare && w.before.length ? resample(w.before, LINE_N) : null;
    const all = prev ? [...cur, ...prev] : cur;
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const pad = (hi - lo || Math.abs(hi) || 1) * 0.08;
    const ticks = niceTicks(detailKpi.unit === "percent" || lo - pad > 0 ? lo - pad : 0, hi + pad, 3);
    return { id: detailKpi.id, lo: ticks[0] ?? lo, hi: ticks[ticks.length - 1] ?? hi, cur, prev };
  }, [detailKpi, range, compare]);
  const [line, setLine] = useState<Line | null>(lineTarget);
  const lineRef = useRef<Line | null>(lineTarget);
  useEffect(() => {
    const from = lineRef.current;
    if (from === lineTarget) return;
    if (!from || !lineTarget) {
      lineRef.current = lineTarget;
      setLine(lineTarget);
      return;
    }
    const same = from.id === lineTarget.id;
    const at = (v: number, l: Line) => (v - l.lo) / (l.hi - l.lo || 1);
    return playSpring((t) => {
      if (t >= 1) {
        lineRef.current = lineTarget;
        setLine(lineTarget);
        return;
      }
      // A new metric has no shared scale with the old one: points glide as shares of the new domain, which is in place at once.
      const lo = same ? lerp(from.lo, lineTarget.lo, t) : lineTarget.lo;
      const hi = same ? lerp(from.hi, lineTarget.hi, t) : lineTarget.hi;
      const mix = (a: number[], b: number[]) => b.map((v, i) => (same ? lerp(a[i] ?? v, v, t) : lo + lerp(at(a[i] ?? v, from), at(v, lineTarget), t) * (hi - lo)));
      // The previous line grows out of the current one when it appears.
      const prev = lineTarget.prev ? mix(from.prev ?? from.cur, lineTarget.prev) : null;
      const next = { id: lineTarget.id, lo, hi, cur: mix(from.cur, lineTarget.cur), prev };
      lineRef.current = next;
      setLine(next);
    });
  }, [lineTarget]);
  const shownLine = line && lineTarget && line.id === lineTarget.id ? line : (lineTarget ?? line);

  const [announce, setAnnounce] = useState("");
  const [cursor, setCursorState] = useState<number | null>(null);
  const [instant, setInstant] = useState(true);
  const cursorDay = cursor === null ? null : Math.min(range - 1, cursor, (detailKpi?.values.length ?? 1) - 1);

  // Open and fold animations.
  const stage = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const heads = useRef(new Map<string, HTMLSpanElement>());
  const runs = useRef<Animation[]>([]);
  const focusOnOpen = useRef(false);
  // Set when a fold starts with focus inside the detail: the card takes it back.
  const restoreFocus = useRef(false);
  const wasOpen = useRef(open);
  // The ids the running animations belong to: a reopen of another card during a fold starts fresh.
  const animId = useRef<string | null>(null);
  // Settled: the open animation has finished. The grid then leaves the flow so the stage is only as tall as the panel.
  const [settled, setSettled] = useState(open);
  const outOfFlow = settled && open && mountedId !== null;
  const section = useRef<HTMLElement>(null);
  const openRef = useRef(open);

  const pickSelected = (id: string | null, focusClose = false) => {
    if (id === selected) return;
    focusOnOpen.current = focusClose;
    if (id === null) restoreFocus.current = Boolean(detail.current?.contains(document.activeElement));
    if (selectedProp === undefined) setOwnSelected(id);
    onSelectedChange?.(id);
    setCursorState(null);
    const k = kpis.find((x) => x.id === id);
    setAnnounce(k ? `${k.label} detail. ${formatValue(periods.get(k.id)!.value, k.unit, currency)}, ${changeWords(periods.get(k.id)!.change, k.unit, range)}.` : "Back to the overview.");
  };
  const pickRange = (v: string) => {
    const days = Number(v);
    if (rangeProp === undefined) setOwnRange(days);
    onRangeChange?.(days);
    const k = detailKpi ?? kpis[0];
    if (k) {
      const p = periodOf(k.values, days, k);
      setAnnounce(`Last ${days} days. ${k.label} ${formatValue(p.value, k.unit, currency)}, ${changeWords(p.change, k.unit, days)}.`);
    }
  };
  const flipCompare = () => {
    if (compareProp === undefined) setOwnCompare(!compare);
    onCompareChange?.(!compare);
    setAnnounce(compare ? "Comparison off." : `Comparing with the previous ${range} days.`);
  };

  // The stage is at least the detail's height while it is mounted; while the panel grows or folds it also keeps the
  // grid's height, so every card box is inside it.
  useLayoutEffect(() => {
    const st = stage.current;
    const el = inner.current;
    if (!st) return;
    if (!el || mountedId === null) {
      st.style.minHeight = "";
      return;
    }
    const fit = () => {
      st.style.minHeight = `${outOfFlow ? el.scrollHeight : Math.max(el.scrollHeight, grid.current?.offsetHeight ?? 0)}px`;
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mountedId, outOfFlow]);

  useLayoutEffect(() => {
    openRef.current = open;
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    const st = stage.current;
    const panel = detail.current;
    const id = mountedId;
    const cardEl = id ? cards.current.get(id) : undefined;
    const done = () => {
      if (openRef.current) return;
      setSettled(false);
      setMountedId(null);
    };
    const landed = () => {
      if (openRef.current) setSettled(true);
    };
    // A fold starts unsettled (the grid is back in the flow through `open`; this clears the flag for the next open).
    if (!open) queueMicrotask(() => setSettled(false));
    // Reverse what is running when it is the same card: a close during the open (or a reopen of that card during the
    // fold) turns back from where it is. Opening another card mid-fold starts fresh from that card.
    const running = runs.current.filter((a) => a.playState === "running");
    if (running.length && (!open || animId.current === id)) {
      for (const a of running) a.reverse();
      running[0]!.onfinish = open ? landed : done;
    } else if (!st || !panel || !cardEl) {
      // Nothing to animate from or into (the card is gone): land at once, which only the DOM can tell.
      queueMicrotask(open ? landed : done);
      return;
    } else {
      runs.current.forEach((a) => a.cancel());
      const reduced = prefersReducedMotion() || typeof panel.animate !== "function";
      const fades = [...panel.querySelectorAll<HTMLElement>("[data-su-kpi-fade]")];
      const anims: Animation[] = [];
      if (reduced) {
        anims.push(panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fast, easing: EASE.out, fill: "both", direction: open ? "normal" : "reverse" }));
      } else {
        const s = st.getBoundingClientRect();
        const c = cardEl.getBoundingClientRect();
        const box = `inset(${c.top - s.top + 1}px ${s.right - c.right + 1}px ${s.bottom - c.bottom + 1}px ${c.left - s.left + 1}px round 12px)`;
        const timing = { duration: MOTION.glide, easing: EASE.glide, fill: "both" as const, direction: open ? ("normal" as const) : ("reverse" as const) };
        anims.push(panel.animate([{ clipPath: box }, { clipPath: "inset(0px 0px 0px 0px round 12px)" }], timing));
        const h = header.current;
        const ch = heads.current.get(id!);
        if (h && ch) {
          const a = ch.getBoundingClientRect();
          const b = h.getBoundingClientRect();
          anims.push(h.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], timing));
        }
        for (const f of fades) anims.push(f.animate(open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.7 }, { opacity: 0 }], open ? { duration: MOTION.slow, delay: 90, easing: EASE.out, fill: "both" } : { duration: MOTION.glide, easing: "linear", fill: "both" }));
      }
      for (const a of anims) a.finished?.catch(() => {});
      // The open and the fold end when the panel's own animation does.
      anims[0]!.onfinish = open ? landed : done;
      runs.current = anims;
      animId.current = id;
      // A card low on a long page may open with the top of the block above the viewport: bring it down while it grows.
      if (open && st.getBoundingClientRect().top < 0) st.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }
    if (open && focusOnOpen.current) closeBtn.current?.focus({ preventScroll: true });
    // Folding: focus inside the detail goes back to the card before the detail goes away.
    if (!open && (restoreFocus.current || panel?.contains(document.activeElement))) cardEl?.focus({ preventScroll: true });
    restoreFocus.current = false;
  }, [open, mountedId]);
  useEffect(() => {
    const r = runs;
    return () => r.current.forEach((a) => a.cancel());
  }, []);
  // The open metric left the data: the detail is gone, so focus that was inside it goes to the first card.
  const dropped = wanted !== null && selected === null;
  useLayoutEffect(() => {
    if (!dropped) return;
    const sec = section.current;
    if (sec && (document.activeElement === document.body || document.activeElement === null)) sec.querySelector<HTMLButtonElement>("button[aria-label$='Open detail.']")?.focus({ preventScroll: true });
  }, [dropped]);

  const [plotRef, width] = useWidth<HTMLDivElement>();

  const setCursor = (i: number | null, spoken = false) => {
    const next = i === null ? null : Math.min(range - 1, Math.max(0, i));
    if (next === cursor) return;
    setInstant(cursor === null || next === null);
    setCursorState(next);
    if (spoken && next !== null && detailKpi) setAnnounce(describeDay(detailKpi, next));
  };
  const describeDay = (k: Kpi, i: number) => {
    const w = windows(k.values, range);
    const v = w.now[i];
    const p = w.before[i];
    return `${dateBefore(end, w.now.length - 1 - i, true)}: ${v === undefined ? "no data" : formatValue(v, k.unit, currency)}${compare && p !== undefined ? `, previous period ${formatValue(p, k.unit, currency)}` : ""}.`;
  };

  if (kpis.length === 0) {
    return (
      <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card p-4 text-card-foreground @md:p-5", className)}>
        <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
          {title}
        </h3>
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">No metrics to show yet.</p>
      </section>
    );
  }

  // Detail chart geometry.
  const padR = 52;
  const plotH = width > 0 && width < 420 ? 168 : 208;
  const H = 8 + plotH + 26;
  const plotW = Math.max(1, width - padR);
  const lx = (i: number, n: number) => (i / Math.max(1, n - 1)) * plotW;
  const ly = (v: number) => 8 + (1 - (v - (shownLine?.lo ?? 0)) / ((shownLine?.hi ?? 1) - (shownLine?.lo ?? 0) || 1)) * plotH;
  const curPts = shownLine ? shownLine.cur.map((v, i) => ({ x: lx(i, LINE_N), y: ly(v) })) : [];
  const prevPts = shownLine?.prev ? shownLine.prev.map((v, i) => ({ x: lx(i, LINE_N), y: ly(v) })) : [];
  const dw = detailKpi ? windows(detailKpi.values, range) : null;
  const days = dw?.now.length ?? range;
  const dp = detailKpi ? periods.get(detailKpi.id)! : null;
  const yTicks = lineTarget ? niceTicks(lineTarget.lo, lineTarget.hi, 3).filter((t) => t >= lineTarget.lo - 1e-9 && t <= lineTarget.hi + 1e-9) : [];
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * (days - 1));
  };
  const onPlotKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = cursorDay ?? days - 1;
    const moves: Record<string, number> = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: days - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setCursor(moves[e.key]!, true);
  };
  const cx = cursorDay === null ? 0 : lx(cursorDay, days);
  const cy = cursorDay === null || !dw ? 0 : ly(dw.now[cursorDay] ?? 0);
  const py = cursorDay === null || !dw || !compare || dw.before[cursorDay] === undefined ? null : ly(dw.before[cursorDay]!);

  // Breakdown rows for the open metric.
  const rows = detailKpi?.breakdowns?.[dim]
    ?.map((r) => ({ ...r, p: periodOf(r.values, range, detailKpi) }))
    .sort((x, y) => y.p.value - x.p.value);
  const rowTotal = rows?.reduce((s, r) => s + Math.max(0, r.p.value), 0) ?? 0;
  const showShare = detailKpi?.unit !== "percent";
  const hasBreakdown = Boolean(rows && dimensions.length);
  const tabbed = tabs && kpis.length > 1;

  return (
    <section
      ref={section}
      aria-labelledby={`${uid}-title`}
      className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        if (cursor !== null) {
          e.preventDefault();
          setCursor(null);
        } else if (selected !== null) {
          e.preventDefault();
          pickSelected(null);
        }
      }}
    >
      <MotionStyle />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-3 @md:px-5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          {meta && <p className="text-[12.5px] text-muted-foreground">{meta}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={compare}
            onClick={flipCompare}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] border px-2 text-[13px] transition-[background-color,color,border-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] motion-reduce:transition-none @min-[520px]:px-3 pointer-coarse:h-10",
              compare ? "border-foreground/20 bg-muted text-foreground" : "border-border text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              FOCUS,
            )}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 flex-none" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 5h9m0 0-2.5-2.5M11.5 5 9 7.5M13.5 11h-9m0 0L7 8.5M4.5 11 7 13.5" />
            </svg>
            <span className="sr-only @min-[520px]:not-sr-only">vs prior</span>
          </button>
          {ranges.length > 1 && <SegmentedControl aria-label="Range" size="sm" value={String(range)} onValueChange={pickRange} options={ranges.map((r) => ({ value: String(r), label: `${r}d` }))} className="[&_button]:pointer-coarse:min-h-10" />}
        </div>
      </div>

      <div ref={stage} className="relative m-3 @md:m-4">
        <div ref={grid} inert={open} aria-hidden={open || undefined} className={cn("grid grid-cols-1 gap-3", COLS[columns], outOfFlow && "invisible absolute inset-x-0 top-0")}>
          {kpis.map((k) => {
            const p = periods.get(k.id)!;
            const pts = (spark.get(k.id) ?? sparkTarget.get(k.id) ?? []).map((v, i) => ({ x: (i / (SPARK_N - 1)) * 100, y: 30 - v * 27 }));
            return (
              <button
                key={k.id}
                ref={(el) => {
                  if (el) cards.current.set(k.id, el);
                  else cards.current.delete(k.id);
                }}
                type="button"
                aria-label={`${k.label}: ${formatValue(p.value, k.unit, currency)}, ${changeWords(p.change, k.unit, range)}. Open detail.`}
                onClick={() => pickSelected(k.id, true)}
                className={cn(
                  "flex min-w-0 cursor-pointer flex-col rounded-xl border border-border bg-card p-4 text-left transition-[border-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
                  "[@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/20 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_2px_8px_rgb(0_0_0/0.06)]",
                  FOCUS,
                )}
              >
                <span
                  ref={(el) => {
                    if (el) heads.current.set(k.id, el);
                    else heads.current.delete(k.id);
                  }}
                  aria-hidden="true"
                  className="block min-w-0"
                >
                  <span className="block truncate text-[13.5px] leading-5 text-muted-foreground">{k.label}</span>
                  <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5">
                    <span className="text-[24px] leading-8 font-medium tracking-[-0.02em]">
                      <TickNumber value={p.value} format={(v) => formatValue(v, k.unit, currency)} />
                    </span>
                    <Change kpi={k} change={p.change} />
                    {card === "compact" && <span className="text-[12.5px] text-muted-foreground">{range} days</span>}
                  </span>
                </span>
                <svg aria-hidden="true" viewBox="0 0 100 32" preserveAspectRatio="none" className={cn("mt-3 block w-full overflow-visible", card === "compact" ? "h-7" : "h-16")}>
                  {card === "chart" && <path d={areaPath(pts, 32)} fill="currentColor" fillOpacity={0.07} />}
                  <path d={linePath(pts)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </svg>
                {card === "compact" && pts.length > 0 && (
                  <span aria-hidden="true" className="relative -mt-7 block h-7 w-full">
                    <span className="absolute right-0 size-1.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" style={{ top: `${(pts[pts.length - 1]!.y / 32) * 100}%` }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {detailKpi && dp && (
          // The frame draws a soft edge around the clipped panel while it grows and folds (clip-path would cut a box-shadow).
          <div className="pointer-events-none absolute inset-0 [filter:drop-shadow(0_1px_2px_rgb(0_0_0/0.08))_drop-shadow(0_8px_20px_rgb(0_0_0/0.06))]">
          <div
            ref={detail}
            id={`${uid}-panel`}
            role={tabbed ? "tabpanel" : "region"}
            aria-labelledby={tabbed ? `${uid}-tab-${detailKpi.id}` : `${uid}-detail`}
            inert={!open}
            className={cn("absolute inset-0 rounded-xl border border-border bg-card", open && "pointer-events-auto")}
          >
            <div ref={inner} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {tabbed && (
                    <div data-su-kpi-fade className="-m-1 mb-2 max-w-[calc(100%+0.5rem)] overflow-x-auto p-1">
                      <SegmentedControl
                        aria-label="Metric"
                        role="tablist"
                        size="sm"
                        value={detailKpi.id}
                        onValueChange={(id) => pickSelected(id)}
                        options={kpis.map((k) => ({ value: k.id, label: k.shortLabel ?? k.label, id: `${uid}-tab-${k.id}`, controls: `${uid}-panel` }))}
                        className="[&_button]:pointer-coarse:min-h-10"
                      />
                    </div>
                  )}
                  <div ref={header}>
                    <h4 id={`${uid}-detail`} className="truncate text-[13.5px] leading-5 font-normal text-muted-foreground">
                      {detailKpi.label}
                    </h4>
                    <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="sr-only">
                        {formatValue(dp.value, detailKpi.unit, currency)}, {changeWords(dp.change, detailKpi.unit, range)}.
                      </span>
                      <span aria-hidden="true" className="text-[24px] leading-8 font-medium tracking-[-0.02em]">
                        <TickNumber key={detailKpi.id} value={dp.value} format={(v) => formatValue(v, detailKpi.unit, currency)} />
                      </span>
                      <span aria-hidden="true">
                        <Change kpi={detailKpi} change={dp.change} />
                      </span>
                      {dp.previous !== null && (
                        <span data-su-kpi-fade aria-hidden="true" className="text-[12.5px] text-muted-foreground tabular-nums">
                          prior {range} days: {formatValue(dp.previous, detailKpi.unit, currency)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  ref={closeBtn}
                  type="button"
                  aria-label={`Close ${detailKpi.label}`}
                  aria-keyshortcuts="Escape"
                  onClick={() => pickSelected(null)}
                  className={cn("-mt-1 -mr-1 grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors duration-(--su-dur-fast) [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground pointer-coarse:size-10", FOCUS)}
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
                    <path d="m4 4 8 8m0-8-8 8" />
                  </svg>
                </button>
              </div>

              <div data-su-kpi-fade>
                {detailKpi.description && <p className="mt-1.5 text-[13px] text-muted-foreground">{detailKpi.description}</p>}
                <div className={cn("mt-4 grid grid-cols-1 gap-x-6 gap-y-5", hasBreakdown && "@min-[760px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]")}>
                  <div className="min-w-0">
                    <div ref={plotRef} className="relative" style={{ height: H }}>
                      {width > 0 && shownLine && (
                        <>
                          <svg aria-hidden="true" width={width} height={H} className="absolute inset-0 block overflow-visible">
                            {yTicks.map((t) => (
                              <g key={t} style={{ opacity: ly(t) < 2 || ly(t) > 8 + plotH + 2 ? 0 : 1 }}>
                                <line x1={0} x2={plotW} y1={ly(t)} y2={ly(t)} stroke="currentColor" strokeOpacity={0.08} />
                                <text x={plotW + 8} y={ly(t)} dy="0.32em" className="fill-muted-foreground text-[11px] tabular-nums">
                                  {formatValue(t, detailKpi.unit, currency)}
                                </text>
                              </g>
                            ))}
                            <path d={areaPath(curPts, 8 + plotH)} fill="currentColor" fillOpacity={0.07} />
                            <path className="transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ opacity: compare && prevPts.length ? 1 : 0 }} d={linePath(prevPts)} fill="none" stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="4 3" />
                            <path d={linePath(curPts)} fill="none" stroke="var(--foreground)" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
                            {cursorDay !== null && (
                              <g>
                                <line x1={cx} x2={cx} y1={8} y2={8 + plotH} stroke="currentColor" strokeOpacity={0.35} />
                                {py !== null && <circle cx={cx} cy={py} r={3} fill={CHART_SURFACE} stroke="var(--muted-foreground)" strokeWidth={1.5} />}
                                <circle cx={cx} cy={cy} r={3.5} fill="var(--foreground)" stroke={CHART_SURFACE} strokeWidth={1.5} />
                              </g>
                            )}
                            {[0, Math.round((days - 1) / 2), days - 1].map((i, j) => (
                              <text key={j} x={lx(i, days)} y={8 + plotH + 18} textAnchor={j === 0 ? "start" : j === 2 ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
                                {dateBefore(end, days - 1 - i)}
                              </text>
                            ))}
                          </svg>
                          <div
                            role="slider"
                            tabIndex={0}
                            aria-label={`${detailKpi.label} by day. Left and right arrows move one day.`}
                            aria-valuemin={0}
                            aria-valuemax={days - 1}
                            aria-valuenow={cursorDay ?? days - 1}
                            aria-valuetext={describeDay(detailKpi, cursorDay ?? days - 1)}
                            onKeyDown={onPlotKey}
                            onBlur={() => setCursor(null)}
                            onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && setCursor(fromPointer(e))}
                            onPointerDown={(e) => e.pointerType !== "mouse" && setCursor(fromPointer(e))}
                            onPointerLeave={(e) => e.pointerType === "mouse" && setCursor(null)}
                            className={cn("absolute touch-pan-y rounded-md", PLOT_FOCUS)}
                            style={{ left: 0, top: 8, width: plotW, height: plotH }}
                          />
                          <ChartTooltip anchor={cursorDay === null ? null : { x: cx, y: cy }} bounds={{ width, height: H }} instant={instant}>
                            {cursorDay !== null && dw && (
                              <>
                                <div className="font-medium">{dateBefore(end, days - 1 - cursorDay)}</div>
                                <div className="mt-0.5 flex items-center justify-between gap-4">
                                  <span className="text-muted-foreground">This period</span>
                                  <span className="font-medium">{formatValue(dw.now[cursorDay] ?? 0, detailKpi.unit, currency)}</span>
                                </div>
                                {compare && dw.before[cursorDay] !== undefined && (
                                  <div className="flex items-center justify-between gap-4">
                                    <span className="text-muted-foreground">{dateBefore(end, 2 * days - 1 - cursorDay)}</span>
                                    <span>{formatValue(dw.before[cursorDay]!, detailKpi.unit, currency)}</span>
                                  </div>
                                )}
                              </>
                            )}
                          </ChartTooltip>
                        </>
                      )}
                    </div>
                    <p aria-hidden="true" className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-0.5 w-3.5 rounded-full bg-foreground" />
                        Last {range} days
                      </span>
                      {compare && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3.5 border-t-[1.5px] border-dashed border-muted-foreground" />
                          {dw?.before.length ? `Previous ${range} days` : "No earlier data to compare"}
                        </span>
                      )}
                    </p>
                  </div>

                  {hasBreakdown && rows && (
                    <div className="min-w-0 border-t border-border pt-4 @min-[760px]:border-t-0 @min-[760px]:pt-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h5 id={`${uid}-bd`} className="text-[13.5px] font-medium">
                          Split by
                        </h5>
                        {dimensions.length > 1 && <SegmentedControl aria-label="Break down by" size="sm" value={dim} onValueChange={setDim} options={dimensions} className="[&_button]:pointer-coarse:min-h-10" />}
                      </div>
                      {rows.length === 0 ? (
                        <p className="mt-3 text-[13px] text-muted-foreground">No rows for this breakdown.</p>
                      ) : (
                        <table aria-labelledby={`${uid}-bd`} className="mt-2 w-full border-collapse text-[13px] tabular-nums">
                          <thead>
                            <tr className="text-left text-[12px] text-muted-foreground">
                              <th scope="col" className="py-2 pr-3 font-normal">
                                {dimensions.find((d) => d.value === dim)?.label}
                              </th>
                              {showShare && (
                                <th scope="col" className="hidden w-[30%] py-2 pr-3 font-normal @min-[520px]:table-cell">
                                  Share
                                </th>
                              )}
                              <th scope="col" className="py-2 pr-3 text-right font-normal">
                                Value
                              </th>
                              <th scope="col" className="py-2 text-right font-normal">
                                Change
                              </th>
                            </tr>
                          </thead>
                          <tbody key={`${detailKpi.id}:${dim}:${range}`}>
                            {rows.map((r, i) => {
                              const share = rowTotal > 0 ? Math.max(0, r.p.value) / rowTotal : 0;
                              const tone = changeTone(r.p.change, detailKpi);
                              return (
                                <tr key={r.id} className="border-t border-border motion-safe:animate-[su-m-arrive_var(--su-dur)_var(--su-ease-out)_backwards]" style={{ animationDelay: `${Math.min(i, 6) * 30}ms` }}>
                                  <th scope="row" className="py-2 pr-3 text-left font-medium [overflow-wrap:anywhere]">
                                    {r.label}
                                  </th>
                                  {showShare && (
                                    <td className="hidden py-2 pr-3 @min-[520px]:table-cell">
                                      <span className="flex items-center gap-2">
                                        <span aria-hidden="true" className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
                                          <span className="block h-full origin-left rounded-full bg-foreground motion-safe:animate-[su-kpi-drilldown-fill_var(--su-dur-slow)_var(--su-ease-out)_backwards]" style={{ transform: `scaleX(${share})`, animationDelay: `${Math.min(i, 6) * 40}ms` }} />
                                        </span>
                                        <span className="w-9 text-right text-[12px] text-muted-foreground">{Math.round(share * 100)}%</span>
                                      </span>
                                    </td>
                                  )}
                                  <td className="py-2 pr-3 text-right whitespace-nowrap">{formatValue(r.p.value, detailKpi.unit, currency)}</td>
                                  <td className={cn("py-2 text-right whitespace-nowrap", TONE[tone])}>{r.p.change === null ? "n/a" : formatChange(r.p.change, detailKpi.unit)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </section>
  );
}

export default KpiDrilldown;
