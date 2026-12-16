"use client";
/** @registry name="usage-forecast" type="block" title="Usage Forecast" description="A billing cycle's metered use so far, carried to the close at its recent daily rate inside an 80% band. The cap is a line you drag, or step with the arrow keys on its handle; the chart then dates the day it is crossed and prices the overage, and notification thresholds at 50, 80 and 100% show the day each fired or is due. Switching metrics morphs the whole chart, and hovering or arrowing along the plot reads any day." */

/*
 * Usage Forecast. The forecast is a run rate: the average daily use over the last week of readings carried forward from
 * today, with an 80% cone that widens with the square root of the days ahead. The crossing is the first projected day
 * at or over the budget (or the first reading over it, when it is already past), and the cone's edges give the early and
 * late dates. The budget handle is a slider: a drag moves the line with the pointer and every dependent figure follows
 * live; on release, or on a key press, the line settles on the snapped value with a short spring. A metric switch plays
 * one spring over the whole chart, interpolating each point as a share of the axis so different units morph cleanly.
 * The plot is a second slider for inspecting days. Escape anywhere inside clears the inspected day. Reduced motion:
 * values land at once.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, TickNumber } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { CHART_SURFACE, ChartDataTable, ChartTooltip, PLOT_FOCUS, playSpring, useWidth } from "../chart/chart-parts";
import { bandPath, linePath, niceTicks } from "../chart/chart-utils";
import { budgetRange, compactUnits, dayLabel, expectedDay, forecastOf, reachedDay, snapBudget, type Forecast, type UsageMetric, type UsagePeriod } from "./usage-forecast-utils";

export type { Forecast, UsageMetric, UsagePeriod, UsagePrice } from "./usage-forecast-utils";
export { forecastOf } from "./usage-forecast-utils";

export interface UsageForecastProps {
  metrics: UsageMetric[];
  period: UsagePeriod;
  /** Controlled metric id. */
  metric?: string;
  defaultMetric?: string;
  onMetricChange?: (id: string) => void;
  /** Controlled budgets by metric id; a missing id uses the metric's own budget. */
  budgets?: Record<string, number>;
  /** Called with the snapped budget when a drag ends or a key moves the handle. Persist it to billing settings. */
  onBudgetChange?: (metricId: string, budget: number) => void;
  /** Called when an alert rule is switched on or off. */
  onAlertChange?: (metricId: string, at: number, on: boolean) => void;
  /** Symbol before costs. Default "$". */
  currency?: string;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const DEFAULT_ALERTS = [
  { at: 0.5, on: false },
  { at: 0.8, on: true },
  { at: 1, on: true },
];
/** The handle settles a little faster than a data morph. */
const SETTLE = { stiffness: 520, damping: 46, rest: 0.001 };
const OVER = "var(--destructive)";
const INK = "var(--foreground)";

