"use client";
/* Adapted from cipriantitire/tactile-ui-free (MIT, © 2026 Ciprian Titire) compass/compass.mjs and compass/compass.css
   @0774661. */

/**
 * Compass: a liquid-damped compass as a bearing input and readout. The knurled bezel is your hand: it turns at once,
 * and its index marks the bearing you set. The printed card floats in liquid and swings after it, passes the mark and
 * settles, always the short way round (359° to 1° goes through north). The display on the hub reads the bearing.
 *
 * It is one role="slider" (0 to 359 degrees) with "274 degrees, west" as its value text. Drag anywhere on the dial to
 * turn it, as if the card were under your finger; arrows step 1° (Shift 10°), Page Up / Down 10°, Home points north
 * and the letters N, E, S, W jump to the cardinal points. `readOnly` makes it a readout for a heading or a wind
 * direction that something else sets.
 *
 * The card is a damped rotational spring (θ̈ = ω₀²·Δ − 2ζω₀·θ̇, Δ the short way round), clamped and sub-stepped so a
 * returning tab advances one sane frame. The frame loop runs only while the card moves, and pauses off screen and in
 * a hidden tab. Reduced motion: the card points at once.
 *
 * Changes from the source: React and SVG instead of a canvas painter, theme tokens for the card and the bezel instead
 * of baked metal sprites, letter keys for the cardinal points, onValueChange / onValueCommit, a `damping` prop, and no
 * device-sensor hook (pass the sensor's heading as `value` if you have one).
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";

/** Any angle into [0, 360). */
export const wrap360 = (a: number) => ((a % 360) + 360) % 360;

/** Any angle into (−180, 180]: the short way round. */
export function wrap180(a: number): number {
  const w = wrap360(a + 180) - 180;
  return w === -180 ? 180 : w;
}

const WINDS = [
  ["N", "north"],
  ["NNE", "north-northeast"],
  ["NE", "northeast"],
  ["ENE", "east-northeast"],
  ["E", "east"],
  ["ESE", "east-southeast"],
  ["SE", "southeast"],
  ["SSE", "south-southeast"],
  ["S", "south"],
  ["SSW", "south-southwest"],
  ["SW", "southwest"],
  ["WSW", "west-southwest"],
  ["W", "west"],
  ["WNW", "west-northwest"],
  ["NW", "northwest"],
  ["NNW", "north-northwest"],
] as const;

/** The sixteenth of the circle a bearing falls in: { short: "WNW", long: "west-northwest" }. */
export function windOf(deg: number): { short: string; long: string } {
  const [short, long] = WINDS[Math.round(wrap360(deg) / 22.5) % 16];
  return { short, long };
}

/** Whole degrees, 0 to 359. */
export const wholeDegrees = (deg: number) => Math.round(wrap360(deg)) % 360;

const CARD = { freq: 1, subStep: 1 / 240, maxStep: 1 / 30 };

/** Advances the card `dt` seconds toward `target` (degrees). Mutates and returns `s`. */
export function stepCard(s: { h: number; v: number }, target: number, dt: number, zeta = 0.6, freq = CARD.freq) {
  const w0 = 2 * Math.PI * freq;
  const k = w0 * w0;
  const c = 2 * Math.min(3, Math.max(0.02, zeta)) * w0;
  let left = Math.min(CARD.maxStep, Math.max(0, Number.isFinite(dt) ? dt : 0));
  while (left > 1e-9) {
    const h = Math.min(left, CARD.subStep);
    s.v += (k * wrap180(target - s.h) - c * s.v) * h;
    s.h += s.v * h;
    left -= h;
  }
  return s;
}

