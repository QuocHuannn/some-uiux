"use client";
/** @registry name="realtime-stream" type="ui" title="Realtime Stream" description="A live line on a canvas that scrolls at the display rate: it trails the newest reading by one interval so each point slides in, the value axis eases to the visible range, flagged readings pop a marker with a tag, and the view freezes on hover, touch or keyboard focus for reading a point while later readings wait behind it, then glides back to live. A rolling current value, a live or paused toggle, announced anomalies and a table of recent readings." */

/*
 * Realtime Stream. Data time is mapped to the frame clock: when a reading arrives the head starts from the reading
 * before it and advances in real time, so the right edge reaches each point about one interval after it arrived and
 * the line moves continuously instead of stepping. One requestAnimationFrame loop draws the window on a canvas at the
 * device pixel ratio, with only the points inside it (found by binary search). Holding (pause, hover, touch, keyboard)
 * freezes the view end; releasing decays the offset back to live, so it glides. The axis range follows the visible
 * values through an exponential ease, and a marker scales in with a single bounce when the moving edge arrives at its reading. Colours come from
 * hidden probes read a few times a second, so a theme switch repaints. The loop stops off screen and in hidden tabs.
 * Reduced motion: no scroll, no easing and no pops; the chart redraws when a reading arrives.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { atPaper, cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { AnimatedNumber } from "../animated-number";
import { niceTicks } from "../chart/chart-utils";
import { ChartDataTable, ChartTooltip, PLOT_FOCUS, useWidth } from "../chart/chart-parts";
import { clockTime, lowerBound, popScale, streamRange, valueAt, type StreamPoint } from "./realtime-stream-utils";

export type { StreamPoint } from "./realtime-stream-utils";

export interface RealtimeStreamProps {
  /** The feed, ascending in time; append and trim to a few windows. */
  points: StreamPoint[];
  /** The measure's name, used for the chart's accessible name, the big number and the table caption. */
  label: string;
  /** After values: "ms", "req/s". */
  unit?: string;
  /** Visible span in ms. Default 30000. */
  windowMs?: number;
  /** Typical ms between readings; the head trails the newest one by this much. Default 1000. */
  interval?: number;
  /** Plot height in px. Default 200. */
  height?: number;
  /** Formats numbers wherever they appear: big number, axis, tooltip, table. Default: up to one decimal. */
  formatValue?: (value: number) => string;
  /**
   * Times in the tooltip and table. Default HH:MM:SS in the browser's time zone. When the page renders points on the
   * server, pass a formatter with a fixed time zone so server and browser print the same text.
   */
  formatTime?: (t: number) => string;
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Freeze scrolling during mouse hover. Default true. */
  pauseOnHover?: boolean;
  /** Fixed bottom of the value axis. Default: follows the data (from zero for positive data near it). */
  min?: number;
  /** Pin the upper end of the y axis. */
  max?: number;
  /** Shown before the first reading. */
  empty?: ReactNode;
  className?: string;
}

const GUTTER = 40;
const FONT = 11;
const RECENT = 20;
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

interface Palette {
  line: string;
  muted: string;
  grid: string;
  danger: string;
  surface: string;
  ink: string;
  font: string;
}

