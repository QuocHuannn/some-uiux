"use client";
/** @registry name="revenue-explorer" type="block" title="Revenue Explorer" description="Each month of recurring revenue broken into what new customers added, what existing ones added and what was lost, the gains stacked over zero and the losses under it. A strip beneath holds the whole history; brushing it (moving the window, stretching an edge, or choosing 3, 6, 12 months or the lot) zooms the chart, and the curves, both scales and the figures on top move there on a spring. Includes series toggles, an overlay of the span just before, a monthly readout by pointer or arrow keys, and closing MRR, average monthly net add and monthly churn." */

/*
 * Revenue Explorer. The visible window is an inclusive range of month indexes. Every path is drawn for all months and
 * clipped to the plot, so zooming is only a change of the x domain: one critically damped spring moves the x and y
 * domains and the series weights together (switching a series off shrinks it to zero instead of cutting it), and a new
 * target mid-flight starts from what is drawn. The overview strip is three sliders (the window and its two handles) that
 * snap to whole months; the plot is a slider over the months in view. Headline figures compare the window with the one
 * before it of the same length. Escape anywhere inside clears the readout. Reduced motion: everything lands at once.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, TickNumber } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { Switch } from "../switch";
import { CHART_SURFACE, ChartDataTable, ChartTooltip, LegendToggle, PLOT_FOCUS, TipRow, playSpring, useWidth } from "../chart/chart-parts";
import { SERIES_COLORS, areaPath, bandPath, linePath, niceTicks } from "../chart/chart-utils";
import { SERIES, SERIES_LABEL, axisMoney, clampWindow, money, monthLabel, presetWindow, signedPct, signedPts, summarize, type RevenueMonth, type RevenueSeries, type RevenueWindow } from "./revenue-explorer-utils";

export type { RevenueMonth, RevenueSeries, RevenueWindow, WindowSummary } from "./revenue-explorer-utils";
export { summarize } from "./revenue-explorer-utils";

export interface RevenueExplorerProps {
  /** One row per month, oldest first. */
  months: RevenueMonth[];
  /** Controlled window: inclusive month indexes. */
  window?: RevenueWindow;
  onWindowChange?: (window: RevenueWindow) => void;
  /** The preset to open on: "3", "6", "12" or "all". Default "12". */
  defaultRange?: "3" | "6" | "12" | "all";
  /** Series switched on at first render. Default all three. */
  defaultSeries?: RevenueSeries[];
  compare?: boolean;
  defaultCompare?: boolean;
  onCompareChange?: (on: boolean) => void;
  /** Symbol before every amount. Default "$". */
  currency?: string;
  title?: ReactNode;
  /** Under the title. Default: the months in view. */
  description?: ReactNode;
  className?: string;
}

const COLOR: Record<RevenueSeries, string> = { new: SERIES_COLORS[0]!, expansion: SERIES_COLORS[1]!, churn: SERIES_COLORS[4]! };
const PRESETS = [
  { value: "3", label: "3 mo" },
  { value: "6", label: "6 mo" },
  { value: "12", label: "1 yr" },
  { value: "all", label: "Max" },
];
const TONE = { good: "text-emerald-700 dark:text-emerald-400", bad: "text-red-700 dark:text-red-400", flat: "text-muted-foreground" };

interface Domain {
  x0: number;
  x1: number;
  lo: number;
  hi: number;
  w: Record<RevenueSeries, number>;
}

type Drag = { mode: "pan" | "left" | "right"; x: number; from: RevenueWindow } | null;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function Arrow({ dir }: { dir: "up" | "down" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 flex-none" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      {dir === "up" ? <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" /> : <path d="m4.5 4.5 7 7M6 11.5h5.5V6" />}
    </svg>
  );
}