export interface CompassProps {
  /** Bearing in degrees, 0 to 359 (controlled). */
  value?: number;
  defaultValue?: number;
  /** Called as the bearing changes, while dragging too. */
  onValueChange?: (value: number) => void;
  /** Called once a drag ends or a key sets the bearing. */
  onValueCommit?: (value: number) => void;
  /** Accessible name. Default "Bearing". */
  label?: string;
  /** A readout only: no dragging or keys; it still swings to each new value. */
  readOnly?: boolean;
  /** How thick the liquid is: 0.1 rings for seconds, 1 arrives without passing the mark. Default 0.6. */
  damping?: number;
  /** Show the lit display on the hub. Default true. */
  display?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const C = 100;
const R_BEZEL = 98;
const R_CARD = 80;

/* The print on the card, built once. */
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const NUMBERS = [30, 60, 120, 150, 210, 240, 300, 330];
const CARDINALS: [number, string][] = [
  [0, "N"],
  [90, "E"],
  [180, "S"],
  [270, "W"],
];
const INTER: [number, string][] = [
  [45, "NE"],
  [135, "SE"],
  [225, "SW"],
  [315, "NW"],
];
const KNURL = Array.from({ length: 120 }, (_, i) => i * 3);

export function Compass({ value, defaultValue = 0, onValueChange, onValueCommit, label = "Bearing", readOnly = false, damping = 0.6, display = true, disabled = false, className, style }: CompassProps) {
  const [own, setOwn] = useState(() => wholeDegrees(defaultValue));
  const target = wholeDegrees(value ?? own);
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const visible = usePageVisible();
  const card = useRef<SVGGElement>(null);
  const descId = useId();
  const sim = useRef({ h: target, v: 0, raf: 0, last: 0 });
  const drag = useRef<null | { id: number; a: number; start: number; turned: number }>(null);
  const [held, setHeld] = useState(false);
  // The card's first angle; after that only the frame loop turns it, so a re-render never snaps it to the target.
  const [firstAngle] = useState(target);

  const latest = useRef({ target, reduced, damping, live: inView && visible });
  useEffect(() => {
    latest.current = { target, reduced, damping, live: inView && visible };
  });

  const paint = () => {
    const s = sim.current;
    card.current?.setAttribute("transform", `rotate(${(-s.h).toFixed(2)} ${C} ${C})`);
  };

  const frame = (now: number) => {
    const s = sim.current;
    s.raf = 0;
    const o = latest.current;
    const dt = s.last ? Math.min(64, now - s.last) / 1000 : 1 / 60;
    s.last = now;
    stepCard(s, o.target, dt, o.damping);
    const settled = Math.abs(wrap180(o.target - s.h)) < 0.02 && Math.abs(s.v) < 0.08;
    if (settled) {
      s.h = o.target;
      s.v = 0;
    }
    paint();
    if (settled || !o.live) {
      s.last = 0;
      return;
    }
    s.raf = requestAnimationFrame(frame);
  };

  // Each new bearing: the card swings to it, or points at once with reduced motion.
  useEffect(() => {
    const s = sim.current;
    if (reduced) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.h = target;
      s.v = 0;
      paint();
      return;
    }
    if (inView && visible && !s.raf) s.raf = requestAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reduced, inView, visible]);

