"use client";
/** @registry name="line-replay" type="block" title="Line Replay" description="A line chart you play like a recording: the line draws through the day behind a playhead, the value rides the tip, a clock follows the axis, and key moments are marked as the playhead passes them, with a callout above the plot and the matching row lighting up and revealing what followed. A scrubber with a tick per moment, a speed switch, a readout (clock, value, ratio against a reference line, highest so far) and a list of moments to jump to. Keyboard slider, polite announcements, reduced motion keeps playback but drops the glides." */

/*
 * Line Replay. The position on the replay clock lives in a ref, not in React state. One paint function writes
 * everything that follows it straight to the DOM: the line and area paths (built from point positions computed once
 * per size), the playhead, the tip dot and its value label, the axis clock, the scrubber, the readout, and the slider's
 * value while paused. Playback advances the position from requestAnimationFrame; jumps and the rewind before a replay
 * glide it on a critically damped spring, so the line retracts or extends and a new jump mid-glide turns from where it
 * is. React renders only when a moment is reached or its effect window has played, when playback starts or stops, and
 * on resize. Playback pauses when the chart leaves the screen. Reduced motion: glides, markers and callouts are instant,
 * playback still runs (the viewer starts it) and autoplay is off.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";
import { SERIES_COLORS, niceTicks } from "../chart/chart-utils";
import { MORPH_SPRING, useWidth } from "../chart/chart-parts";
import { fieldAt, formatClock, formatCount, formatHour, indexAt, momentEffect, runningPeaks, type ReplayMoment, type ReplayMomentKind, type ReplayPoint } from "./line-replay-utils";

export type { ReplayMoment, ReplayMomentKind, ReplayPoint } from "./line-replay-utils";
export { formatClock, formatCount, formatHour } from "./line-replay-utils";

export type ReplaySpeed = 0.5 | 1 | 2 | 4;

export interface LineReplayProps {
  data: ReplayPoint[];
  moments?: ReplayMoment[];
  title?: ReactNode;
  description?: ReactNode;
  /** Legend name of the replayed line. */
  seriesLabel?: string;
  /** Legend name of the comparison line, shown next to the ratio readout. */
  baselineLabel?: string;
  /** What the value is called, in the readout and in the slider's spoken value: "Visitors". */
  valueLabel?: string;
  formatTime?: (minutes: number) => string;
  formatTick?: (minutes: number) => string;
  formatValue?: (value: number) => string;
  /** Seconds a full replay takes at 1x. Default 16. */
  duration?: number;
  defaultSpeed?: ReplaySpeed;
  /** Start position before anyone presses Play. "end" draws the full day, and the button then rewinds and plays. Default "end". */
  defaultPosition?: "start" | "end";
  /** Play from the start the first time the chart is 40% in view. Off with reduced motion. */
  autoPlay?: boolean;
  /** Fires when the replay runs past a moment while playing; dragging and jumping never fire it. */
  onMomentReached?: (moment: ReplayMoment) => void;
  className?: string;
}

const INK = SERIES_COLORS[0]!;
const WARN = "text-amber-700 dark:text-amber-400";
const LANE = 56;
const AXIS = 30;
const LEFT = 46;
const RIGHT = 14;
const CALLOUT = 248;
const SPEEDS = ["0.5", "1", "2", "4"].map((v) => ({ value: v, label: `${v}\u00d7` }));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring/70";

const glyph = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-3.5 flex-none" } as const;
const KIND_ICON: Record<ReplayMomentKind, ReactNode> = {
  launch: (
    <svg {...glyph}>
      <path d="M8 13.5V3M3.5 7.5 8 3l4.5 4.5" />
    </svg>
  ),
  press: (
    <svg {...glyph}>
      <path d="M3 3.5h8v9H4.5A1.5 1.5 0 0 1 3 11zM11 6h2v5.5a1 1 0 0 1-2 0M5.5 6h3M5.5 8.5h3" />
    </svg>
  ),
  email: (
    <svg {...glyph}>
      <path d="M2.5 4h11v8h-11zM2.5 4.5 8 8.75l5.5-4.25" />
    </svg>
  ),
  incident: (
    <svg {...glyph}>
      <path d="M8 2.5 14 13H2zM8 6.5v3M8 11.25v.01" />
    </svg>
  ),
  milestone: (
    <svg {...glyph}>
      <path d="M4 14V2.5M4 3h7.5l-1.75 2.75L11.5 8.5H4" />
    </svg>
  ),
};