/** A monthly MRR chart split into new, expansion and churn, zoomed with an overview brush. */
export function RevenueExplorer({ months, window: windowProp, onWindowChange, defaultRange = "12", defaultSeries = SERIES, compare: compareProp, defaultCompare = false, onCompareChange, currency = "$", title = "MRR breakdown", description, className }: RevenueExplorerProps) {
  const uid = useId();
  const clipId = `su-re-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const n = months.length;
  // Until somebody picks a window it is the default range of the months there are: they can come after mount.
  const [ownWindow, setOwnWindow] = useState<RevenueWindow>();
  // Clamped, so a window left past the end of shorter data stays valid.
  const win = clampWindow(windowProp ?? ownWindow ?? presetWindow(defaultRange, n), n);
  const [a, b] = win;
  const [on, setOn] = useState<Record<RevenueSeries, boolean>>(() => ({ new: defaultSeries.includes("new"), expansion: defaultSeries.includes("expansion"), churn: defaultSeries.includes("churn") }));
  const [ownCompare, setOwnCompare] = useState(defaultCompare);
  const compare = compareProp ?? ownCompare;
  const len = b - a + 1;

  const target = useMemo<Domain | null>(() => {
    if (n < 2) return null;
    let hi = 0;
    let lo = 0;
    for (let i = a; i <= b; i++) {
      const rows = [months[i]!, ...(compare && months[i - len] ? [months[i - len]!] : [])];
      for (const m of rows) {
        hi = Math.max(hi, (on.new ? m.new : 0) + (on.expansion ? m.expansion : 0));
        lo = Math.min(lo, on.churn ? -m.churn : 0);
      }
    }
    const ticks = niceTicks(lo, hi || 1, 4);
    return { x0: a, x1: b, lo: Math.min(0, ticks[0] ?? 0), hi: ticks[ticks.length - 1] ?? 1, w: { new: on.new ? 1 : 0, expansion: on.expansion ? 1 : 0, churn: on.churn ? 1 : 0 } };
  }, [months, n, a, b, on, compare, len]);

  const [drawn, setDrawn] = useState<Domain | null>(target);
  const drawnRef = useRef<Domain | null>(target);
  useEffect(() => {
    const from = drawnRef.current;
    if (!target || from === target) return;
    if (!from) {
      drawnRef.current = target;
      setDrawn(target);
      return;
    }
    return playSpring((t) => {
      const next: Domain =
        t >= 1
          ? target
          : {
              x0: lerp(from.x0, target.x0, t),
              x1: lerp(from.x1, target.x1, t),
              lo: lerp(from.lo, target.lo, t),
              hi: lerp(from.hi, target.hi, t),
              w: { new: lerp(from.w.new, target.w.new, t), expansion: lerp(from.w.expansion, target.w.expansion, t), churn: lerp(from.w.churn, target.w.churn, t) },
            };
      drawnRef.current = next;
      setDrawn(next);
    });
  }, [target]);
  const d = drawn ?? target;

  const [hover, setHoverState] = useState<number | null>(null);
  const [instant, setInstant] = useState(true);
  const [announce, setAnnounce] = useState("");
  const hovered = hover === null ? null : Math.min(b, Math.max(a, hover));
  const [plotRef, width] = useWidth<HTMLDivElement>();
  const drag = useRef<Drag>(null);

  if (!target || !d) {
    return (
      <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card p-4 text-card-foreground @md:p-5", className)}>
        <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
          {title}
        </h3>
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">Revenue needs at least two months of data.</p>
      </section>
    );
  }

  const sum = summarize(months, win);
  const rangeText = `${monthLabel(months[a]!.month, "year")} to ${monthLabel(months[b]!.month, "year")}`;
  // Presets as long as the history or longer would only repeat All.
  const presets = PRESETS.filter((p) => p.value === "all" || Number(p.value) < n);
  const preset = presets.find((p) => {
    const [pa, pb] = presetWindow(p.value, n);
    return pa === a && pb === b;
  })?.value;

  const describeWindow = (w: RevenueWindow) => {
    const s = summarize(months, w);
    return `${monthLabel(months[w[0]]!.month, "long")} to ${monthLabel(months[w[1]]!.month, "long")}. MRR ${money(s.mrr, currency)}, ${s.growth < 0 ? "down" : "up"} ${Math.abs(s.growth * 100).toFixed(1)} percent since ${monthLabel(s.since, "long")}.`;
  };
  const setWindow = (w: RevenueWindow, spoken = false) => {
    const next = clampWindow(w, n);
    if (spoken) setAnnounce(describeWindow(next));
    if (next[0] === a && next[1] === b) return;
    if (windowProp === undefined) setOwnWindow(next);
    onWindowChange?.(next);
  };
  const toggle = (s: RevenueSeries) => {
    setOn((o) => ({ ...o, [s]: !o[s] }));
    setAnnounce(`${SERIES_LABEL[s]} ${on[s] ? "hidden" : "shown"}.`);
  };
  const flipCompare = (v: boolean) => {
    if (compareProp === undefined) setOwnCompare(v);
    onCompareChange?.(v);
    setAnnounce(v ? `Comparing with the ${len} months before.` : "Comparison off.");
  };

  // Plot geometry.
  const narrow = width > 0 && width < 480;
  const padL = 48;
  const padR = 8;
  const topPx = 10;
  const plotH = narrow ? 196 : 232;
  const H = topPx + plotH + 24;
  const plotW = Math.max(1, width - padL - padR);
  const xs = (i: number) => padL + ((i - d.x0) / (d.x1 - d.x0 || 1)) * plotW;
  const ys = (v: number) => topPx + ((d.hi - v) / (d.hi - d.lo || 1)) * plotH;
  const all = months.map((_, i) => i);
  const newTop = all.map((i) => ({ x: xs(i), y: ys(months[i]!.new * d.w.new) }));
  const expTop = all.map((i) => ({ x: xs(i), y: ys(months[i]!.new * d.w.new + months[i]!.expansion * d.w.expansion) }));
  const churnBot = all.map((i) => ({ x: xs(i), y: ys(-months[i]!.churn * d.w.churn) }));
  const zero = ys(0);
  const prevIdx = all.filter((i) => i >= a && i <= b && i - len >= 0);
  const prevTop = prevIdx.map((i) => ({ x: xs(i), y: ys(months[i - len]!.new * d.w.new + months[i - len]!.expansion * d.w.expansion) }));
  const prevBot = prevIdx.map((i) => ({ x: xs(i), y: ys(-months[i - len]!.churn * d.w.churn) }));
  const yTicks = niceTicks(target.lo, target.hi, 4).filter((t) => t >= target.lo - 1e-9 && t <= target.hi + 1e-9);
  // Month ticks: a step that keeps labels at least 52px apart, Januaries labelled with the year.
  const perMonth = plotW / (d.x1 - d.x0 || 1);
  const step = [1, 2, 3, 6, 12].find((s) => s * perMonth >= 52) ?? 12;
  const xTicks = all.filter((i) => i >= Math.ceil(d.x0 - 0.01) && i <= Math.floor(d.x1 + 0.01) && (Number(months[i]!.month.slice(5)) - 1) % step === 0);

  const describeMonth = (i: number) => {
    const m = months[i]!;
    return `${monthLabel(m.month, "long")}: MRR ${money(m.mrr, currency)}, new ${money(m.new, currency)}, expansion ${money(m.expansion, currency)}, churn ${money(m.churn, currency)}, net new ${money(m.new + m.expansion - m.churn, currency)}.`;
  };
  const setHover = (i: number | null, spoken = false) => {
    const next = i === null ? null : Math.min(b, Math.max(a, i));
    if (next === hover) return;
    setInstant(hover === null || next === null);
    setHoverState(next);
    if (spoken && next !== null) setAnnounce(describeMonth(next));
  };
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.round(a + ((e.clientX - r.left) / Math.max(1, r.width)) * (b - a));
  };
  const onPlotKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = hovered ?? b;
    const moves: Record<string, number> = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowDown: at - 1, ArrowUp: at + 1, Home: a, End: b };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setHover(moves[e.key]!, true);
  };

  // Brush geometry: the whole timeline.
  const sx = (i: number) => padL + (i / (n - 1)) * plotW;
  const bH = 44;
  const miniHi = Math.max(1, ...months.map((m) => m.new + m.expansion));
  const miniLo = Math.min(0, ...months.map((m) => -m.churn));
  const my = (v: number) => 4 + ((miniHi - v) / (miniHi - miniLo || 1)) * (bH - 8);
  const miniTop = months.map((m, i) => ({ x: sx(i), y: my(m.new + m.expansion) }));
  const miniBot = months.map((m, i) => ({ x: sx(i), y: my(-m.churn) }));
  const monthPx = plotW / (n - 1);
  // Handles straddle the window edges; on a window too narrow for both they move outside it, kept inside the strip.
  const handleW = 24;
  const handleLeft = (side: "left" | "right") => {
    const tight = sx(b) - sx(a) < handleW * 2;
    const at = side === "left" ? sx(a) - (tight ? handleW : handleW / 2) : sx(b) - (tight ? 0 : handleW / 2);
    return Math.min(width - handleW, Math.max(0, at));
  };
  const years = all.filter((i) => months[i]!.month.endsWith("-01"));

  const startDrag = (mode: "pan" | "left" | "right", e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    drag.current = { mode, x: e.clientX, from: win };
  };
  // Moves bubble up from whichever part holds the pointer capture (the window, a handle or the strip itself).
  const onDragMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g) return;
    const dm = Math.round((e.clientX - g.x) / monthPx);
    const [fa, fb] = g.from;
    const span = fb - fa;
    if (g.mode === "pan") {
      const lo = Math.min(n - 1 - span, Math.max(0, fa + dm));
      setWindow([lo, lo + span]);
    } else if (g.mode === "left") setWindow([Math.min(fb - 1, Math.max(0, fa + dm)), fb]);
    else setWindow([fa, Math.max(fa + 1, Math.min(n - 1, fb + dm))]);
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    const held = e.target as HTMLElement;
    if (held.hasPointerCapture?.(e.pointerId)) held.releasePointerCapture(e.pointerId);
    setAnnounce(describeWindow(win));
  };
  // A press on the strip outside the window centres the window there, then drags it.
  const onStripDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const at = Math.round(((e.clientX - r.left - padL) / plotW) * (n - 1));
    const span = b - a;
    const lo = Math.min(n - 1 - span, Math.max(0, Math.round(at - span / 2)));
    setWindow([lo, lo + span]);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode: "pan", x: e.clientX, from: [lo, lo + span] };
  };
  const brushKey = (mode: "pan" | "left" | "right") => (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.shiftKey ? 3 : 1;
    const span = b - a;
    const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? k : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -k : 0;
    let next: RevenueWindow | null = null;
    if (mode === "pan") {
      if (dir) next = [Math.min(n - 1 - span, Math.max(0, a + dir)), 0];
      else if (e.key === "Home") next = [0, 0];
      else if (e.key === "End") next = [n - 1 - span, 0];
      if (next) next = [next[0], next[0] + span];
    } else if (mode === "left") {
      if (dir) next = [Math.min(b - 1, Math.max(0, a + dir)), b];
      else if (e.key === "Home") next = [0, b];
      else if (e.key === "End") next = [b - 1, b];
    } else {
      if (dir) next = [a, Math.max(a + 1, Math.min(n - 1, b + dir))];
      else if (e.key === "Home") next = [a, a + 1];
      else if (e.key === "End") next = [a, n - 1];
    }
    if (!next) return;
    e.preventDefault();
    setWindow(next, true);
  };

  const hm = hovered === null ? null : months[hovered]!;
  const hp = hovered === null ? null : months[hovered - len];
  const kpis = [
    { label: "MRR at window end", value: sum.mrr, change: sum.growth, text: signedPct(sum.growth), good: sum.growth >= 0, sub: `from ${monthLabel(sum.since, "year")}` },
    { label: "Average monthly net add", value: sum.netNew, change: sum.netNewChange, text: sum.netNewChange === null ? "" : signedPct(sum.netNewChange), good: (sum.netNewChange ?? 0) >= 0, sub: sum.netNewChange === null ? "no prior span" : `against the ${len} before` },
    { label: "Monthly churn", value: sum.churnRate, change: sum.churnRateChange, text: sum.churnRateChange === null ? "" : signedPts(sum.churnRateChange), good: (sum.churnRateChange ?? 0) <= 0, sub: sum.churnRateChange === null ? "no prior span" : `against the ${len} before`, rate: true },
  ];
  const onCount = SERIES.filter((s) => on[s]).length;

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && hover !== null) {
          e.preventDefault();
          setHover(null);
        }
      }}
    >
      <MotionStyle />
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5 @min-[560px]:flex-row @min-[560px]:items-start @min-[560px]:justify-between">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          <p className="text-[13px] text-muted-foreground">{description ?? rangeText}</p>
        </div>
        <SegmentedControl aria-label="Range" size="sm" value={preset ?? "custom"} onValueChange={(v) => setWindow(presetWindow(v, n), true)} options={presets} className="self-start [&_button]:pointer-coarse:min-h-10" />
      </div>

      <dl className="mx-4 mt-4 grid grid-cols-3 divide-x divide-border @md:mx-5">
        {kpis.map((k, i) => (
          <div key={k.label} className={cn("min-w-0", i === 0 ? "pr-3" : "px-3")}>
            <dt className="text-[12px] leading-4 text-muted-foreground @min-[480px]:text-[12.5px]">{k.label}</dt>
            <dd className="mt-1">
              <span className="sr-only">
                {k.rate ? `${(k.value * 100).toFixed(2)}%` : money(k.value, currency)}
                {k.change !== null ? `, ${k.text.replace("\u2212", "minus ")} ${k.sub}` : `, ${k.sub}`}.
              </span>
              <span aria-hidden="true" className="block text-[16px] leading-6 font-medium tabular-nums @min-[480px]:text-[20px] @min-[480px]:leading-7">
                <TickNumber value={k.value} format={(v) => (k.rate ? `${(v * 100).toFixed(2)}%` : money(v, currency))} />
              </span>
              {k.change !== null && (
                <span aria-hidden="true" className={cn("flex items-center gap-1 text-[12.5px] leading-5 font-medium whitespace-nowrap tabular-nums", Math.abs(k.change) < 1e-6 ? TONE.flat : k.good ? TONE.good : TONE.bad)}>
                  <Arrow dir={k.change < 0 ? "down" : "up"} />
                  {k.text}
                </span>
              )}
              <span aria-hidden="true" className="block text-[12px] leading-4 text-muted-foreground">
                {k.sub}
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mx-4 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] @md:mx-5">
        <div role="group" aria-label="Series" className="-ml-1.5 flex flex-wrap items-center gap-1">
          {SERIES.map((s) => (
            <LegendToggle key={s} color={COLOR[s]} label={SERIES_LABEL[s]} on={on[s]} disabled={on[s] && onCount === 1} onToggle={() => toggle(s)} />
          ))}
        </div>
        <Switch checked={compare} onCheckedChange={flipCompare} label="Overlay the span before" className="text-[13px]" />
      </div>

      <div ref={plotRef} className="relative mx-4 mt-4 @md:mx-5" style={{ height: H + 14 + bH + 20 }}>
        {width > 0 && (
          <>
            <svg aria-hidden="true" width={width} height={H} className="absolute inset-x-0 top-0 block overflow-visible">
              <defs>
                <clipPath id={clipId}>
                  <rect x={padL} y={topPx - 4} width={plotW} height={plotH + 8} />
                </clipPath>
              </defs>
              {yTicks.map((t) => {
                const ty = ys(t);
                return (
                  <g key={t} style={{ opacity: ty < topPx - 2 || ty > topPx + plotH + 2 ? 0 : 1 }}>
                    <line x1={padL} x2={width - padR} y1={ty} y2={ty} stroke="currentColor" strokeOpacity={t === 0 ? 0.22 : 0.08} />
                    <text x={padL - 8} y={ty} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                      {axisMoney(t, currency)}
                    </text>
                  </g>
                );
              })}
              <g clipPath={`url(#${clipId})`}>
                <g style={{ opacity: d.w.new }}>
                  <path d={areaPath(newTop, zero, true)} fill={COLOR.new} fillOpacity={0.16} />
                  <path d={linePath(newTop, true)} fill="none" stroke={COLOR.new} strokeWidth={2} />
                </g>
                <g style={{ opacity: d.w.expansion }}>
                  <path d={bandPath(expTop, newTop, true)} fill={COLOR.expansion} fillOpacity={0.14} />
                  <path d={linePath(expTop, true)} fill="none" stroke={COLOR.expansion} strokeWidth={1.5} />
                </g>
                <g style={{ opacity: d.w.churn }}>
                  <path d={areaPath(churnBot, zero, true)} fill={COLOR.churn} fillOpacity={0.14} />
                  <path d={linePath(churnBot, true)} fill="none" stroke={COLOR.churn} strokeWidth={1.75} />
                </g>
                <g className="transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ opacity: compare ? 1 : 0 }}>
                  {(on.new || on.expansion) && <path d={linePath(prevTop, true)} fill="none" stroke="var(--foreground)" strokeOpacity={0.7} strokeWidth={1.25} strokeDasharray="4 3" />}
                  {on.churn && <path d={linePath(prevBot, true)} fill="none" stroke="var(--foreground)" strokeOpacity={0.7} strokeWidth={1.25} strokeDasharray="4 3" />}
                </g>
                {hovered !== null && (
                  <g className={instant ? "" : "transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"} style={{ transform: `translateX(${xs(hovered)}px)` }}>
                    <line x1={0} x2={0} y1={topPx} y2={topPx + plotH} stroke="currentColor" strokeOpacity={0.35} />
                    {on.new && <circle cx={0} cy={newTop[hovered]!.y} r={3.5} fill={COLOR.new} stroke={CHART_SURFACE} strokeWidth={1.5} />}
                    {on.expansion && <circle cx={0} cy={expTop[hovered]!.y} r={3.5} fill={COLOR.expansion} stroke={CHART_SURFACE} strokeWidth={1.5} />}
                    {on.churn && <circle cx={0} cy={churnBot[hovered]!.y} r={3.5} fill={COLOR.churn} stroke={CHART_SURFACE} strokeWidth={1.5} />}
                  </g>
                )}
              </g>
              {xTicks.map((i) => {
                const tx = xs(i);
                return (
                  <text key={i} x={tx} y={topPx + plotH + 18} textAnchor={tx < padL + 16 ? "start" : tx > width - padR - 16 ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
                    {months[i]!.month.endsWith("-01") ? months[i]!.month.slice(0, 4) : monthLabel(months[i]!.month)}
                  </text>
                );
              })}
            </svg>

            <div
              role="slider"
              tabIndex={0}
              aria-label="Months in view. Arrow keys move one month."
              aria-valuemin={a}
              aria-valuemax={b}
              aria-valuenow={hovered ?? b}
              aria-valuetext={describeMonth(hovered ?? b)}
              onKeyDown={onPlotKey}
              onBlur={() => setHover(null)}
              onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && setHover(fromPointer(e))}
              onPointerDown={(e) => e.pointerType !== "mouse" && setHover(fromPointer(e))}
              onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
              className={cn("absolute touch-pan-y rounded-md", PLOT_FOCUS)}
              style={{ left: padL, top: topPx, width: plotW, height: plotH }}
            />

            <ChartTooltip anchor={hovered === null ? null : { x: xs(hovered), y: topPx + plotH * 0.35 }} bounds={{ width, height: H }} instant={instant}>
              {hm && (
                <>
                  <div className="mb-1 flex items-baseline justify-between gap-4">
                    <span className="font-medium">{monthLabel(hm.month, "year")}</span>
                    <span className="text-muted-foreground">{money(hm.mrr, currency)} MRR</span>
                  </div>
                  {SERIES.map((s) => (
                    <TipRow key={s} color={COLOR[s]} name={SERIES_LABEL[s]} value={`${s === "churn" ? "\u2212" : "+"}${money(hm[s], currency)}`} dim={!on[s]} />
                  ))}
                  <div className="mt-1 border-t border-border pt-1">
                    <TipRow name="Net add" value={money(hm.new + hm.expansion - hm.churn, currency)} active />
                    {compare && hp && <TipRow name={`Net new, ${monthLabel(hp.month, "year")}`} value={money(hp.new + hp.expansion - hp.churn, currency)} />}
                  </div>
                </>
              )}
            </ChartTooltip>

            {/* Overview strip */}
            <div className="absolute inset-x-0 touch-none select-none" style={{ top: H + 14, height: bH }} onPointerDown={onStripDown} onPointerMove={onDragMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
              <svg aria-hidden="true" width={width} height={bH} className="absolute inset-0 block">
                <rect x={padL} y={0} width={plotW} height={bH} rx={8} fill="currentColor" fillOpacity={0.03} />
                <path d={bandPath(miniTop, miniBot)} fill="currentColor" fillOpacity={0.1} />
                <path d={linePath(miniTop)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} />
                <line x1={padL} x2={width - padR} y1={my(0)} y2={my(0)} stroke="currentColor" strokeOpacity={0.15} />
                {years.map((i) => (
                  <line key={i} x1={sx(i)} x2={sx(i)} y1={0} y2={bH} stroke="currentColor" strokeOpacity={0.12} />
                ))}
              </svg>
              <div
                role="slider"
                tabIndex={0}
                aria-label="Zoom window. Arrow keys move it a month, with Shift three."
                aria-valuemin={0}
                aria-valuemax={n - 1 - (b - a)}
                aria-valuenow={a}
                aria-valuetext={rangeText}
                onPointerDown={(e) => startDrag("pan", e)}
                onKeyDown={brushKey("pan")}
                className="absolute inset-y-0 cursor-grab rounded-lg border border-foreground/25 bg-foreground/[0.07] outline-none focus-visible:ring-2 focus-visible:ring-ring/70 active:cursor-grabbing"
                style={{ left: sx(a), width: Math.max(8, sx(b) - sx(a)) }}
              />
              {(["left", "right"] as const).map((side) => (
                <div
                  key={side}
                  role="slider"
                  tabIndex={0}
                  aria-label={side === "left" ? "Window start" : "Window end"}
                  aria-valuemin={side === "left" ? 0 : a + 1}
                  aria-valuemax={side === "left" ? b - 1 : n - 1}
                  aria-valuenow={side === "left" ? a : b}
                  aria-valuetext={monthLabel(months[side === "left" ? a : b]!.month, "long")}
                  onPointerDown={(e) => startDrag(side, e)}
                  onKeyDown={brushKey(side)}
                  className="absolute inset-y-0 flex w-6 cursor-ew-resize items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
                  style={{ left: handleLeft(side) }}
                >
                  <span aria-hidden="true" className="h-5 w-1.5 rounded-full border border-foreground/30 bg-card shadow-[0_1px_2px_rgb(0_0_0/0.12)]" />
                </div>
              ))}
            </div>
            <div aria-hidden="true" className="absolute inset-x-0 text-[11px] text-muted-foreground" style={{ top: H + 14 + bH + 4 }}>
              {years.map((i) => (
                <span key={i} className="absolute -translate-x-1/2 tabular-nums" style={{ left: sx(i) }}>
                  {months[i]!.month.slice(0, 4)}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="h-4 @md:h-5" />

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <ChartDataTable
        caption={`${typeof title === "string" ? title : "Recurring revenue"}, ${rangeText}`}
        head={["Month", "MRR", "New", "Expansion", "Churn"]}
        rows={months.slice(a, b + 1).map((m) => ({ key: m.month, cells: [monthLabel(m.month, "long"), money(m.mrr, currency), money(m.new, currency), money(m.expansion, currency), money(-m.churn, currency)] }))}
      />
    </section>
  );
}

export default RevenueExplorer;