interface Geo {
  id: string;
  top: number;
  budget: number;
  actual: number[];
  proj: number[];
  lo: number[];
  hi: number[];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function Grip() {
  return (
    <svg aria-hidden="true" viewBox="0 0 8 12" className="h-3 w-2 flex-none text-muted-foreground" fill="currentColor">
      {[2, 6, 10].flatMap((y) => [<circle key={`a${y}`} cx={2} cy={y} r={1} />, <circle key={`b${y}`} cx={6} cy={y} r={1} />])}
    </svg>
  );
}

function Check() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 flex-none" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

/** Metered use this period, projected to the close, with a budget you can drag and threshold alerts. */
export function UsageForecast({ metrics, period, metric: metricProp, defaultMetric, onMetricChange, budgets: budgetsProp, onBudgetChange, onAlertChange, currency = "$", title = "Metered usage", description, className }: UsageForecastProps) {
  const uid = useId();
  const clipId = `su-uf-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}-over`;
  const [ownMetric, setOwnMetric] = useState(defaultMetric ?? metrics[0]?.id ?? "");
  const metric = metrics.find((m) => m.id === (metricProp ?? ownMetric)) ?? metrics[0];
  const [ownBudgets, setOwnBudgets] = useState<Record<string, number>>({});
  const [ownAlerts, setOwnAlerts] = useState<Record<string, Record<string, boolean>>>({});
  const days = Math.max(2, period.days);
  const fmt = metric?.format ?? compactUnits;
  // In sentences: a custom format already carries its unit; the default one gets the unit word after it.
  const say = (n: number) => (metric?.format ? fmt(n) : `${fmt(n)} ${metric?.unit ?? ""}`);
  const range = useMemo(() => (metric ? budgetRange(metric) : { min: 0, max: 1, step: 1 }), [metric]);
  const committed = metric ? snapBudget(budgetsProp?.[metric.id] ?? ownBudgets[metric.id] ?? metric.budget, range.min, range.max, range.step) : 0;

  // While dragging, the raw value under the pointer drives the line and every figure; null otherwise. The value follows
  // the pointer's travel since the press, so picking the handle up off-centre does not jump it, and text above the chart
  // rewrapping mid-drag does not throw it off.
  const [drag, setDrag] = useState<number | null>(null);
  const grab = useRef({ y: 0, value: 0 });
  // The handle keeps its side for the whole drag, so it never jumps out from under the hand.
  const [dragSide, setDragSide] = useState<boolean | null>(null);

  const forecast = useMemo<Forecast | null>(() => (metric ? forecastOf(metric.readings, days, committed) : null), [metric, days, committed]);
  const target = useMemo<Geo | null>(() => {
    if (!metric || !forecast) return null;
    const peak = Math.max(committed, forecast.hi[forecast.hi.length - 1] ?? 0, forecast.used);
    const ticks = niceTicks(0, peak * 1.06, 5);
    return { id: metric.id, top: ticks[ticks.length - 1] ?? 1, budget: committed, actual: metric.readings.slice(0, forecast.today + 1), proj: forecast.proj, lo: forecast.lo, hi: forecast.hi };
  }, [metric, forecast, committed]);

  // One spring for the whole chart. Same metric: values glide (only the budget and the axis move). New metric: each
  // point glides as a share of the axis, so a switch between units morphs instead of jumping.
  const [drawn, setDrawn] = useState<Geo | null>(target);
  const drawnRef = useRef<Geo | null>(target);
  useEffect(() => {
    const from = drawnRef.current;
    if (!target || from === target) return;
    const sameShape = from && from.actual.length === target.actual.length && from.proj.length === target.proj.length;
    if (!from || !sameShape) {
      drawnRef.current = target;
      setDrawn(target);
      return;
    }
    const same = from.id === target.id;
    const mix = (a: number[], b: number[], t: number, top: number) => b.map((v, i) => (same ? lerp(a[i]!, v, t) : lerp(a[i]! / from.top, v / target.top, t) * top));
    const onlyBudget = same && from.top === target.top;
    return playSpring(
      (t) => {
        const top = same ? lerp(from.top, target.top, t) : target.top;
        const next: Geo =
          t >= 1
            ? target
            : {
                id: target.id,
                top,
                budget: same ? lerp(from.budget, target.budget, t) : lerp(from.budget / from.top, target.budget / target.top, t) * top,
                actual: mix(from.actual, target.actual, t, top),
                proj: mix(from.proj, target.proj, t, top),
                lo: mix(from.lo, target.lo, t, top),
                hi: mix(from.hi, target.hi, t, top),
              };
        drawnRef.current = next;
        setDrawn(next);
      },
      onlyBudget ? SETTLE : undefined,
    );
  }, [target]);
  const geo = drawn && target && drawn.actual.length === target.actual.length && drawn.proj.length === target.proj.length ? drawn : target;

  // Figures read the live budget: the drag value while dragging.
  const live = drag ?? committed;
  const liveForecast = useMemo(() => (metric && forecast ? (drag === null ? forecast : forecastOf(metric.readings, days, drag)) : null), [metric, forecast, drag, days]);

  const [inspect, setInspectState] = useState<number | null>(null);
  const [instant, setInstant] = useState(true);
  const [announce, setAnnounce] = useState("");
  // Clamped, so a day left on a longer period stays valid.
  const shownDay = inspect === null ? null : Math.min(days - 1, inspect);

  const [plotRef, width] = useWidth<HTMLDivElement>();

  if (!metric || !forecast || !geo || !liveForecast) {
    return (
      <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card p-4 text-card-foreground @md:p-5", className)}>
        <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
          {title}
        </h3>
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">No usage recorded for this period yet.</p>
      </section>
    );
  }

  const f = liveForecast;
  const last = days - 1;
  const endProj = f.proj[f.proj.length - 1] ?? f.used;
  const endLo = f.lo[f.lo.length - 1] ?? f.used;
  const endHi = f.hi[f.hi.length - 1] ?? f.used;
  const endDay = dayLabel(period.start, last);
  const share = (v: number) => (live > 0 ? Math.round((v / live) * 100) : 0);
  const over = Math.max(0, endProj - live);
  const cost = metric.price ? (over / metric.price.per) * metric.price.rate : null;
  const money = (v: number) => `${currency}${Math.round(v).toLocaleString("en-US")}`;
  const alerts = (metric.alerts ?? DEFAULT_ALERTS).map((a) => ({ ...a, on: ownAlerts[metric.id]?.[String(a.at)] ?? a.on }));

  // Headline and its sentence.
  const cross = f.cross;
  let headline: string;
  let detail: string;
  if (cross?.past) {
    headline = `Over budget since ${dayLabel(period.start, cross.day)}`;
    detail = `${share(f.used)}% of the cap is gone, and the cycle still has ${last - f.today} ${last - f.today === 1 ? "day" : "days"} to run.`;
  } else if (cross) {
    headline = `Budget runs out around ${dayLabel(period.start, cross.day)} at the current rate`;
    const early = cross.early ?? cross.day;
    const late = cross.late;
    const lead = last - cross.day;
    const spread = late === null ? `, or as soon as ${dayLabel(period.start, early)} if use picks up` : early === late ? "" : ` (somewhere from ${dayLabel(period.start, early)} to ${dayLabel(period.start, late)})`;
    detail = `${lead === 0 ? "The cycle closes the same day" : `The cycle has ${lead} more ${lead === 1 ? "day" : "days"} after that`}${spread}.`;
  } else {
    headline = `On track: about ${say(endProj)} by ${endDay}`;
    detail = `That is ${share(endProj)}% of the cap${endHi >= live ? ", though a heavy last stretch could still hit it" : ", with room to spare"}.`;
  }

  // Geometry.
  const narrow = width > 0 && width < 480;
  const padL = 44;
  const padR = 8;
  const topPx = 26;
  const plotH = narrow ? 200 : 236;
  const bottom = 30;
  const H = topPx + plotH + bottom;
  const plotW = Math.max(1, width - padL - padR);
  const x = (k: number) => padL + (k / last) * plotW;
  const y = (v: number) => topPx + (1 - Math.min(1.05, Math.max(0, v / (geo.top || 1)))) * plotH;
  const budgetY = y(drag ?? geo.budget);
  const ticks = niceTicks(0, target!.top, 5).filter((t) => t <= target!.top + 1e-9);
  const actualPts = geo.actual.map((v, k) => ({ x: x(k), y: y(v) }));
  const projPts = geo.proj.map((v, i) => ({ x: x(f.today + i), y: y(v) }));
  const band = bandPath(
    geo.hi.map((v, i) => ({ x: x(f.today + i), y: y(v) })),
    geo.lo.map((v, i) => ({ x: x(f.today + i), y: y(v) })),
  );
  const crossX = cross ? x(cross.day) : null;
  // The handle sits at the left of the line unless a marker would sit under it there; then it moves to the right end.
  const markerXs = [
    ...(crossX !== null ? [crossX] : []),
    ...(metric.alerts ?? DEFAULT_ALERTS)
      .filter((a) => (ownAlerts[metric.id]?.[String(a.at)] ?? a.on) && a.at < 1)
      .map((a) => reachedDay(metric.readings.slice(0, f.today + 1), live, a.at) ?? expectedDay(f, live, a.at))
      .filter((d): d is number => d !== null)
      .map(x),
  ];
  const chipRight = drag !== null && dragSide !== null ? dragSide : markerXs.some((mx) => mx < padL + 150);
  const xTicks: number[] = [];
  for (let k = 0; k <= last; k += 7) xTicks.push(k);
  if (last - (xTicks[xTicks.length - 1] ?? 0) >= 4) xTicks.push(last);

  // Inspection.
  const valueAt = (k: number) => (k <= f.today ? (metric.readings[k] ?? 0) : (f.proj[k - f.today] ?? 0));
  const describeDay = (k: number) => {
    const v = valueAt(k);
    const when = dayLabel(period.start, k);
    if (k <= f.today) return `${when}: ${say(v)} recorded, ${share(v)}% of the cap.`;
    return `${when}, projected: ${say(v)}, between ${fmt(f.lo[k - f.today] ?? v)} and ${fmt(f.hi[k - f.today] ?? v)}, ${share(v)}% of the cap.`;
  };
  const setInspect = (k: number | null, spoken = false) => {
    const next = k === null ? null : Math.min(last, Math.max(0, k));
    if (next === inspect) return;
    setInstant(inspect === null || next === null);
    setInspectState(next);
    if (spoken && next !== null) setAnnounce(describeDay(next));
  };
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * last);
  };
  const onPlotKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = shownDay ?? f.today;
    const moves: Record<string, number> = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowDown: at - 1, ArrowUp: at + 1, PageUp: at + 7, PageDown: at - 7, Home: 0, End: last };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setInspect(moves[e.key]!, true);
  };

  // Budget handle.
  const commit = (raw: number) => {
    const v = snapBudget(raw, range.min, range.max, range.step);
    if (budgetsProp === undefined) setOwnBudgets((b) => ({ ...b, [metric.id]: v }));
    onBudgetChange?.(metric.id, v);
    const nf = forecastOf(metric.readings, days, v);
    setAnnounce(`Budget ${say(v)}. ${nf.cross ? (nf.cross.past ? `Already passed on ${dayLabel(period.start, nf.cross.day, true)}.` : `Reached around ${dayLabel(period.start, nf.cross.day, true)}.`) : "Not reached this period at the current pace."}`);
    return v;
  };
  const dragMax = Math.min(range.max, geo.top);
  const onHandleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    grab.current = { y: e.clientY, value: geo.budget };
    setDragSide(chipRight);
    setDrag(geo.budget);
  };
  const onHandleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag === null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const g = grab.current;
    setDrag(Math.min(dragMax, Math.max(range.min, g.value + ((g.y - e.clientY) / plotH) * geo.top)));
  };
  const onHandleUp = (e: PointerEvent<HTMLDivElement>) => {
    if (drag === null) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    // The line settles from where the hand left it (only a changed value starts a spring; otherwise it simply lands).
    if (drawnRef.current && snapBudget(drag, range.min, range.max, range.step) !== committed) drawnRef.current = { ...drawnRef.current, budget: drag };
    setDragSide(null);
    setDrag(null);
    commit(drag);
  };
  const onHandleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowUp: committed + range.step, ArrowRight: committed + range.step, ArrowDown: committed - range.step, ArrowLeft: committed - range.step, PageUp: committed + range.step * 5, PageDown: committed - range.step * 5, Home: range.min, End: range.max };
    if (!(e.key in moves)) return;
    e.preventDefault();
    commit(moves[e.key]!);
  };

  const pickMetric = (id: string) => {
    if (metricProp === undefined) setOwnMetric(id);
    onMetricChange?.(id);
    setInspect(null);
    const m = metrics.find((x) => x.id === id);
    if (!m) return;
    const r = budgetRange(m);
    const b = snapBudget(budgetsProp?.[m.id] ?? ownBudgets[m.id] ?? m.budget, r.min, r.max, r.step);
    const nf = forecastOf(m.readings, days, b);
    const mf = m.format ?? compactUnits;
    setAnnounce(`${m.label}. ${m.format ? mf(nf.used) : `${mf(nf.used)} ${m.unit}`} used of ${mf(b)}. ${nf.cross ? (nf.cross.past ? `Over budget since ${dayLabel(period.start, nf.cross.day, true)}.` : `Budget reached around ${dayLabel(period.start, nf.cross.day, true)}.`) : "Within budget at the current pace."}`);
  };
  const toggleAlert = (at: number, on: boolean) => {
    setOwnAlerts((a) => ({ ...a, [metric.id]: { ...a[metric.id], [String(at)]: on } }));
    onAlertChange?.(metric.id, at, on);
    setAnnounce(`Notification at ${Math.round(at * 100)} percent ${on ? "on" : "off"}.`);
  };
  const alertStatus = (at: number) => {
    const r = reachedDay(metric.readings.slice(0, f.today + 1), live, at);
    if (r !== null) return { text: `hit ${dayLabel(period.start, r)}`, day: r, past: true };
    const e = expectedDay(f, live, at);
    return e !== null ? { text: `due ${dayLabel(period.start, e)}`, day: e, past: false } : { text: "not due", day: null, past: false };
  };

  const kpis = [
    { label: "This period", value: f.used, text: fmt, sub: `${share(f.used)}% of the cap` },
    { label: `Close estimate, ${endDay}`, value: endProj, text: fmt, sub: `range ${fmt(endLo)}\u2013${fmt(endHi)}` },
    cost !== null
      ? { label: "Overage", value: cost, text: money, sub: `${currency}${metric.price!.rate.toFixed(2)} for each ${metric.price!.unitLabel}`, tone: cost > 0.5 }
      : { label: "Left at close", value: Math.max(0, live - endProj), text: fmt, sub: over > 0 ? `${fmt(over)} past the cap` : `of a ${fmt(live)} cap`, tone: over > 0 },
  ];

  const insX = shownDay === null ? 0 : x(shownDay);
  const insY = shownDay === null ? 0 : y(shownDay <= f.today ? (geo.actual[shownDay] ?? 0) : (geo.proj[shownDay - f.today] ?? 0));

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && inspect !== null) {
          e.preventDefault();
          setInspect(null);
          setAnnounce("Day cleared.");
        }
      }}
    >
      <MotionStyle />
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
        {metrics.length > 1 && (
          <div className="-m-1 max-w-[calc(100%+0.5rem)] self-start overflow-x-auto p-1">
            <SegmentedControl aria-label="Metric" size="sm" value={metric.id} onValueChange={pickMetric} options={metrics.map((m) => ({ value: m.id, label: <span className="block max-w-[10rem] truncate">{m.label}</span> }))} className="[&_button]:pointer-coarse:min-h-10" />
          </div>
        )}
      </div>

      <div className="px-4 pt-4 @md:px-5">
        {/* Room for the longest sentence, so the chart below does not move while the budget is dragged. */}
        <div className="min-h-[6.75rem] @min-[480px]:min-h-[4.25rem]">
          <p className="text-[17px] leading-6 font-medium tracking-[-0.01em] @min-[480px]:text-[19px] @min-[480px]:leading-7">
            <SwapText value={headline}>{headline}</SwapText>
          </p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{detail}</p>
        </div>
        <dl className="mt-4 grid grid-cols-3 divide-x divide-border">
          {kpis.map((k, i) => (
            <div key={k.label} className={cn("min-w-0", i === 0 ? "pr-3" : "px-3")}>
              <dt className="text-[12px] leading-4 text-muted-foreground @min-[480px]:text-[12.5px]">{k.label}</dt>
              <dd className="mt-1">
                <span className="sr-only">
                  {k.text(k.value)}. {k.sub}.
                </span>
                <span aria-hidden="true" className={cn("block text-[16px] leading-6 font-medium tabular-nums @min-[480px]:text-[19px]", k.tone && "text-red-700 dark:text-red-400")}>
                  <TickNumber key={metric.id} value={k.value} format={k.text} />
                </span>
                <span aria-hidden="true" className="block min-h-8 text-[12px] leading-4 text-muted-foreground [overflow-wrap:anywhere] @min-[480px]:min-h-0">
                  {k.sub}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div ref={plotRef} className="relative mx-4 mt-5 @md:mx-5" style={{ height: H }}>
        {width > 0 && (
          <>
            <svg aria-hidden="true" width={width} height={H} className="absolute inset-0 block overflow-visible">
              <defs>
                <clipPath id={clipId}>
                  <rect x={0} y={-20} width={width} height={Math.max(0, budgetY + 20)} />
                </clipPath>
              </defs>
              <rect x={x(f.today)} y={topPx} width={Math.max(0, x(last) - x(f.today))} height={plotH} fill="currentColor" fillOpacity={0.03} />
              {ticks.map((t) => {
                const ty = topPx + (1 - t / (geo.top || 1)) * plotH;
                return (
                  <g key={t} style={{ opacity: ty < topPx - 2 ? 0 : 1 }}>
                    <line x1={padL} x2={width - padR} y1={ty} y2={ty} stroke="currentColor" strokeOpacity={t === 0 ? 0.2 : 0.08} />
                    <text x={padL - 8} y={ty} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                      {t === 0 ? "0" : fmt(t)}
                    </text>
                  </g>
                );
              })}
              {xTicks.map((k) => (crossX !== null && Math.abs(x(k) - crossX) < 58 ? null : (
                <text key={k} x={x(k)} y={topPx + plotH + 18} textAnchor={k === 0 ? "start" : k === last ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
                  {dayLabel(period.start, k)}
                </text>
              )))}
              <line x1={x(f.today)} x2={x(f.today)} y1={topPx - 6} y2={topPx + plotH} stroke="currentColor" strokeOpacity={0.3} />
              <text x={x(f.today)} y={topPx - 11} textAnchor={x(f.today) > width - 30 ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
                Now
              </text>
              {/* Cone, forecast and actual; the parts above the budget are drawn again in the destructive colour. */}
              <path d={band} fill="currentColor" fillOpacity={0.08} />
              <path d={band} fill={OVER} fillOpacity={0.14} clipPath={`url(#${clipId})`} />
              <path d={linePath(projPts)} fill="none" stroke={INK} strokeWidth={1.75} strokeDasharray="4 3" />
              <path d={linePath(projPts)} fill="none" stroke={OVER} strokeWidth={1.75} strokeDasharray="4 3" clipPath={`url(#${clipId})`} />
              <path d={linePath(actualPts)} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              <path d={linePath(actualPts)} fill="none" stroke={OVER} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" clipPath={`url(#${clipId})`} />
              <circle cx={x(f.today)} cy={y(geo.actual[f.today] ?? 0)} r={3} fill={INK} stroke={CHART_SURFACE} strokeWidth={1.5} />
              {/* Budget line */}
              <line x1={padL} x2={width - padR} y1={budgetY} y2={budgetY} stroke={INK} strokeWidth={1.25} />
              {/* Alert markers below 100% */}
              {alerts
                .filter((a) => a.on && a.at < 1)
                .map((a) => {
                  const s = alertStatus(a.at);
                  if (s.day === null) return null;
                  const ax = x(s.day);
                  const ay = y(s.past ? (geo.actual[s.day] ?? 0) : (geo.proj[s.day - f.today] ?? 0));
                  return (
                    <g key={a.at}>
                      <line x1={ax} x2={ax} y1={ay - 7} y2={ay + 7} stroke={INK} strokeWidth={1.5} strokeDasharray={s.past ? undefined : "2 2"} />
                      <text x={ax + 6} y={ay + 15} textAnchor="start" stroke={CHART_SURFACE} strokeWidth={3} paintOrder="stroke" className="fill-muted-foreground text-[11px] tabular-nums">
                        {Math.round(a.at * 100)}%
                      </text>
                    </g>
                  );
                })}
              {/* The crossing */}
              {cross && crossX !== null && (
                <g>
                  <line x1={crossX} x2={crossX} y1={budgetY} y2={topPx + plotH} stroke={OVER} strokeDasharray="2 3" />
                  <circle cx={crossX} cy={budgetY} r={4.5} fill={CHART_SURFACE} stroke={OVER} strokeWidth={2} />
                  <text x={crossX - 44 < padL + 124 ? crossX + 8 : crossX - 7} y={budgetY - 9} textAnchor={crossX - 44 < padL + 124 ? "start" : "end"} stroke={CHART_SURFACE} strokeWidth={3} paintOrder="stroke" className="fill-muted-foreground text-[11px] tabular-nums">
                    100%
                  </text>
                </g>
              )}
              {/* Inspected day */}
              {shownDay !== null && (
                <g className={instant ? "" : "transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"} style={{ transform: `translateX(${insX}px)` }}>
                  <line x1={0} x2={0} y1={topPx} y2={topPx + plotH} stroke="currentColor" strokeOpacity={0.35} />
                </g>
              )}
              {shownDay !== null && <circle cx={insX} cy={insY} r={3.5} fill={shownDay <= f.today ? INK : CHART_SURFACE} stroke={INK} strokeWidth={1.5} />}
            </svg>

            {cross && crossX !== null && (
              <span aria-hidden="true" className="absolute rounded-full border border-red-600/40 bg-card px-1.5 text-[11px] leading-4.5 whitespace-nowrap text-red-700 tabular-nums dark:border-red-400/40 dark:text-red-400" style={{ left: Math.min(width - 4, Math.max(4, crossX)), top: topPx + plotH + 9, transform: crossX > width - 34 ? "translateX(-100%)" : crossX < 34 ? "none" : "translateX(-50%)" }}>
                {dayLabel(period.start, cross.day)}
              </span>
            )}

            {/* Plot: hover, touch and arrow keys inspect a day. */}
            <div
              role="slider"
              tabIndex={0}
              aria-label={`${metric.label} by day. Arrow keys move one day, Page Up and Page Down a week.`}
              aria-valuemin={0}
              aria-valuemax={last}
              aria-valuenow={shownDay ?? f.today}
              aria-valuetext={describeDay(shownDay ?? f.today)}
              onKeyDown={onPlotKey}
              onBlur={() => setInspect(null)}
              onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && setInspect(fromPointer(e))}
              onPointerDown={(e) => e.pointerType !== "mouse" && setInspect(fromPointer(e))}
              onPointerLeave={(e) => e.pointerType === "mouse" && setInspect(null)}
              className={cn("absolute touch-pan-y rounded-md", PLOT_FOCUS)}
              style={{ left: padL, top: topPx, width: plotW, height: plotH }}
            />

            {/* Budget handle */}
            <div
              role="slider"
              tabIndex={0}
              aria-label={`${metric.label} budget cap`}
              aria-valuemin={range.min}
              aria-valuemax={range.max}
              aria-valuenow={drag === null ? committed : snapBudget(drag, range.min, range.max, range.step)}
              aria-valuetext={`${say(drag === null ? committed : snapBudget(drag, range.min, range.max, range.step))}`}
              onPointerDown={onHandleDown}
              onPointerMove={onHandleMove}
              onPointerUp={onHandleUp}
              onPointerCancel={onHandleUp}
              onKeyDown={onHandleKey}
              className={cn(
                "absolute flex h-6.5 cursor-ns-resize touch-none items-center gap-1.5 rounded-full border border-border bg-card pr-2.5 pl-2 text-[12px] whitespace-nowrap shadow-[0_1px_2px_rgb(0_0_0/0.06)] select-none pointer-coarse:h-8",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
                drag !== null && "border-foreground/40",
              )}
              style={chipRight ? { right: padR + 8, top: budgetY, transform: "translateY(-50%)" } : { left: padL + 8, top: budgetY, transform: "translateY(-50%)" }}
            >
              <Grip />
              <span className="text-muted-foreground">Cap</span>
              <span className="font-medium tabular-nums">{fmt(drag ?? committed)}</span>
            </div>

            <ChartTooltip anchor={shownDay === null ? null : { x: insX, y: insY }} bounds={{ width, height: H }} instant={instant}>
              {shownDay !== null && (
                <>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-medium">{dayLabel(period.start, shownDay)}</span>
                    <span className="text-muted-foreground">{shownDay <= f.today ? "Recorded" : "Projected"}</span>
                  </div>
                  <div className="mt-0.5 text-[15px] font-medium">{fmt(valueAt(shownDay))}</div>
                  <div className="text-muted-foreground">
                    {shownDay > f.today ? `${fmt(f.lo[shownDay - f.today] ?? 0)}\u2013${fmt(f.hi[shownDay - f.today] ?? 0)}, ` : ""}
                    {share(valueAt(shownDay))}% of the cap
                  </div>
                </>
              )}
            </ChartTooltip>
          </>
        )}
      </div>

      <div className="mx-4 mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-4 @md:mx-5">
        <span className="mr-1 text-[13px] text-muted-foreground">Notify me at</span>
        {alerts.map((a) => {
          const s = alertStatus(a.at);
          return (
            <button
              key={a.at}
              type="button"
              aria-pressed={a.on}
              aria-label={`Notify at ${Math.round(a.at * 100)} percent of the cap, ${s.text}`}
              onClick={() => toggleAlert(a.at, !a.on)}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] transition-[background-color,border-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] motion-reduce:transition-none pointer-coarse:h-10",
                a.on ? "border-foreground/25 bg-muted" : "border-border [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/60",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
              )}
            >
              {a.on && <Check />}
              <span className="font-medium tabular-nums">{Math.round(a.at * 100)}%</span>
              <span className="text-muted-foreground">{s.text}</span>
            </button>
          );
        })}
      </div>
      <div aria-hidden="true" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 pt-3 pb-4 text-[12px] text-muted-foreground @md:px-5 @md:pb-5">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-foreground" />
          Recorded
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-foreground" />
          Projection
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-[3px] bg-foreground/10" />
          80% band
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-destructive" />
          Above budget
        </span>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <ChartDataTable
        caption={`${metric.label} by day, budget ${say(committed)}`}
        head={["Day", "Usage", "Source", "Share of the cap"]}
        rows={Array.from({ length: days }, (_, k) => ({ key: String(k), cells: [dayLabel(period.start, k, true), fmt(valueAt(k)), k <= f.today ? "Recorded" : "Projected", `${share(valueAt(k))}%`] }))}
      />
    </section>
  );
}

export default UsageForecast;