/** A line chart played like a recording, with a playhead, a scrubber, a speed switch and key moments. */
export function LineReplay({
  data,
  moments = [],
  title = "Day replay",
  description,
  seriesLabel = "Today",
  baselineLabel = "Typical day",
  valueLabel = "Visitors",
  formatTime = formatClock,
  formatTick = formatHour,
  formatValue = formatCount,
  duration = 16,
  defaultSpeed = 1,
  defaultPosition = "end",
  autoPlay = false,
  onMomentReached,
  className,
}: LineReplayProps) {
  const uid = useId();
  const t0 = data[0]?.time ?? 0;
  const t1 = data[data.length - 1]?.time ?? 1;
  const span = Math.max(1e-6, t1 - t0);
  const hasBaseline = data.length > 0 && data.every((p) => p.baseline !== undefined);
  const sorted = useMemo(() => [...moments].sort((a, b) => a.time - b.time), [moments]);
  const effects = useMemo(() => new Map(sorted.map((m) => [m.id, momentEffect(data, m)])), [sorted, data]);
  const peaks = useMemo(() => runningPeaks(data), [data]);

  const root = useRef<HTMLElement>(null);
  const [stage, width] = useWidth<HTMLDivElement>();
  const narrow = width > 0 && width < 520;
  const plotH = narrow ? 230 : 290;
  const yTicks = useMemo(() => niceTicks(0, Math.max(1, ...data.map((p) => Math.max(p.value, p.baseline ?? 0))), 4), [data]);
  const yMax = yTicks[yTicks.length - 1] ?? 1;
  const geo = useMemo(() => {
    const w = width;
    const x = (t: number) => LEFT + ((t - t0) / span) * Math.max(1, w - LEFT - RIGHT);
    const y = (v: number) => LANE + (1 - v / yMax) * plotH;
    return { w, x, y, base: LANE + plotH, xs: data.map((p) => x(p.time)), ys: data.map((p) => y(p.value)) };
  }, [width, t0, span, yMax, plotH, data]);
  // The smallest round step (in minutes) that keeps the axis to about eight labels, four on narrow plots.
  const xStep = [5, 10, 15, 30, 60, 120, 180, 360, 720].find((s) => span / s <= (narrow || width < 640 ? 4 : 8)) ?? 1440;
  const xTicks = useMemo(() => {
    const out: number[] = [];
    for (let t = Math.ceil(t0 / xStep) * xStep; t <= t1 + 1e-6; t += xStep) out.push(t);
    return out;
  }, [t0, t1, xStep]);

  // DOM written every frame.
  const pos = useRef(defaultPosition === "end" ? t1 : t0);
  const lineEl = useRef<SVGPathElement>(null);
  const areaEl = useRef<SVGPathElement>(null);
  const headEl = useRef<SVGGElement>(null);
  const tipEl = useRef<SVGCircleElement>(null);
  const tipLabel = useRef<HTMLDivElement>(null);
  const clockEl = useRef<HTMLDivElement>(null);
  const tickEls = useRef<(HTMLSpanElement | null)[]>([]);
  const thumbEl = useRef<HTMLDivElement>(null);
  const fillEl = useRef<HTMLDivElement>(null);
  const sliderEl = useRef<HTMLDivElement>(null);
  const readTime = useRef<HTMLElement>(null);
  const readValue = useRef<HTMLElement>(null);
  const readRatio = useRef<HTMLElement>(null);
  const readPeak = useRef<HTMLElement>(null);
  const playingRef = useRef(false);

  // Rendered state derived from the position, set only when it changes: which moments are reached (1) or played
  // through their effect window (2), and whether the playhead rests at the end.
  const [reachedKey, setReachedKey] = useState("");
  const keyRef = useRef("");
  const [atEnd, setAtEnd] = useState(defaultPosition === "end");
  const atEndRef = useRef(atEnd);
  const text = (el: HTMLElement | null, s: string) => {
    if (el && el.textContent !== s) el.textContent = s;
  };

  const paint = (p: number) => {
    const g = geo;
    if (!data.length) return;
    const k = indexAt(data, p);
    const v = fieldAt(data, p, "value") ?? 0;
    const frac = (p - t0) / span;
    if (g.w > 0) {
      const tx = g.x(p);
      const ty = g.y(v);
      let d = `M${g.xs[0]!.toFixed(1)},${g.ys[0]!.toFixed(1)}`;
      for (let i = 1; i <= k; i++) d += `L${g.xs[i]!.toFixed(1)},${g.ys[i]!.toFixed(1)}`;
      d += `L${tx.toFixed(1)},${ty.toFixed(1)}`;
      lineEl.current?.setAttribute("d", d);
      areaEl.current?.setAttribute("d", `${d}L${tx.toFixed(1)},${g.base}L${g.xs[0]!.toFixed(1)},${g.base}Z`);
      if (headEl.current) headEl.current.style.transform = `translateX(${tx.toFixed(1)}px)`;
      if (tipEl.current) tipEl.current.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
      const label = tipLabel.current;
      if (label) {
        text(label.firstElementChild as HTMLElement, formatValue(v));
        const lw = label.offsetWidth;
        const lx = clamp(tx - lw / 2, LEFT, g.w - RIGHT - lw);
        const ly = ty - 34 < LANE - 4 ? ty + 12 : ty - 34;
        label.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
      }
      const clock = clockEl.current;
      if (clock) {
        text(clock.firstElementChild as HTMLElement, formatTime(p));
        const cw = clock.offsetWidth;
        const cx = clamp(tx - cw / 2, 0, g.w - cw);
        clock.style.transform = `translateX(${cx.toFixed(1)}px)`;
        // An axis label steps aside while the clock (where it is drawn, after clamping) would touch it.
        xTicks.forEach((t, i) => {
          const el = tickEls.current[i];
          if (!el) return;
          const half = el.offsetWidth / 2;
          const x = g.x(t);
          el.style.opacity = x + half > cx - 6 && x - half < cx + cw + 6 ? "0" : "1";
        });
      }
    }
    if (fillEl.current) fillEl.current.style.transform = `scaleX(${frac.toFixed(4)})`;
    if (thumbEl.current) thumbEl.current.style.transform = `translateX(${(frac * 100).toFixed(3)}%)`;
    text(readTime.current, formatTime(p));
    text(readValue.current, formatValue(v));
    const bl = fieldAt(data, p, "baseline");
    text(readRatio.current, bl ? `${(v / bl).toFixed(1)}\u00d7` : "\u2013");
    let pk = data[peaks[k]!]!;
    if (v > pk.value) pk = { time: p, value: v };
    text(readPeak.current, `${formatValue(pk.value)} at ${formatTime(pk.time)}`);
    if (!playingRef.current && sliderEl.current) {
      sliderEl.current.setAttribute("aria-valuenow", String(Math.round(p)));
      sliderEl.current.setAttribute("aria-valuetext", `${formatTime(p)}, ${formatValue(v)} ${valueLabel.toLowerCase()}`);
    }
    const key = sorted.map((m) => (p >= m.time - 1e-6 ? (p >= effects.get(m.id)!.until - 1e-6 ? "2" : "1") : "0")).join("");
    if (key !== keyRef.current) {
      keyRef.current = key;
      setReachedKey(key);
    }
    const end = p >= t1 - 1e-6;
    if (end !== atEndRef.current) {
      atEndRef.current = end;
      setAtEnd(end);
    }
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
    paint(pos.current);
  });

  const [announce, setAnnounce] = useState("");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<ReplaySpeed>(defaultSpeed);
  const speedRef = useRef(speed);
  useLayoutEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Jumps and the rewind before a replay glide the position on one spring.
  const spring = useRef<SpringHandle | null>(null);
  const afterGlide = useRef<(() => void) | null>(null);
  const glideTo = (target: number, then?: () => void) => {
    if (!spring.current) {
      spring.current = createSpring(pos.current, {
        config: MORPH_SPRING,
        onUpdate: (v) => {
          pos.current = v;
          paintRef.current(v);
        },
        onRest: () => {
          const next = afterGlide.current;
          afterGlide.current = null;
          next?.();
        },
      });
    }
    if (!spring.current.running) spring.current.jump(pos.current);
    afterGlide.current = then ?? null;
    spring.current.set(target);
  };
  const stopGlide = () => {
    afterGlide.current = null;
    spring.current?.stop();
  };
  useEffect(() => () => spring.current?.stop(), []);

  // Playback: the position advances from requestAnimationFrame; passing a moment reports and announces it.
  useEffect(() => {
    playingRef.current = playing;
    if (!playing) {
      paintRef.current(pos.current);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const prev = pos.current;
      // Capped, so returning from a hidden tab moves one frame's worth instead of jumping to the end.
      const next = Math.min(t1, prev + (Math.min(64, now - last) / 1000) * (span / duration) * speedRef.current);
      last = now;
      pos.current = next;
      const passed = sorted.filter((m) => m.time > prev && m.time <= next);
      for (const m of passed) onMomentReached?.(m);
      const lastPassed = passed[passed.length - 1];
      if (lastPassed) setAnnounce(`${formatTime(lastPassed.time)}. ${lastPassed.title}.`);
      if (next >= t1) {
        playingRef.current = false;
        paintRef.current(next);
        setPlaying(false);
        const pk = data[peaks[data.length - 1]!]!;
        setAnnounce(`Replay finished. Peak ${formatValue(pk.value)} at ${formatTime(pk.time)}.`);
        return;
      }
      paintRef.current(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  // New data stops playback and keeps the playhead on the new clock.
  const had = useRef(false);
  const [shownData, setShownData] = useState(data);
  if (shownData !== data) {
    setShownData(data);
    setPlaying(false);
  }
  useLayoutEffect(() => {
    spring.current?.stop();
    // The first data can come after mount, and starts where it would have; a head at the end stays at the end.
    if (!had.current) pos.current = defaultPosition === "end" ? t1 : t0;
    else pos.current = atEnd ? t1 : clamp(pos.current, t0, t1);
    had.current = data.length > 1;
    paintRef.current(pos.current);
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    stopGlide();
    if (pos.current >= t1 - 1e-6) {
      setAnnounce("Replaying from the start.");
      glideTo(t0, () => setPlaying(true));
    } else setPlaying(true);
  };
  const pause = (spoken = true) => {
    if (!playingRef.current) return;
    setPlaying(false);
    if (spoken) setAnnounce(`Paused at ${formatTime(pos.current)}.`);
  };
  const toggle = () => (playingRef.current ? pause() : start());

  // Autoplay the first time the chart is 40% in view; leaving the screen while playing pauses.
  const autoDone = useRef(false);
  const playable = data.length > 1;
  const autoRef = useRef(autoPlay);
  useLayoutEffect(() => {
    autoRef.current = autoPlay && playable;
  }, [autoPlay, playable]);
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        if (!e) return;
        if (!e.isIntersecting && playingRef.current) setPlaying(false);
        else if (e.intersectionRatio >= 0.4 && autoRef.current && !autoDone.current && !prefersReducedMotion()) {
          autoDone.current = true;
          spring.current?.stop();
          pos.current = t0;
          paintRef.current(t0);
          setPlaying(true);
        }
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [t0, playable]);

  const jumpTo = (m: ReplayMoment) => {
    const resume = playingRef.current;
    if (resume) setPlaying(false);
    setAnnounce(`${formatTime(m.time)}. ${m.title}.`);
    glideTo(m.time, resume ? () => setPlaying(true) : undefined);
  };

  // The scrubber: a press glides the head to the pointer, then it follows one to one.
  const dragging = useRef(false);
  const timeAt = (clientX: number) => {
    const r = sliderEl.current?.getBoundingClientRect();
    if (!r) return pos.current;
    return t0 + clamp((clientX - r.left) / Math.max(1, r.width), 0, 1) * span;
  };
  const onScrubDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !data.length) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    sliderEl.current?.focus({ preventScroll: true });
    dragging.current = true;
    pause(false);
    glideTo(timeAt(e.clientX));
  };
  const onScrubMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    stopGlide();
    pos.current = timeAt(e.clientX);
    paintRef.current(pos.current);
  };
  const onScrubUp = () => {
    dragging.current = false;
  };
  const onScrubKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!data.length) return;
    if (e.key === " " || e.key === "Enter" || e.key.toLowerCase() === "k") {
      e.preventDefault();
      toggle();
      return;
    }
    const p = pos.current;
    let next: number | null = null;
    if ((e.key === "ArrowRight" || e.key === "ArrowUp") && !e.shiftKey) next = data.find((d) => d.time > p + 1e-6)?.time ?? t1;
    else if ((e.key === "ArrowLeft" || e.key === "ArrowDown") && !e.shiftKey) next = [...data].reverse().find((d) => d.time < p - 1e-6)?.time ?? t0;
    else if (e.key === "PageUp" || ((e.key === "ArrowRight" || e.key === "ArrowUp") && e.shiftKey)) next = p + 60;
    else if (e.key === "PageDown" || ((e.key === "ArrowLeft" || e.key === "ArrowDown") && e.shiftKey)) next = p - 60;
    else if (e.key === "Home") next = t0;
    else if (e.key === "End") next = t1;
    if (next === null) return;
    e.preventDefault();
    pause(false);
    stopGlide();
    pos.current = clamp(next, t0, t1);
    paintRef.current(pos.current);
  };

  const reached = sorted.filter((_, i) => reachedKey[i] && reachedKey[i] !== "0");
  const latest = reached[reached.length - 1] ?? null;
  // The callout of the latest reached moment; the one it replaces fades out faster than the new one rises.
  const [callouts, setCallouts] = useState<{ cur: ReplayMoment | null; prev: ReplayMoment | null }>({ cur: latest, prev: null });
  if (callouts.cur?.id !== latest?.id) setCallouts({ cur: latest, prev: callouts.cur });
  useEffect(() => {
    if (!callouts.prev) return;
    const t = setTimeout(() => setCallouts((c) => ({ ...c, prev: null })), 160);
    return () => clearTimeout(t);
  }, [callouts.prev]);
  const playLabel = playing ? "Pause replay" : atEnd ? "Replay from the start" : "Play replay";
  const empty = data.length < 2;
  const calloutAt = (m: ReplayMoment) => clamp(geo.x(m.time) - CALLOUT / 2, LEFT, Math.max(LEFT, geo.w - RIGHT - CALLOUT));

  const callout = (m: ReplayMoment, leaving = false) => (
    <div
      key={leaving ? `out-${m.id}` : m.id}
      aria-hidden="true"
      className={cn(
        "absolute top-1 flex h-11 items-center gap-2 rounded-xl border border-border bg-popover px-2.5 text-popover-foreground shadow-[0_4px_14px_rgb(0_0_0/0.08)] motion-reduce:animate-none",
        leaving ? "animate-[su-line-replay-out_120ms_var(--su-ease-out)_forwards]" : "animate-[su-line-replay-in_var(--su-dur-glide)_var(--su-ease-glide)_backwards]",
      )}
      style={{ left: calloutAt(m), width: Math.min(CALLOUT, Math.max(120, geo.w - LEFT - RIGHT)) }}
    >
      <span className={cn("grid size-6 flex-none place-items-center rounded-md bg-muted", m.kind === "incident" ? WARN : "text-foreground")}>{KIND_ICON[m.kind]}</span>
      <span className="min-w-0 leading-4">
        <span className="block text-[11.5px] text-muted-foreground tabular-nums">{formatTime(m.time)}</span>
        <span className="block truncate text-[12.5px] font-medium">{m.title}</span>
      </span>
    </div>
  );

  return (
    <section ref={root} aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <div className="px-4 pt-4 @md:px-5 @md:pt-5">
        <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
          {title}
        </h3>
        {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
      </div>

      {empty ? (
        <p className="m-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground @md:m-5">Nothing to replay yet.</p>
      ) : (
        <div className="grid @min-[1000px]:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0 px-4 pb-4 @md:px-5">
            <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-3 @min-[560px]:grid-cols-4">
              <div>
                <dt className="text-[12px] text-muted-foreground">Time</dt>
                <dd ref={readTime} className="text-[15px] leading-6 font-medium tabular-nums" />
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">{valueLabel}</dt>
                <dd ref={readValue} className="text-[15px] leading-6 font-medium tabular-nums" />
              </div>
              {hasBaseline && (
                <div>
                  <dt className="text-[12px] text-muted-foreground">To baseline</dt>
                  <dd ref={readRatio} className="text-[15px] leading-6 font-medium tabular-nums" />
                </div>
              )}
              <div className={cn(hasBaseline && "col-span-3 @min-[560px]:col-span-1")}>
                <dt className="text-[12px] text-muted-foreground">Highest yet</dt>
                <dd ref={readPeak} className="text-[15px] leading-6 font-medium tabular-nums" />
              </div>
            </dl>
            <div aria-hidden="true" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 rounded-full" style={{ background: INK }} />
                {seriesLabel}
              </span>
              {hasBaseline && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 border-t border-dashed border-muted-foreground" />
                  {baselineLabel}
                </span>
              )}
            </div>

            <div ref={stage} className="relative mt-1 touch-pan-y select-none" style={{ height: LANE + plotH + AXIS }}>
              {width > 0 && (
                <>
                  <svg aria-hidden="true" width={width} height={LANE + plotH + AXIS} className="absolute inset-0 block overflow-visible">
                    {yTicks.map((t) => (
                      <g key={t}>
                        <line x1={LEFT} x2={width - RIGHT} y1={geo.y(t)} y2={geo.y(t)} stroke="currentColor" strokeOpacity={t === 0 ? 0.18 : 0.07} shapeRendering="crispEdges" />
                        <text x={LEFT - 8} y={geo.y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                          {formatValue(t)}
                        </text>
                      </g>
                    ))}
                    {hasBaseline && <path d={data.map((p, i) => `${i ? "L" : "M"}${geo.xs[i]!.toFixed(1)},${geo.y(p.baseline!).toFixed(1)}`).join("")} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.6} strokeWidth={1.25} strokeDasharray="4 4" />}
                    <path ref={areaEl} fill={INK} fillOpacity={0.1} />
                    <path ref={lineEl} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                    {latest && <line key={latest.id} x1={geo.x(latest.time)} x2={geo.x(latest.time)} y1={LANE - 8} y2={geo.y(fieldAt(data, latest.time, "value") ?? 0) - 7} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="2 3" className="animate-[su-line-replay-fade_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none" />}
                    {sorted.map((m, i) => {
                      const on = reachedKey[i] !== undefined && reachedKey[i] !== "0";
                      const incident = m.kind === "incident";
                      return (
                        <circle
                          key={m.id}
                          cx={geo.x(m.time)}
                          cy={geo.y(fieldAt(data, m.time, "value") ?? 0)}
                          r={4.5}
                          fill="var(--card)"
                          stroke={incident ? "currentColor" : INK}
                          strokeWidth={2}
                          className={cn("origin-center [transform-box:fill-box] transition-[scale,opacity] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", incident && WARN)}
                          style={{ scale: on ? 1 : 0.2, opacity: on ? 1 : 0 }}
                        />
                      );
                    })}
                    <g ref={headEl}>
                      <line x1={0} x2={0} y1={LANE - 4} y2={LANE + plotH} stroke="currentColor" strokeOpacity={0.45} />
                    </g>
                    <circle ref={tipEl} r={4.5} cx={0} cy={0} fill={INK} stroke="var(--card)" strokeWidth={2} />
                  </svg>
                  {callouts.prev && callouts.prev.id !== latest?.id && !prefersReducedMotion() && callout(callouts.prev, true)}
                  {latest && callout(latest)}
                  <div ref={tipLabel} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 rounded-md bg-foreground px-1.5 py-0.5 text-[11.5px] font-medium text-background tabular-nums shadow-sm">
                    <span />
                  </div>
                  <div aria-hidden="true" className="absolute right-0 left-0 text-[11.5px] text-muted-foreground tabular-nums" style={{ top: LANE + plotH + 8 }}>
                    {xTicks.map((t, i) => (
                      <span
                        key={t}
                        ref={(el) => {
                          tickEls.current[i] = el;
                        }}
                        className="absolute top-0 -translate-x-1/2 whitespace-nowrap transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)"
                        style={{ left: geo.x(t) }}
                      >
                        {formatTick(t)}
                      </span>
                    ))}
                    <div ref={clockEl} className="absolute top-[-3px] left-0 rounded-md bg-muted px-1.5 py-0.5 font-medium text-foreground">
                      <span />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
              <div
                className="relative order-first -mx-2.5 flex h-11 min-w-0 basis-full cursor-pointer touch-none items-center overflow-hidden px-2.5 @min-[560px]:order-none @min-[560px]:flex-1 @min-[560px]:basis-auto"
                onPointerDown={onScrubDown}
                onPointerMove={onScrubMove}
                onPointerUp={onScrubUp}
                onPointerCancel={onScrubUp}
              >
                <div
                  ref={sliderEl}
                  role="slider"
                  tabIndex={0}
                  aria-label="Replay position"
                  aria-valuemin={Math.round(t0)}
                  aria-valuemax={Math.round(t1)}
                  aria-valuenow={Math.round(defaultPosition === "end" ? t1 : t0)}
                  aria-keyshortcuts="Space K"
                  onKeyDown={onScrubKey}
                  className={cn("group relative h-1.5 w-full rounded-full bg-muted", FOCUS, "focus-visible:ring-offset-4 focus-visible:ring-offset-card")}
                >
                  <div ref={fillEl} className="absolute inset-0 origin-left rounded-full" style={{ background: INK, transform: `scaleX(${defaultPosition === "end" ? 1 : 0})` }} />
                  {sorted.map((m) => (
                    <span key={m.id} aria-hidden="true" className={cn("absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full", m.kind === "incident" ? "bg-amber-600 dark:bg-amber-400" : "bg-foreground/45")} style={{ left: `${((m.time - t0) / span) * 100}%` }} />
                  ))}
                  <div ref={thumbEl} aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${defaultPosition === "end" ? 100 : 0}%)` }}>
                    <span className="absolute top-1/2 left-0 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-card shadow-sm transition-[scale] duration-(--su-dur-fast) group-focus-visible:scale-125" style={{ borderColor: INK }} />
                  </div>
                </div>
              </div>
              <Button variant={playing ? "secondary" : "primary"} size="md" onClick={toggle} aria-label={playLabel} className="pointer-coarse:min-h-11" icon={playing ? <PauseGlyph /> : atEnd ? <ReplayGlyph /> : <PlayGlyph />}>
                {playing ? "Pause" : atEnd ? "Replay" : "Play"}
              </Button>
              <SegmentedControl aria-label="Playback speed" size="sm" value={String(speed)} onValueChange={(v) => setSpeed(Number(v) as ReplaySpeed)} options={SPEEDS} className="ml-auto @min-[560px]:ml-0 [&_button]:pointer-coarse:min-h-10" />
            </div>
          </div>

          {sorted.length > 0 && (
            <div className="border-t border-border px-2 py-2 @min-[1000px]:border-t-0 @min-[1000px]:border-l">
              <h4 className="px-2 pt-1 pb-1.5 text-[12px] font-medium text-muted-foreground">Timeline</h4>
              <ol className="grid gap-0.5 @min-[560px]:grid-cols-2 @min-[1000px]:grid-cols-1">
                {sorted.map((m, i) => {
                  const state = reachedKey[i] ?? "0";
                  const fx = effects.get(m.id)!;
                  const current = latest?.id === m.id;
                  const effectText = fx.type === "dip" ? `20 min after: ${fx.amount < 0 ? "\u2212" : "+"}${Math.abs(Math.round(fx.amount * 100))}%` : `Hour after: ${fx.amount < 0 ? "\u2212" : "+"}${formatValue(Math.abs(fx.amount))}`;
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        aria-current={current ? "true" : undefined}
                        onClick={() => jumpTo(m)}
                        className={cn(
                          "flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                          current ? "bg-muted" : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[color-mix(in_oklab,var(--muted)_60%,transparent)]",
                          FOCUS,
                          "focus-visible:ring-inset",
                        )}
                      >
                        <span className={cn("mt-0.5 grid size-6 flex-none place-items-center rounded-md border border-border transition-colors duration-(--su-dur) motion-reduce:transition-none", state !== "0" ? (m.kind === "incident" ? `${WARN} bg-card` : "bg-card text-foreground") : "text-muted-foreground")}>{KIND_ICON[m.kind]}</span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className={cn("text-[13px] leading-5 font-medium [overflow-wrap:anywhere]", state === "0" && "text-muted-foreground")}>{m.title}</span>
                            <span className="flex-none text-[11.5px] text-muted-foreground tabular-nums">{formatTime(m.time)}</span>
                          </span>
                          {m.detail && <span className="block text-[12px] leading-4 text-muted-foreground">{m.detail}</span>}
                          <span aria-hidden={state !== "2" || undefined} className={cn("mt-0.5 block text-[12px] leading-4 font-medium tabular-nums transition-opacity duration-(--su-dur) motion-reduce:transition-none", state === "2" ? "opacity-100" : "opacity-0", fx.type === "dip" ? WARN : "text-emerald-700 dark:text-emerald-400")}>
                            {effectText}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </section>
  );
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" stroke="currentColor" strokeWidth={1} strokeLinejoin="round" />
    </svg>
  );
}
function PauseGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5.5 3.5v9M10.5 3.5v9" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
function ReplayGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8a5 5 0 1 0 1.5-3.55M3 2.75v2.5h2.5" />
    </svg>
  );
}

export default LineReplay;
