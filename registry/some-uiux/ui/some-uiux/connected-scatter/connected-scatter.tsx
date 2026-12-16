"use client";
/** @registry name="connected-scatter" type="block" title="Connected Scatter" description="Two measures over time on one plot: each month is a point joined to the next by a smooth path with direction arrows, a dashed target ratio line splits the plot with the healthy side shaded, the path draws itself in on first view, a head marks the selected month and a scrubber or Play moves it along the real curve, and a series switch morphs every point to another channel. Keyboard slider, hover readings, a live readout, a hidden table and reduced-motion still states." */

/*
 * Connected Scatter. Points are interpolated in data space during a series morph and mapped to pixels, then traced as
 * Catmull-Rom Béziers sampled 24 times a segment; the head at a fractional month index is a lookup into those samples,
 * so it always rides the curve, never the chord. The head index is a spring: a press on the scrubber glides it to the
 * pointer, a drag tracks it exactly, and letting go eases it onto the closest month with no overshoot. Playback moves
 * it a month at a steady rate from requestAnimationFrame. On first view it travels every month while the trail draws
 * in behind it; dots, arrows and labels fade in when it lands. Reduced motion: the finished path at once, the head
 * jumps month to month, playback steps, and series swap without a morph.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";
import { SERIES_COLORS } from "../chart/chart-utils";
import { ChartDataTable, ChartTooltip, MORPH_SPRING, playSpring, useSeen, useWidth } from "../chart/chart-parts";
import { SAMPLES, axisTicks, lerpPts, sampleAt, sampleCurve, subPath, type ScatterAxis, type ScatterSeries, type XY } from "./connected-scatter-utils";

export type { ScatterAxis, ScatterNote, ScatterPoint, ScatterSeries } from "./connected-scatter-utils";

export interface ConnectedScatterProps {
  /** Series to switch between, each with the same number of points in time order. */
  series: ScatterSeries[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  xAxis: ScatterAxis;
  yAxis: ScatterAxis;
  /** Slope of the target line y = ratio times x; the side above it is shaded as healthy. Default 3. */
  targetRatio?: number;
  /** Values in the readout, tooltip, ticks and table. Default: whole dollars. */
  formatValue?: (v: number) => string;
  /** Short tick labels. Default: formatValue. */
  formatTick?: (v: number) => string;
  /** What one point is, in the readout, the scrubber's name and the table: "Month", "Week". Default "Month". */
  periodLabel?: string;
  title?: ReactNode;
  description?: ReactNode;
  /** Reports the index once the head comes to rest (after a drag, an arrow key, a tap, a pause or the end of playback), never mid-glide. */
  onMonthChange?: (index: number) => void;
  className?: string;
}

const INK = SERIES_COLORS[0]!;
const ZONE = SERIES_COLORS[2]!;
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const ratioText = (y: number, x: number) => (x > 0 ? `${(y / x).toFixed(2)}\u00d7` : "\u2013");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring/70";
/** Months per second while playing. */
const RATE = 2.4;

