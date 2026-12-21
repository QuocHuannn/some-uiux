"use client";
/** @registry name="monitor-field" type="ui" title="Monitor Field" description="A live value as a settings row: its name, the latest reading and the last few seconds plotted behind them. Reads a getter on the animation frame without re-rendering, rests off screen and in hidden tabs, slows down under reduced motion, and can be paused." */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/bases/audio-ui/elements/monitor-field.tsx @35c14c8.
   Rewritten for some-uiux without the UI SDK plot primitive: an SVG line and area written straight to the DOM, an auto range,
   a pause toggle, and an off-screen and reduced-motion policy. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface MonitorFieldProps {
  /** Read once per `interval`: a level, a load, a rate. Called on the animation frame, never during render. */
  read?: () => number;
  /** Or hand the value in as a prop: the latest one is sampled once per `interval`. */
  value?: number;
  /** Visible name at the start of the row. */
  label: ReactNode;
  /** The reading as text. Default two decimals. */
  format?: (value: number) => string;
  /** Bottom of the plot. Default: follows the readings. */
  min?: number;
  /** Top of the plot. Default: follows the readings. */
  max?: number;
  /** Readings drawn, oldest on the left. Default 64. */
  samples?: number;
  /** Time between readings, in ms. Default 100; at least 1000 under reduced motion. */
  interval?: number;
  /** Paused (controlled). A paused field keeps its last plot. */
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Show the pause toggle. Default true. */
  pausable?: boolean;
  /** 32 or 40px row. Default "md". */
  size?: "sm" | "md";
  className?: string;
}

const twoDecimals = (n: number) => n.toFixed(2);
/** Under reduced motion the line moves at most once a second. */
const REDUCED_MS = 1000;

/** The `d` of the line and of the area under it, in a 100 × 100 box, for readings between lo and hi. */
export function monitorPaths(readings: ArrayLike<number>, lo: number, hi: number): { line: string; area: string } {
  const n = readings.length;
  if (n < 2) return { line: "", area: "" };
  const span = hi - lo || 1;
  let line = "";
  for (let i = 0; i < n; i++) {
    const x = Math.round((i / (n - 1)) * 10000) / 100;
    // Keep the line a hair inside the box so its stroke is never cut in half at the top or bottom.
    const y = Math.round(Math.min(97, Math.max(3, 100 - ((readings[i] - lo) / span) * 100)) * 100) / 100;
    line += `${i ? "L" : "M"}${x} ${y}`;
  }
  return { line, area: `${line}L100 100L0 100Z` };
}

/** The range to draw: the given limits, or the readings' own span with a margin. */
export function monitorRange(readings: ArrayLike<number>, min?: number, max?: number): [number, number] {
  if (min !== undefined && max !== undefined) return [min, max];
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < readings.length; i++) {
    lo = Math.min(lo, readings[i]);
    hi = Math.max(hi, readings[i]);
  }
  if (!Number.isFinite(lo)) return [min ?? 0, max ?? 1];
  const pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.1 || 1;
  return [min ?? lo - pad, max ?? hi + pad];
}

/** Rewrites the reading in place: the text node React rendered keeps its identity, so a later render still finds it. */
const writeText = (el: HTMLElement | null, text: string) => {
  const node = el?.firstChild;
  if (node && node.nodeType === Node.TEXT_NODE) (node as Text).data = text;
  else if (el) el.textContent = text;
};

const PauseIcon = ({ paused }: { paused: boolean }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {paused ? <path d="M5.5 3.8v8.4a.6.6 0 00.9.5l6.6-4.2a.6.6 0 000-1L6.4 3.3a.6.6 0 00-.9.5z" /> : <path d="M5 3.5h2v9H5zM9 3.5h2v9H9z" />}
  </svg>
);

/**
 * A read-only live value in a settings row. The plot fills the row behind the name and the reading; every `interval` the
 * line shifts by one reading. It reads on the animation frame and writes the line and the text straight to the DOM, so a
 * fast source never re-renders the panel. Off screen and in a hidden tab it stops reading.
 */