/** A live scrolling line with a hold-to-read view, anomaly markers and a rolling current value. */
export function RealtimeStream({
  points,
  label,
  unit = "",
  windowMs = 30000,
  interval = 1000,
  height = 200,
  formatValue = (v) => decimal.format(v),
  formatTime = clockTime,
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  pauseOnHover = true,
  min,
  max,
  empty = "Waiting for data",
  className,
}: RealtimeStreamProps) {
  const uid = useId();
  const figure = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const probes = useRef<HTMLSpanElement>(null);
  const [plotRef, width] = useWidth<HTMLDivElement>();
  const [ownPaused, setOwnPaused] = useState(defaultPaused);
  const paused = pausedProp ?? ownPaused;
  // The reading is kept by time, so trimming old points off the front never moves it to another point.
  const [readT, setReadT] = useState<number | null>(null);
  const readIndex = readT === null ? -1 : lowerBound(points, readT);
  const reading = readIndex >= 0 && points[readIndex]?.t === readT ? readIndex : null;
  const [keyRead, setKeyRead] = useState(false);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [say, setSay] = useState("");
  const plotW = Math.max(40, width - GUTTER);
  const last = points[points.length - 1];
  const holding = paused || reading !== null;

  // Anomalies are announced once, as they arrive (not the ones already there on mount).
  const newestAnomaly = useMemo(() => {
    for (let i = points.length - 1; i >= 0; i--) if (points[i]!.anomaly) return points[i]!;
    return undefined;
  }, [points]);
  const [spokenAt, setSpokenAt] = useState<number | null>(() => newestAnomaly?.t ?? null);
  const [alert, setAlert] = useState("");
  if (newestAnomaly && newestAnomaly.t !== spokenAt && (spokenAt === null || newestAnomaly.t > spokenAt)) {
    setSpokenAt(newestAnomaly.t);
    setAlert(`${typeof newestAnomaly.anomaly === "string" ? newestAnomaly.anomaly : "Anomaly"} at ${formatTime(newestAnomaly.t)}: ${formatValue(newestAnomaly.value)}${unit ? ` ${unit}` : ""}.`);
  }

  const sim = useRef({ raf: 0, last: 0, visible: true, end: 0, held: null as number | null, offset: 0, y0: 0, y1: 1, ready: false, arrivalT: -Infinity, arrivalAt: 0, colorsAt: 0 });
  const palette = useRef<Palette | null>(null);
  const state = useRef({ points, holding, reading, windowMs, interval, min, max, plotW, width, height });
  useLayoutEffect(() => {
    state.current = { points, holding, reading, windowMs, interval, min, max, plotW, width, height };
  });


  const readColors = () => {
    const box = probes.current;
    if (!box) return;
    const c = [...box.children].map((el) => getComputedStyle(el).color);
    palette.current = { line: c[0]!, muted: c[1]!, grid: c[2]!, danger: c[3]!, surface: c[4]!, ink: c[5]!, font: getComputedStyle(box).fontFamily };
  };

  /** Draws one frame; returns whether the loop should keep running. */
  const draw = (now: number, dt: number) => {
    const st = state.current;
    const s = sim.current;
    const el = canvas.current;
    const pts = st.points;
    // Off screen or in a hidden tab nothing is drawn; becoming visible again kicks a fresh frame.
    if (!el || !st.width || !pts.length || !s.visible) return false;
    if (!palette.current || now - s.colorsAt > 400) {
      readColors();
      s.colorsAt = now;
    }
    const pal = palette.current!;
    const reduced = prefersReducedMotion();
    const newest = pts[pts.length - 1]!.t;
    const live = reduced ? newest : Math.min(newest, newest - st.interval + (now - s.arrivalAt));
    if (st.holding) {
      if (s.held === null) s.held = s.ready ? s.end : live;
      s.end = s.held;
      // A glide back to live cut short by a new hold is dropped; release measures the offset afresh.
      s.offset = 0;
    } else {
      if (s.held !== null) {
        s.offset = s.held - live;
        s.held = null;
      }
      s.offset = reduced ? 0 : s.offset * Math.exp(-dt / 140);
      if (Math.abs(s.offset) < 1) s.offset = 0;
      s.end = live + s.offset;
    }
    const end = s.end;
    const start = end - st.windowMs;
    const i0 = Math.max(0, lowerBound(pts, start) - 1);
    const i1 = Math.min(pts.length, lowerBound(pts, end) + 1);
    const vis = pts.slice(i0, i1);
    const head = valueAt(pts, end) ?? 0;
    const [ty0, ty1] = streamRange([...vis.filter((p) => p.t <= end).map((p) => p.value), head], st.min, st.max);
    const k = reduced || !s.ready ? 1 : 1 - Math.exp(-dt / 220);
    s.y0 += (ty0 - s.y0) * k;
    s.y1 += (ty1 - s.y1) * k;
    s.ready = true;
    const easing = Math.abs(s.y0 - ty0) + Math.abs(s.y1 - ty1) > (ty1 - ty0) * 0.001;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = st.width;
    const H = st.height;
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) {
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
    }
    const ctx = el.getContext("2d");
    if (!ctx) return false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const top = 8;
    const bottom = H - 2;
    const y = (v: number) => bottom - ((v - s.y0) / (s.y1 - s.y0 || 1)) * (bottom - top);
    const x = (t: number) => st.plotW * (1 - (end - t) / st.windowMs);

    // Gridlines and value labels in the right gutter.
    ctx.font = `400 ${FONT}px ${pal.font}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    for (const t of niceTicks(s.y0, s.y1, 3)) {
      const yy = y(t);
      if (yy < top - 1 || yy > bottom + 1) continue;
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(yy) + 0.5);
      ctx.lineTo(st.plotW, Math.round(yy) + 0.5);
      ctx.stroke();
      ctx.fillStyle = pal.muted;
      ctx.fillText(formatValue(t), st.plotW + 8, Math.min(bottom - 6, Math.max(top + 4, yy)));
    }

    // The line up to the head, and the area under it.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, st.plotW, H);
    ctx.clip();
    const line = new Path2D();
    let first = true;
    for (const p of vis) {
      if (p.t > end) break;
      if (first) line.moveTo(x(p.t), y(p.value));
      else line.lineTo(x(p.t), y(p.value));
      first = false;
    }
    if (first) line.moveTo(x(end), y(head));
    line.lineTo(x(end), y(head));
    const area = new Path2D(line);
    area.lineTo(x(end), bottom);
    area.lineTo(x(Math.max(vis[0]?.t ?? end, start)) - 2, bottom);
    area.closePath();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = pal.line;
    ctx.fill(area);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke(line);

    // Anomaly markers and tags, popping as the head reaches them. Newest first: a tag that would overlap a newer one is
    // left out (its marker stays, and the tooltip names it).
    let popping = false;
    ctx.font = `500 ${FONT}px ${pal.font}`;
    const taken: { l: number; r: number; t: number; b: number }[] = [];
    for (let k = vis.length - 1; k >= 0; k--) {
      const p = vis[k]!;
      if (!p.anomaly || p.t > end) continue;
      const age = end - p.t;
      const sc = reduced ? 1 : popScale(age);
      if (age < 320 && !reduced) popping = true;
      const px = x(p.t);
      const py = y(p.value);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(sc, sc);
      ctx.fillStyle = pal.surface;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.danger;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      const tag = typeof p.anomaly === "string" ? p.anomaly : "";
      if (tag) {
        // A long tag is cut with an ellipsis to fit the plot.
        let text = tag;
        const room = st.plotW - 16;
        if (ctx.measureText(text).width > room) {
          while (text.length > 1 && ctx.measureText(`${text}…`).width > room) text = text.slice(0, -1);
          text = `${text.trimEnd()}…`;
        }
        const tw = ctx.measureText(text).width + 12;
        // A dip carries its tag underneath, a peak above it, so the tag never sits on the line around it.
        const near = [vis[k - 1], vis[k + 1]].filter((q): q is StreamPoint => !!q && q.t <= end);
        const dip = near.length > 0 && p.value < near.reduce((a, q) => a + q.value, 0) / near.length;
        const above = dip ? py + 32 > bottom : py - 30 > top;
        const ty = above ? -26 : 10;
        const tx = Math.min(st.plotW - px - tw / 2 - 2, Math.max(-px + tw / 2 + 2, 0));
        const box = { l: px + tx - tw / 2 - 3, r: px + tx + tw / 2 + 3, t: py + ty, b: py + ty + 17 };
        if (!taken.some((o) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t)) {
          taken.push(box);
          ctx.fillStyle = pal.danger;
          ctx.beginPath();
          ctx.roundRect(tx - tw / 2, ty, tw, 17, 6);
          ctx.fill();
          ctx.fillStyle = pal.surface;
          ctx.textAlign = "center";
          ctx.fillText(text, tx, ty + 9);
          ctx.textAlign = "left";
        }
      }
      ctx.restore();
    }

    // The reading: a hairline and a ringed dot.
    if (st.reading !== null && pts[st.reading]) {
      const p = pts[st.reading]!;
      const px = x(p.t);
      ctx.strokeStyle = pal.ink;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(px) + 0.5, top);
      ctx.lineTo(Math.round(px) + 0.5, bottom);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.surface;
      ctx.beginPath();
      ctx.arc(px, y(p.value), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.line;
      ctx.beginPath();
      ctx.arc(px, y(p.value), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The head.
    ctx.fillStyle = pal.line;
    ctx.beginPath();
    ctx.arc(x(end), y(head), 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Keep drawing only while something changes: the head catching up to the newest reading, the glide back to live,
    // the axis easing or a marker popping. A stalled feed or a held view rests until the next reading or input.
    const moving = !reduced && ((!st.holding && (live < newest || s.offset !== 0)) || easing || popping);
    return moving;
  };
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });
  const kick = () => {
    const s = sim.current;
    if (s.raf) return;
    const tick = (now: number) => {
      const dt = s.last ? Math.min(64, now - s.last) : 16;
      s.last = now;
      if (drawRef.current(now, dt)) s.raf = requestAnimationFrame(tick);
      else {
        s.raf = 0;
        s.last = 0;
      }
    };
    s.raf = requestAnimationFrame(tick);
  };
  // A new newest reading restarts the head from the one before it.
  useEffect(() => {
    if (!last) return;
    const s = sim.current;
    if (last.t !== s.arrivalT) {
      s.arrivalT = last.t;
      s.arrivalAt = performance.now();
    }
    kick();
  }, [last?.t]); // eslint-disable-line react-hooks/exhaustive-deps
  // Any change to what is drawn (size, hold, reading, data, theme) gets a frame.
  useLayoutEffect(() => {
    // No frame comes before the page is printed.
    if (atPaper()) drawRef.current(performance.now(), 16);
    kick();
  });
  useEffect(() => {
    const s = sim.current;
    const el = figure.current;
    let inView = true;
    const sync = () => {
      s.visible = inView && !document.hidden;
      if (s.visible) kick();
    };
    document.addEventListener("visibilitychange", sync);
    let io: IntersectionObserver | undefined;
    if (el && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => {
        inView = entries[entries.length - 1]?.isIntersecting ?? true;
        sync();
      });
      io.observe(el);
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const recolor = () => {
      palette.current = null;
      kick();
    };
    mq.addEventListener("change", recolor);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      mq.removeEventListener("change", recolor);
      io?.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  const setPaused = (next: boolean) => {
    if (pausedProp === undefined) setOwnPaused(next);
    onPausedChange?.(next);
  };
  const pointAt = (i: number) => {
    const s = sim.current;
    const p = points[i];
    if (!p) return null;
    const top = 8;
    const bottom = height - 2;
    return { x: plotW * (1 - (s.end - p.t) / windowMs), y: bottom - ((p.value - s.y0) / (s.y1 - s.y0 || 1)) * (bottom - top) };
  };
  const visibleRange = () => {
    const s = sim.current;
    const lo = lowerBound(points, s.end - windowMs);
    const hi = lowerBound(points, s.end + 0.5) - 1;
    return [lo, Math.max(lo, hi)] as const;
  };
  const describe = (i: number) => {
    const p = points[i]!;
    return `${formatTime(p.t)}: ${formatValue(p.value)}${unit ? ` ${unit}` : ""}${p.anomaly ? `, ${typeof p.anomaly === "string" ? p.anomaly : "anomaly"}` : ""}.`;
  };
  const read = (i: number | null, keys: boolean) => {
    if (i !== null) {
      // Hold first, so the reading is placed on the frozen view.
      const s = sim.current;
      if (s.held === null) s.held = s.end;
    }
    setReadT(i === null ? null : (points[i]?.t ?? null));
    setKeyRead(keys);
    setAnchor(i === null ? null : pointAt(i));
    if (keys && i !== null) setSay(describe(i));
  };

  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (!points.length || (e.pointerType === "mouse" && !pauseOnHover)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    if (px > plotW) return;
    const s = sim.current;
    const t = (s.held ?? s.end) - windowMs * (1 - px / plotW);
    const [lo, hi] = visibleRange();
    let i = lowerBound(points, t);
    if (i > 0 && (i >= points.length || Math.abs(points[i - 1]!.t - t) < Math.abs(points[i]!.t - t))) i -= 1;
    i = Math.min(hi, Math.max(lo, i));
    if (i !== reading) read(i, false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setPaused(!paused);
      setSay(paused ? "Live again." : "Paused.");
      return;
    }
    if (e.key === "Escape") {
      if (reading !== null || paused) {
        e.preventDefault();
        read(null, false);
        if (paused) setPaused(false);
        setSay("Back to live.");
      }
      return;
    }
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageUp: -10, PageDown: 10 };
    if (!(e.key in moves) && e.key !== "Home" && e.key !== "End") return;
    if (!points.length) return;
    e.preventDefault();
    const [lo, hi] = visibleRange();
    const from = reading ?? hi;
    const next = e.key === "Home" ? lo : e.key === "End" ? hi : Math.min(hi, Math.max(lo, from + (reading === null ? 0 : moves[e.key]!)));
    read(next, true);
  };

  // Time labels under the plot, thinned so they keep about 64px apart.
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300].map((s) => s * 1000).find((ms) => (ms / windowMs) * plotW >= 64) ?? windowMs;
  const marks: number[] = [];
  for (let back = 0; back <= windowMs + 1; back += step) marks.push(back);
  const recent = points.slice(-RECENT).reverse();
  const noData = !points.length;

  return (
    <figure ref={figure} data-slot="realtime-stream" className={cn("relative m-0 grid min-w-0 gap-3", className)} aria-label={label}>
      <span ref={probes} aria-hidden="true" className="hidden">
        <span style={{ color: "var(--chart-1, var(--primary))" }} />
        <span className="text-muted-foreground" />
        <span style={{ color: "var(--border)" }} />
        <span style={{ color: "var(--destructive)" }} />
        <span style={{ color: "var(--card, var(--background))" }} />
        <span className="text-foreground" />
      </span>
      <div className="flex min-w-0 items-start justify-between gap-3">
        <p className="m-0 flex min-w-0 items-baseline gap-1.5">
          {last ? (
            <>
              <span className="sr-only">{label}: </span>
              <span className="text-[32px] leading-9 font-semibold tracking-[-0.02em]">
                <AnimatedNumber value={last.value} format={formatValue} />
              </span>
              {unit && <span className="text-[14px] text-muted-foreground">{unit}</span>}
            </>
          ) : (
            <span className="text-[32px] leading-9 font-semibold text-muted-foreground" aria-label={`${label}: no reading yet`}>
              –
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          className={cn(
            "inline-flex h-8 flex-none cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3 text-[13px] transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.96] motion-reduce:transition-none pointer-coarse:h-10",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted",
          )}
        >
          {paused ? (
            <svg viewBox="0 0 10 10" aria-hidden="true" className="size-2.5 text-muted-foreground">
              <path d="M3 2v6M7 2v6" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
            </svg>
          ) : (
            <span aria-hidden="true" className="relative size-2 rounded-full bg-foreground">
              <span className="absolute inset-0 animate-ping rounded-full bg-foreground/50 motion-reduce:hidden" />
            </span>
          )}
          {paused ? "Paused" : "Live"}
          <span className="sr-only">{paused ? ", resume updates" : ", pause updates"}</span>
        </button>
      </div>

      <div>
        <div
          ref={plotRef}
          role="group"
          tabIndex={0}
          aria-roledescription="live chart"
          aria-label={`${label}${unit ? ` in ${unit}` : ""}, last ${Math.round(windowMs / 1000)} seconds. Arrow keys read points and hold the view, Space pauses, Escape goes back to live.`}
          className={cn("relative min-w-0 touch-pan-y rounded-md select-none", PLOT_FOCUS)}
          style={{ height }}
          onKeyDown={onKeyDown}
          onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && points.length > 0 && read(visibleRange()[1], true)}
          onBlur={() => read(null, false)}
          onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && onPointer(e)}
          onPointerDown={(e) => e.pointerType !== "mouse" && onPointer(e)}
          onPointerLeave={() => !keyRead && reading !== null && read(null, false)}
          onPointerCancel={() => read(null, false)}
        >
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block" style={{ width: width || "100%", height }} />
          {noData && <p className="absolute inset-0 m-0 grid place-items-center text-[13px] text-muted-foreground">{empty}</p>}
          {width > 0 && (
            <ChartTooltip anchor={reading !== null ? anchor : null} bounds={{ width: plotW, height }} placement="above" instant={keyRead} gap={12} className="min-w-32">
              {reading !== null && points[reading] && (
                <>
                  <div className="text-[11.5px] text-muted-foreground tabular-nums">{formatTime(points[reading]!.t)}</div>
                  <div className="font-medium tabular-nums">
                    {formatValue(points[reading]!.value)}
                    {unit && <span className="ml-1 font-normal text-muted-foreground">{unit}</span>}
                  </div>
                  {points[reading]!.anomaly && <div className="mt-0.5 text-[11.5px] text-destructive">{typeof points[reading]!.anomaly === "string" ? points[reading]!.anomaly : "Anomaly"}</div>}
                </>
              )}
            </ChartTooltip>
          )}
        </div>
        <div aria-hidden="true" className="relative mt-1.5 h-4 text-[11.5px] leading-4 text-muted-foreground tabular-nums" style={{ width: plotW }}>
          {width > 0 &&
            marks.map((back) => (
              <span key={back} className={cn("absolute top-0 whitespace-nowrap", back === 0 ? "-translate-x-full" : back >= windowMs ? "" : "-translate-x-1/2")} style={{ left: plotW * (1 - back / windowMs) }}>
                {back === 0 ? (holding ? "held" : "now") : `−${Math.round(back / 1000)}s`}
              </span>
            ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {alert}
      </p>
      <p id={`${uid}-live`} className="sr-only" aria-live="polite" aria-atomic="true">
        {say}
      </p>
      {!noData && <ChartDataTable caption={`${label}, latest ${recent.length} readings`} head={["Time", unit ? `Value (${unit})` : "Value", "Note"]} rows={recent.map((p) => ({ key: String(p.t), cells: [formatTime(p.t), formatValue(p.value), typeof p.anomaly === "string" ? p.anomaly : p.anomaly ? "Anomaly" : ""] }))} />}
    </figure>
  );
}

export default RealtimeStream;