/** Two measures over time as a connected scatterplot with a target line, a head on the curve, a scrubber and a series morph. */
export function ConnectedScatter({
  series,
  value,
  defaultValue,
  onValueChange,
  xAxis,
  yAxis,
  targetRatio = 3,
  formatValue = usd,
  formatTick,
  periodLabel = "Month",
  title = "CAC and LTV by channel",
  description,
  onMonthChange,
  className,
}: ConnectedScatterProps) {
  const uid = useId();
  const tick = formatTick ?? formatValue;
  const [own, setOwn] = useState(defaultValue ?? series[0]?.id ?? "");
  const current = series.find((s) => s.id === (value ?? own)) ?? series[0];
  const n = current?.points.length ?? 0;
  const last = Math.max(0, n - 1);

  // Morph: points glide in data space from what is drawn to the new series.
  const target = useMemo(() => current?.points.map((p) => ({ x: p.x, y: p.y })) ?? [], [current]);
  const [drawnPts, setDrawnPts] = useState<XY[]>(target);
  const drawnRef = useRef<XY[]>(target);
  useEffect(() => {
    const from = drawnRef.current;
    if (from === target) return;
    if (from.length !== target.length) {
      // A series of another length cannot morph: it is drawn as it is (see `pts`).
      drawnRef.current = target;
      return;
    }
    return playSpring((t) => {
      drawnRef.current = t >= 1 ? target : lerpPts(from, target, t);
      setDrawnPts(drawnRef.current);
    });
  }, [target]);
  const pts = drawnPts.length === target.length ? drawnPts : target;

  const root = useRef<HTMLElement>(null);
  const [stage, width] = useWidth<HTMLDivElement>();
  const plotH = width >= 720 ? 380 : width >= 480 ? 330 : 300;
  const L = width < 480 ? 50 : 60;
  const R = 16;
  const T = 30;
  const B = 44;
  const pw = Math.max(1, width - L - R);
  const ph = plotH - T - B;
  const narrow = pw < 480;
  const sx = (v: number) => L + ((v - xAxis.min) / (xAxis.max - xAxis.min)) * pw;
  const sy = (v: number) => T + (1 - (v - yAxis.min) / (yAxis.max - yAxis.min)) * ph;
  const px = pts.map((p) => ({ x: sx(p.x), y: sy(p.y) }));
  const samples = sampleCurve(px);

  const [announce, setAnnounce] = useState("");

  // The head: a fractional month index on a spring.
  const [u, setU] = useState(0);
  const uRef = useRef(0);
  const spring = useRef<SpringHandle | null>(null);
  const settleCb = useRef<(() => void) | null>(null);
  const [settled, setSettled] = useState(0);
  const settleOn = (i: number) => {
    setSettled(i);
    onMonthChange?.(i);
  };
  const glide = (to: number, then?: () => void) => {
    if (!spring.current) {
      spring.current = createSpring(uRef.current, {
        // In month units, a hundredth of a month is already still: settle (and report the month) as soon as it looks done.
        config: { ...MORPH_SPRING, rest: 0.01 },
        onUpdate: (v) => {
          uRef.current = v;
          setU(v);
        },
        onRest: () => {
          const cb = settleCb.current;
          settleCb.current = null;
          cb?.();
        },
      });
    }
    if (!spring.current.running) spring.current.jump(uRef.current);
    settleCb.current = then ?? null;
    spring.current.set(to);
  };
  const place = (v: number) => {
    spring.current?.stop();
    settleCb.current = null;
    uRef.current = v;
    setU(v);
  };
  useEffect(() => () => spring.current?.stop(), []);

  // First view: the head travels every month while the trail draws in; the rest fades in when it lands.
  const seen = useSeen(root, 0.35);
  const [intro, setIntro] = useState<"waiting" | "done">("waiting");
  useEffect(() => {
    if (!seen || intro !== "waiting" || n < 2) return;
    if (prefersReducedMotion()) {
      uRef.current = last;
      const f = requestAnimationFrame(() => {
        setU(last);
        setIntro("done");
        setSettled(last);
      });
      return () => cancelAnimationFrame(f);
    }
    let raf = 0;
    const t0 = performance.now();
    const ms = Math.min(2400, 120 * last + 400);
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      uRef.current = e * last;
      setU(uRef.current);
      if (k < 1) raf = requestAnimationFrame(step);
      else {
        setIntro("done");
        setSettled(last);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, intro, n, last]);
  const landed = intro === "done";
  // Any input during the first-view travel ends it where the head is, so the reader's move wins.
  const takeOver = () => {
    if (intro !== "done") setIntro("done");
  };

  // Playback: a steady rate from the head; at the end it replays from the first month.
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const reduced = prefersReducedMotion();
    let raf = 0;
    let lastT = performance.now();
    let acc = 0;
    const tickFn = (now: number) => {
      // Capped, so a frame after a hidden tab or a long pause moves one frame's worth, not the whole way.
      const dt = Math.min(64, now - lastT) / 1000;
      lastT = now;
      let next: number;
      if (reduced) {
        acc += dt;
        next = acc >= 1 / RATE ? Math.min(last, Math.floor(uRef.current) + 1) : uRef.current;
        if (acc >= 1 / RATE) acc = 0;
      } else next = Math.min(last, uRef.current + dt * RATE);
      uRef.current = next;
      setU(next);
      if (next >= last) {
        setPlaying(false);
        settleOn(last);
        setAnnounce(`Stopped at ${current?.points[last]?.label}.`);
        return;
      }
      raf = requestAnimationFrame(tickFn);
    };
    raf = requestAnimationFrame(tickFn);
    return () => cancelAnimationFrame(raf);
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  // Leaving the screen while playing pauses.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.every((e) => !e.isIntersecting)) setPlaying(false);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const togglePlay = () => {
    takeOver();
    if (playing) {
      setPlaying(false);
      const i = Math.round(uRef.current);
      glide(i, () => settleOn(i));
      setAnnounce(`Paused at ${current?.points[i]?.label}.`);
      return;
    }
    if (uRef.current >= last - 1e-3) {
      glide(0, () => setPlaying(true));
    } else {
      spring.current?.stop();
      setPlaying(true);
    }
  };

  const describe = (i: number, s = current) => {
    const p = s?.points[i];
    if (!p) return "";
    const above = p.y >= targetRatio * p.x;
    return `${p.label}: ${xAxis.name} ${formatValue(p.x)}, ${yAxis.name} ${formatValue(p.y)}, ratio ${ratioText(p.y, p.x)}, ${above ? "above" : "below"} the ${targetRatio}\u00d7 target`;
  };
  const settledIdx = clamp(Math.round(settled), 0, last);
  useEffect(() => {
    if (landed) setAnnounce(describe(settledIdx));
  }, [settledIdx, landed]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickSeries = (id: string) => {
    if (value === undefined) setOwn(id);
    onValueChange?.(id);
    const s = series.find((x) => x.id === id);
    if (s) setAnnounce(`${s.name}. ${describe(settledIdx, s)}.`);
  };

  // The scrubber.
  const slider = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const indexAtX = (clientX: number) => {
    const r = slider.current?.getBoundingClientRect();
    if (!r) return uRef.current;
    return clamp((clientX - r.left) / Math.max(1, r.width), 0, 1) * last;
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || n < 2) return;
    takeOver();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    slider.current?.focus({ preventScroll: true });
    dragging.current = true;
    setPlaying(false);
    glide(indexAtX(e.clientX));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) place(indexAtX(e.clientX));
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    const i = Math.round(uRef.current);
    glide(i, () => settleOn(i));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = Math.round(uRef.current);
    const moves: Record<string, number> = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, PageDown: at - 3, PageUp: at + 3, Home: 0, End: last };
    if (!(e.key in moves)) return;
    e.preventDefault();
    takeOver();
    setPlaying(false);
    const i = clamp(moves[e.key]!, 0, last);
    glide(i, () => settleOn(i));
  };

  // Hover readings on the dots; a tap on a touch screen also moves the head there.
  const [hover, setHover] = useState<number | null>(null);
  const nearest = (clientX: number, clientY: number) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return null;
    const x = clientX - r.left;
    const y = clientY - r.top;
    let best = -1;
    let dist = Infinity;
    px.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < dist) [best, dist] = [i, d];
    });
    return dist <= 18 ? best : null;
  };

  const head = n ? sampleAt(samples, u) : { x: 0, y: 0 };
  const hi = clamp(Math.round(u), 0, last);
  // The readout follows the head's month; during a morph its numbers count through the drawn values.
  const shown = pts[hi] ?? { x: 0, y: 0 };
  const above = shown.y >= targetRatio * shown.x;
  const xTicks = axisTicks(xAxis).filter((_, i) => !narrow || i % 2 === 0);
  const yTicks = axisTicks(yAxis);
  // The target line y = r x, clipped to the plot, and the healthy zone above it.
  const tx0 = Math.max(xAxis.min, yAxis.min / targetRatio);
  const tx1 = Math.min(xAxis.max, yAxis.max / targetRatio);
  const lineOk = tx1 > tx0;
  const zone = lineOk ? `M${sx(tx0)},${sy(targetRatio * tx0)}L${sx(tx1)},${sy(targetRatio * tx1)}L${sx(tx1)},${sy(yAxis.max)}L${sx(xAxis.min)},${sy(yAxis.max)}L${sx(xAxis.min)},${sy(Math.max(yAxis.min, targetRatio * xAxis.min))}Z` : "";
  const angle = lineOk ? (Math.atan2(sy(targetRatio * tx1) - sy(targetRatio * tx0), sx(tx1) - sx(tx0)) * 180) / Math.PI : 0;
  const tip = hover !== null && px[hover] ? { x: px[hover]!.x, y: px[hover]!.y } : null;
  const [heldTip, setHeldTip] = useState<number | null>(null);
  if (hover !== null && hover !== heldTip) setHeldTip(hover);
  const tipIdx = hover ?? heldTip;
  const quarters = current?.points.map((p, i) => ({ i, label: p.label })).filter((_, i) => i % 3 === 0) ?? [];
  const empty = !current || n < 2;
  const notes = narrow || !landed ? [] : (current?.notes ?? []);
  const labelled = new Set([0, last, ...notes.map((x) => x.index)]);

  useLayoutEffect(() => {
    if (slider.current) slider.current.setAttribute("aria-valuetext", describe(hi));
  });

  return (
    <section ref={root} aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5 @2xl:flex-row @2xl:items-start @2xl:justify-between">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          <p className="text-[13px] text-muted-foreground">{description ?? (current ? `${yAxis.title} against ${xAxis.title.toLowerCase()}, ${current.points[0]?.label} to ${current.points[last]?.label}` : "")}</p>
        </div>
        {series.length > 1 && <SegmentedControl aria-label="Series" size="sm" value={current?.id} onValueChange={pickSeries} options={series.map((s) => ({ value: s.id, label: s.name }))} className="w-full flex-none @2xl:w-auto [&_button]:pointer-coarse:min-h-10" />}
      </div>

      {empty ? (
        <p className="m-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground @md:m-5">Nothing to plot yet.</p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 px-4 @md:px-5 @min-[720px]:grid-cols-4">
            <div>
              <dt className="text-[12px] text-muted-foreground">{periodLabel}</dt>
              <dd className="text-[15px] leading-6 font-medium">{current?.points[hi]?.label}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted-foreground">{xAxis.name}</dt>
              <dd className="text-[15px] leading-6 font-medium tabular-nums">{formatValue(shown.x)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted-foreground">{yAxis.name}</dt>
              <dd className="text-[15px] leading-6 font-medium tabular-nums">{formatValue(shown.y)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted-foreground">
                {yAxis.name} to {xAxis.name}
              </dt>
              <dd className="flex flex-wrap items-center gap-x-2 text-[15px] leading-6 font-medium tabular-nums">
                {ratioText(shown.y, shown.x)}
                <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] font-normal whitespace-nowrap", above ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                  {above ? "Above" : "Below"} {targetRatio}× target
                </span>
              </dd>
            </div>
          </dl>

          <div
            ref={stage}
            className="relative mx-2 mt-2 touch-pan-y select-none @md:mx-3"
            style={{ height: plotH }}
            onPointerMove={(e) => e.pointerType === "mouse" && setHover(nearest(e.clientX, e.clientY))}
            onPointerLeave={() => setHover(null)}
            onPointerDown={(e) => {
              if (e.pointerType === "mouse") return;
              const i = nearest(e.clientX, e.clientY);
              setHover(i);
              if (i !== null) {
                takeOver();
                setPlaying(false);
                glide(i, () => settleOn(i));
              }
            }}
          >
            {width > 0 && (
              <svg aria-hidden="true" width={width} height={plotH} className="absolute inset-0 block overflow-visible text-foreground">
                <defs>
                  <clipPath id={`${uid}-clip`}>
                    <rect x={L} y={T} width={pw} height={ph} />
                  </clipPath>
                </defs>
                {lineOk && <path d={zone} fill={ZONE} fillOpacity={0.09} clipPath={`url(#${uid}-clip)`} />}
                {yTicks.map((v) => (
                  <g key={`y${v}`}>
                    <line x1={L} x2={L + pw} y1={sy(v)} y2={sy(v)} stroke="currentColor" strokeOpacity={0.07} shapeRendering="crispEdges" />
                    <text x={L - 8} y={sy(v)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                      {tick(v)}
                    </text>
                  </g>
                ))}
                {xTicks.map((v) => (
                  <g key={`x${v}`}>
                    <line x1={sx(v)} x2={sx(v)} y1={T} y2={T + ph} stroke="currentColor" strokeOpacity={0.07} shapeRendering="crispEdges" />
                    <text x={sx(v)} y={T + ph + 16} textAnchor="middle" className="fill-muted-foreground text-[11px] tabular-nums">
                      {tick(v)}
                    </text>
                  </g>
                ))}
                <text x={L + pw} y={T + ph + 36} textAnchor="end" className="fill-muted-foreground text-[11.5px]">
                  {xAxis.title} →
                </text>
                <text x={L - (width < 480 ? 42 : 52)} y={T - 14} textAnchor="start" className="fill-muted-foreground text-[11.5px]">
                  ↑ {yAxis.title}
                </text>
                {lineOk && <line x1={sx(tx0)} y1={sy(targetRatio * tx0)} x2={sx(tx1)} y2={sy(targetRatio * tx1)} stroke={ZONE} strokeWidth={1.25} strokeDasharray="5 4" clipPath={`url(#${uid}-clip)`} />}
                {lineOk && !narrow && (
                  <>
                    <text transform={`translate(${(sx(tx0) + sx(tx1)) / 2},${(sy(targetRatio * tx0) + sy(targetRatio * tx1)) / 2 + 14}) rotate(${angle})`} textAnchor="middle" className="text-[11px]" fill={ZONE}>
                      {yAxis.name} = {targetRatio}× {xAxis.name}
                    </text>
                    <text x={L + 10} y={T + 18} className="text-[11px]" fill={ZONE}>
                      Healthy: above {targetRatio}×
                    </text>
                  </>
                )}
                {/* The future path dotted, the trail solid, a guide to each axis from the head. */}
                <path d={subPath(samples, u, last)} fill="none" stroke="currentColor" strokeOpacity={landed ? 0.32 : 0} strokeWidth={1.5} strokeDasharray="1 4" strokeLinecap="round" className="transition-[stroke-opacity] duration-(--su-dur) motion-reduce:transition-none" />
                <path d={subPath(samples, 0, u)} fill="none" stroke={INK} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
                <line x1={head.x} x2={head.x} y1={head.y} y2={T + ph} stroke={INK} strokeOpacity={0.35} strokeDasharray="2 3" />
                <line x1={L} x2={head.x} y1={head.y} y2={head.y} stroke={INK} strokeOpacity={0.35} strokeDasharray="2 3" />
                {px.slice(0, -1).map((p, i) => {
                  const a = samples[i * SAMPLES + SAMPLES / 2 - 1]!;
                  const b = samples[i * SAMPLES + SAMPLES / 2 + 1]!;
                  const m = samples[i * SAMPLES + SAMPLES / 2]!;
                  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
                  const past = i + 0.5 <= u;
                  return (
                    <path key={`a${i}`} d="M-3,-3.2L1.5,0L-3,3.2" transform={`translate(${m.x.toFixed(1)},${m.y.toFixed(1)}) rotate(${deg.toFixed(1)})`} fill="none" stroke={past ? INK : "currentColor"} strokeOpacity={landed ? (past ? 0.9 : 0.35) : 0} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" className="transition-[stroke-opacity] duration-(--su-dur) motion-reduce:transition-none" />
                  );
                })}
                {px.map((p, i) => (
                  <circle key={`p${i}`} cx={p.x} cy={p.y} r={hover === i ? 4.5 : 3} fill={i <= u + 1e-6 ? INK : "var(--card)"} stroke={i <= u + 1e-6 ? INK : "currentColor"} strokeOpacity={i <= u + 1e-6 ? 1 : 0.45} strokeWidth={1.5} opacity={landed || i <= u ? 1 : 0} />
                ))}
                {landed &&
                  [...labelled].map((i) => {
                    const p = px[i]!;
                    const note = notes.find((x) => x.index === i);
                    const text = note ? note.text : current?.points[i]?.label;
                    // A label goes on its preferred side unless it would run past the plot edge there.
                    const width = (text?.length ?? 0) * 6.4 + 9;
                    const wantLeft = note ? note.side === "left" : p.x > L + pw - 90;
                    const left = wantLeft ? p.x - width >= L : p.x + width > L + pw;
                    return (
                      <text key={`l${i}`} x={p.x + (left ? -9 : 9)} y={p.y - 8} textAnchor={left ? "end" : "start"} className={cn("text-[11.5px] animate-[su-connected-scatter-fade_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none", note ? "fill-foreground" : "fill-muted-foreground")}>
                        {text}
                      </text>
                    );
                  })}
                <circle cx={head.x} cy={head.y} r={11} fill={INK} fillOpacity={0.14} />
                <circle cx={head.x} cy={head.y} r={6} fill={INK} stroke="var(--card)" strokeWidth={2.5} />
              </svg>
            )}
            <ChartTooltip anchor={tip} bounds={{ width, height: plotH }} placement="above">
              <div className="mb-1 font-medium">{tipIdx !== null ? current?.points[tipIdx]?.label : ""}</div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">{xAxis.name}</span>
                <span className="font-medium">{tipIdx !== null ? formatValue(pts[tipIdx]?.x ?? 0) : ""}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">{yAxis.name}</span>
                <span className="font-medium">{tipIdx !== null ? formatValue(pts[tipIdx]?.y ?? 0) : ""}</span>
              </div>
            </ChartTooltip>
          </div>

          <div className="flex flex-col gap-2 px-4 pt-1 pb-4 @md:px-5 @min-[560px]:flex-row @min-[560px]:items-start @min-[560px]:gap-3">
            <Button variant={playing ? "secondary" : "primary"} size="md" onClick={togglePlay} aria-label={playing ? "Pause" : u >= last - 1e-3 ? `Replay from the first ${periodLabel.toLowerCase()}` : `Play through each ${periodLabel.toLowerCase()}`} className="self-start pointer-coarse:min-h-11 @min-[560px]:mt-1.5">
              {playing ? "Pause" : u >= last - 1e-3 ? "Replay" : "Play"}
            </Button>
            <div className="min-w-0 flex-1">
              <div className="relative -mx-2.5 flex h-11 cursor-pointer touch-none items-center overflow-hidden px-2.5" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                <div
                  ref={slider}
                  role="slider"
                  tabIndex={0}
                  aria-label={periodLabel}
                  aria-valuemin={0}
                  aria-valuemax={last}
                  aria-valuenow={hi}
                  onKeyDown={onKey}
                  className={cn("group relative h-1.5 w-full rounded-full bg-muted", FOCUS, "focus-visible:ring-offset-4 focus-visible:ring-offset-card")}
                >
                  <div className="absolute inset-0 origin-left rounded-full" style={{ background: INK, transform: `scaleX(${last ? u / last : 0})` }} />
                  {current?.points.map((_, i) => (
                    <span key={i} aria-hidden="true" className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/30" style={{ left: `${(i / Math.max(1, last)) * 100}%` }} />
                  ))}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${last ? (u / last) * 100 : 0}%)` }}>
                    <span className="absolute top-1/2 left-0 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-card shadow-sm transition-[scale,background-color] duration-(--su-dur-fast) group-focus-visible:scale-125 group-focus-visible:bg-[color-mix(in_oklab,var(--primary)_20%,var(--card))]" style={{ borderColor: INK }} />
                  </div>
                </div>
              </div>
              <div aria-hidden="true" className="relative hidden h-4 text-[11px] text-muted-foreground @min-[560px]:block">
                {quarters.map((q) => (
                  <span key={q.i} className={cn("absolute top-0 whitespace-nowrap", q.i === 0 ? "" : q.i === last ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${(q.i / Math.max(1, last)) * 100}%` }}>
                    {q.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {!empty && (
        <ChartDataTable
          caption={`${current?.name}: ${yAxis.title} and ${xAxis.title.toLowerCase()} by ${periodLabel.toLowerCase()}`}
          head={[periodLabel, xAxis.name, yAxis.name, "Ratio"]}
          rows={current!.points.map((p, i) => ({ key: String(i), cells: [p.label, formatValue(p.x), formatValue(p.y), ratioText(p.y, p.x)] }))}
        />
      )}
    </section>
  );
}

export default ConnectedScatter;