export function MonitorField({
  read,
  value,
  label,
  format = twoDecimals,
  min,
  max,
  samples = 64,
  interval = 100,
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  pausable = true,
  size = "md",
  className,
}: MonitorFieldProps) {
  const [ownPaused, setOwnPaused] = useState(defaultPaused);
  const paused = pausedProp ?? ownPaused;
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const areaRef = useRef<SVGPathElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const buffer = useRef<Float32Array | null>(null);
  // The latest props for the frame loop, which outlives renders.
  const live = useRef({ read, value, format, min, max });
  useLayoutEffect(() => {
    live.current = { read, value, format, min, max };
  });
  const labelId = useId();
  // React renders the first reading only: later ones are written by the sampler, so a `value` prop changing every frame
  // neither re-renders the text past the interval nor moves it while paused.
  const [firstText] = useState(() => (value !== undefined && Number.isFinite(value) ? format(value) : "–"));

  // Redraw from the buffer when the range or format changes while paused.
  useEffect(() => {
    const buf = buffer.current;
    if (!buf) return;
    const [lo, hi] = monitorRange(buf, min, max);
    const { line, area } = monitorPaths(buf, lo, hi);
    lineRef.current?.setAttribute("d", line);
    areaRef.current?.setAttribute("d", area);
    writeText(textRef.current, format(buf[buf.length - 1]));
  }, [min, max, format]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sample = () => {
      const { read: r, value: v } = live.current;
      const n = r ? r() : v;
      return typeof n === "number" && Number.isFinite(n) ? n : null;
    };
    if (!buffer.current || buffer.current.length !== samples) {
      const first = sample();
      if (first === null) return;
      buffer.current = new Float32Array(samples).fill(first);
    }
    const draw = () => {
      const buf = buffer.current!;
      const { min: lo0, max: hi0, format: f } = live.current;
      const [lo, hi] = monitorRange(buf, lo0, hi0);
      const { line, area } = monitorPaths(buf, lo, hi);
      lineRef.current?.setAttribute("d", line);
      areaRef.current?.setAttribute("d", area);
      writeText(textRef.current, f(buf[buf.length - 1]));
    };
    // Mounted paused: one reading, so the row shows a value and a flat line rather than a dash.
    draw();
    if (paused) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = -Infinity;
    let visible = true;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const every = reduce.matches ? Math.max(REDUCED_MS, interval) : interval;
      if (now - last < every) return;
      last = now;
      const n = sample();
      if (n === null) return;
      const buf = buffer.current!;
      buf.copyWithin(0, 1);
      buf[buf.length - 1] = n;
      draw();
    };
    const start = () => {
      if (!frame && visible) frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) start();
            else stop();
          });
    io?.observe(root);
    start();
    return () => {
      io?.disconnect();
      stop();
    };
  }, [paused, samples, interval]);

  const togglePause = () => {
    setOwnPaused(!paused);
    onPausedChange?.(!paused);
  };

  const name = typeof label === "string" ? label : "monitor";

  return (
    <div
      ref={rootRef}
      role="group"
      aria-labelledby={labelId}
      data-paused={paused ? "" : undefined}
      className={cn(
        "relative isolate flex min-w-0 items-center gap-2 overflow-hidden rounded-[9px] pr-1 pl-2.5",
        "bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_6%,var(--card))]",
        size === "sm" ? "h-8" : "h-10",
        !pausable && "pr-2.5",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 -z-10 size-full">
        <path ref={areaRef} className="fill-[color-mix(in_srgb,var(--chart-1,oklch(0.585_0.2_277))_10%,transparent)]" />
        <path
          ref={lineRef}
          fill="none"
          strokeWidth={1.5}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className={cn("stroke-[color:var(--chart-1,oklch(0.585_0.2_277))] transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", paused && "opacity-50")}
        />
      </svg>
      <span className="flex min-w-0 flex-1">
        {/* A soft backing keeps the name readable where the line passes behind it. */}
        <span
          id={labelId}
          className={cn(
            "-ml-1 min-w-0 truncate rounded-[5px] bg-[color-mix(in_srgb,var(--card)_70%,transparent)] px-1 font-medium text-foreground",
            size === "sm" ? "text-[12px]" : "text-[12.5px]",
          )}
        >
          {label}
        </span>
      </span>
      <span
        ref={textRef}
        className="flex-none rounded-[5px] bg-[color-mix(in_srgb,var(--card)_70%,transparent)] px-1 font-mono text-[11.5px] text-foreground tabular-nums"
      >
        {firstText}
      </span>
      {pausable ? (
        <button
          type="button"
          aria-pressed={paused}
          aria-label={`Pause ${name}`}
          onClick={togglePause}
          className={cn(
            "grid flex-none place-items-center rounded-[6px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none [&_svg]:size-3",
            "hover:bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] hover:text-foreground aria-pressed:text-foreground",
            size === "sm" ? "size-6 pointer-coarse:size-8" : "size-7 pointer-coarse:size-9",
            focusRing,
          )}
        >
          <PauseIcon paused={paused} />
        </button>
      ) : null}
    </div>
  );
}

export default MonitorField;