  useEffect(() => {
    const s = sim.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.last = 0;
    };
  }, []);

  const set = (next: number, commit: boolean) => {
    const t = wholeDegrees(next);
    if (t !== target) {
      if (value === undefined) setOwn(t);
      onValueChange?.(t);
    }
    if (commit) onValueCommit?.(t);
  };

  const inert = readOnly || disabled;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (inert) return;
    const n = e.shiftKey ? 10 : 1;
    const k = e.key;
    let next: number | null = null;
    if (k === "ArrowUp" || k === "ArrowRight") next = target + n;
    else if (k === "ArrowDown" || k === "ArrowLeft") next = target - n;
    else if (k === "PageUp") next = target + 10;
    else if (k === "PageDown") next = target - 10;
    else if (k === "Home") next = 0;
    else if (!e.altKey && !e.ctrlKey && !e.metaKey) {
      const cardinal = { n: 0, e: 90, s: 180, w: 270 }[k.toLowerCase()];
      if (cardinal !== undefined) next = cardinal;
    }
    if (next === null) return;
    e.preventDefault();
    set(next, true);
  };

  const angleAt = (x: number, y: number) => {
    const r = root.current!.getBoundingClientRect();
    return wrap360((Math.atan2(x - (r.left + r.width / 2), r.top + r.height / 2 - y) * 180) / Math.PI);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (inert || e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    if (d > r.width / 2) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointers cannot be captured.
    }
    drag.current = { id: e.pointerId, a: angleAt(e.clientX, e.clientY), start: target, turned: 0 };
    setHeld(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const a = angleAt(e.clientX, e.clientY);
    // Count the turn the short way round on every move, so whole turns add up; the card follows the finger.
    g.turned += wrap180(a - g.a);
    g.a = a;
    set(g.start - g.turned, false);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    setHeld(false);
    set(target, true);
  };

  const wind = windOf(target);

  return (
    <div
      ref={root}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={target}
      aria-valuetext={`${target} degrees, ${wind.long}`}
      aria-readonly={readOnly || undefined}
      aria-disabled={disabled || undefined}
      aria-describedby={inert ? undefined : descId}
      data-su-compass=""
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      // Capture taken away mid-drag (a dialog, the browser) ends the drag where it is.
      onLostPointerCapture={(e) => e.target === e.currentTarget && onPointerUp(e)}
      className={cn(
        "relative aspect-square w-full max-w-[280px] rounded-full select-none",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring focus-visible:outline-solid",
        !inert && "[touch-action:none]",
        inert ? (disabled ? "cursor-not-allowed opacity-60" : "cursor-default") : held ? "cursor-grabbing" : "cursor-grab",
        className,
      )}
      style={style}
    >
      <svg viewBox="0 0 200 200" aria-hidden="true" className="block size-full overflow-visible">
        {/* Bezel: a turned metal ring with a knurled grip, shaded from the upper left. */}
        <circle cx={C} cy={C} r={R_BEZEL} className="fill-[color-mix(in_oklab,var(--muted-foreground)_38%,var(--background))]" />
        <circle cx={C} cy={C} r={R_BEZEL} fill={`url(#${descId}-metal)`} />
        {/* The knurl turns with your hand at once; the card catches up through the liquid. */}
        <g transform={`rotate(${-target} ${C} ${C})`} className="stroke-[color-mix(in_oklab,var(--foreground)_45%,transparent)]">
          {KNURL.map((a) => (
            <line key={a} x1={C} y1={C - R_BEZEL + 1} x2={C} y2={C - R_BEZEL + 6} strokeWidth="1.1" transform={`rotate(${a} ${C} ${C})`} />
          ))}
        </g>
        <circle cx={C} cy={C} r={R_CARD + 6} className="fill-[color-mix(in_oklab,var(--foreground)_70%,var(--background))]" />
        {/* The card, floating; turned by the frame loop. */}
        <g ref={card} transform={`rotate(${-firstAngle} ${C} ${C})`}>
          <circle cx={C} cy={C} r={R_CARD} className="fill-card" />
          {TICKS.map((d) => (
            <line key={d} x1={C} y1={C - R_CARD + 1.5} x2={C} y2={C - R_CARD + (d % 30 === 0 ? 10 : d % 10 === 0 ? 7 : 4.5)} strokeWidth={d % 10 === 0 ? 1.1 : 0.6} className="stroke-foreground" transform={`rotate(${d} ${C} ${C})`} />
          ))}
          {NUMBERS.map((d) => (
            <text key={d} x={C} y={C - R_CARD + 19} textAnchor="middle" fontSize="7" className="fill-muted-foreground" transform={`rotate(${d} ${C} ${C})`}>
              {d}
            </text>
          ))}
          {CARDINALS.map(([d, t]) => (
            <text key={t} x={C} y={C - R_CARD + 32} textAnchor="middle" fontSize="17" fontWeight="800" className={t === "N" ? "fill-red-600 dark:fill-red-500" : "fill-foreground"} transform={`rotate(${d} ${C} ${C})`}>
              {t}
            </text>
          ))}
          {INTER.map(([d, t]) => (
            <text key={t} x={C} y={C - R_CARD + 28} textAnchor="middle" fontSize="8" fontWeight="600" className="fill-muted-foreground" transform={`rotate(${d} ${C} ${C})`}>
              {t}
            </text>
          ))}
          {/* A small rose at the centre, its north point red; the lit display covers it when shown. */}
          {!display && (
            <>
              <path d={`M${C} ${C - 26} L${C + 4.5} ${C - 4.5} L${C + 26} ${C} L${C + 4.5} ${C + 4.5} L${C} ${C + 26} L${C - 4.5} ${C + 4.5} L${C - 26} ${C} L${C - 4.5} ${C - 4.5} Z`} className="fill-[color-mix(in_oklab,var(--foreground)_14%,var(--card))]" />
              <path d={`M${C} ${C - 26} L${C + 4.5} ${C - 4.5} L${C - 4.5} ${C - 4.5} Z`} className="fill-red-600 dark:fill-red-500" />
            </>
          )}
        </g>
        {/* Lubber line: fixed, at the top. */}
        <path d={`M${C - 5} ${C - R_CARD - 7} L${C + 5} ${C - R_CARD - 7} L${C} ${C - R_CARD + 3} Z`} className="fill-amber-500" stroke="rgb(0 0 0 / 0.35)" strokeWidth="0.6" />
        {/* The hub over the pivot: fixed, it does not turn with the card. */}
        {!display && <circle cx={C} cy={C} r="5" className="fill-[color-mix(in_oklab,var(--muted-foreground)_55%,var(--background))]" stroke="rgb(0 0 0 / 0.3)" strokeWidth="0.6" />}
        {/* Glass: one soft highlight that never turns. */}
        <circle cx={C} cy={C} r={R_CARD + 6} fill={`url(#${descId}-glass)`} pointerEvents="none" />
        <defs>
          <radialGradient id={`${descId}-glass`} cx="0.32" cy="0.22" r="0.8">
            <stop offset="0" stopColor="white" stopOpacity="0.35" />
            <stop offset="0.45" stopColor="white" stopOpacity="0.04" />
            <stop offset="1" stopColor="black" stopOpacity="0.12" />
          </radialGradient>
          <linearGradient id={`${descId}-metal`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor="white" stopOpacity="0.55" />
            <stop offset="0.5" stopColor="white" stopOpacity="0" />
            <stop offset="1" stopColor="black" stopOpacity="0.3" />
          </linearGradient>
        </defs>
      </svg>
      {display && (
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 flex -translate-1/2 items-baseline gap-1 rounded-[5px] bg-[oklch(0.2_0.01_250)] px-2 py-1.5 font-mono text-[14px] leading-none text-[oklch(0.88_0.13_160)] shadow-[inset_0_1px_3px_rgb(0_0_0/0.8),0_1px_0_rgb(255_255_255/0.2)] tabular-nums">
          {String(target).padStart(3, "0")}°<span className="text-[10px] opacity-75">{wind.short}</span>
        </span>
      )}
      {!inert && (
        <span id={descId} className="sr-only">
          Arrow keys turn 1 degree, Shift for 10. Home or N points north; E, S and W point east, south and west.
        </span>
      )}
    </div>
  );
}
