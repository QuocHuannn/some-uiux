"use client";
/** @registry name="ruler-slider" type="ui" title="Ruler Slider" description="A precise value input shaped like a tape measure: a ruler of ticks slides under a fixed needle. Drag it 1:1, flick it and it coasts onto a tick, pull it past an end and it rubber-bands back, or tap a tick to glide it over. The readout rolls each digit as the tape passes." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/ruler-slider/ruler-slider.tsx via https://uiarc.dev/r/ruler-slider.json (fetched 2026-12-15).

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { isSettled, prefersReducedMotion, rubberBand, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";

export interface RulerSliderProps {
  /** Visible label above the readout; it also names the control. */
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  /** Every tick that passes the needle, during a drag or a coast included. */
  onValueChange?: (value: number) => void;
  /** Once the tape comes to rest after a drag, a flick, a tap, a key or a scroll. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  /** The value of one small tick. The tape always rests on a tick. */
  step?: number;
  /** PageUp, PageDown and Shift with an arrow move this far. Default one labelled tick. */
  largeStep?: number;
  /** Small ticks between labelled ticks. */
  majorEvery?: number;
  /** Pixels between small ticks. Wider spacing gives finer control. */
  spacing?: number;
  /** The readout and the spoken value. */
  formatValue?: (value: number) => string;
  /** The tick labels. Default the number with only the decimals the label spacing needs (30, 35, 40). */
  formatTick?: (value: number) => string;
  /** Shown after the readout and spoken with the value, such as "cm". */
  unit?: string;
  /** Adds a hidden input for forms. */
  name?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Px the tape may be pulled past an end, and how far a press may wander before it is a drag rather than a tap. */
const STRETCH = 44;
const TAP_SLOP = 4;
/** Flick momentum: a scroll-like throw that projects about 0.4s of the release speed and eases onto a tick. */
const POWER = 0.42;
const TIME_CONSTANT = 260;
/** Keys and taps glide on a critically damped spring that keeps any speed already in the tape. */
const GLIDE: SpringConfig = { stiffness: 685, damping: 52 };
/** The band that pulls a tape thrown past an end back home: a slight bounce, it is the point. */
const HOME: SpringConfig = { stiffness: 110, damping: 19 };
/** A coast that runs into an end hits it on a firm spring. */
const WALL: SpringConfig = { stiffness: 420, damping: 36 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const decimalsOf = (v: number) => {
  const s = String(v);
  return s.includes("e-") ? Number(s.split("e-")[1]) : (s.split(".")[1] ?? "").length;
};
const isDigit = (c: string) => c >= "0" && c <= "9";
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Digits keyed by place from the right, so a column keeps its identity as the number grows. Each column is a strip of
 * 0–9 that slides to its digit on a CSS transition, so a tape passing many ticks retargets the strip instead of
 * restarting it.
 */
function Rolling({ text }: { text: string }) {
  const chars = [...text];
  let place = chars.filter(isDigit).length;
  let run = 0;
  return (
    <span className="inline-flex">
      {chars.map((c) => {
        const digit = isDigit(c);
        const key = digit ? `d${--place}` : `s${place}-${run++}`;
        if (digit) run = 0;
        return digit ? (
          <span key={key} className="relative inline-block h-[1.1em] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_12%,#000_88%,transparent)]">
            <span className="invisible block">0</span>
            <span
              className="absolute inset-x-0 top-0 flex flex-col text-center transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none"
              style={{ transform: `translateY(${-Number(c) * 1.1}em)` }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="h-[1.1em]">
                  {d}
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span key={key} className="inline-block whitespace-pre">
            {c}
          </span>
        );
      })}
    </span>
  );
}

/** Values in a right-to-left script read in their own direction; numbers and Latin text stay left to right in any page. */
const RTL_TEXT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

type Drag = { id: number; x: number; from: number; moved: boolean; samples: { t: number; v: number }[] };

/**
 * A tape measure for one number. The tape is drawn from a float position under the needle and moved by transform only;
 * whole ticks are committed as they pass the needle, so the readout rolls along. Drag 1:1; release with speed and the
 * tape coasts (exponential decay) onto the tick the throw projects, hitting an end on a firm spring; pull past an end
 * and it stretches with growing resistance, then springs home with the release speed; tap a tick to glide it to the
 * needle. Arrows step one tick, Shift+arrows, PageUp and PageDown one labelled tick, Home and End go to the ends, and a
 * horizontal trackpad scroll moves the tape. Reduced motion lands every move at once.
 */
export function RulerSlider({
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  majorEvery: majorProp = 10,
  spacing = 10,
  formatValue,
  formatTick,
  unit,
  name,
  disabled = false,
  id,
  className,
}: RulerSliderProps) {
  const labelId = `${useId()}-label`;
  const step = stepProp > 0 ? stepProp : 1;
  const majorEvery = Math.max(1, Math.round(majorProp));
  const hi = Math.max(min, max);
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const perUnit = spacing / step;
  const snap = (v: number) => clamp(Number((min + Math.round((v - min) / step) * step).toFixed(decimals)), min, hi);
  const [own, setOwn] = useState(() => snap(defaultValue ?? min));
  const current = value === undefined ? own : snap(value);
  const format = formatValue ?? ((v: number) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const large = largeStep ?? step * majorEvery;
  const majorStep = step * majorEvery;

  const viewport = useRef<HTMLDivElement>(null);
  const tape = useRef<HTMLDivElement>(null);
  const latest = useRef(current);
  const drag = useRef<Drag | null>(null);
  /** The value under the needle as a float, its speed (units per second) and the frame loop moving it. */
  const pos = useRef(current);
  const vel = useRef(0);
  const raf = useRef(0);
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  // The server and first paint place the tape here; afterwards only `paint` writes its transform, so React never rewrites it mid drag.
  const [initialX] = useState(() => -(current - min) * perUnit);

  const paint = (at: number) => {
    pos.current = at;
    if (tape.current) tape.current.style.transform = `translate3d(${(-(at - min) * perUnit).toFixed(2)}px, 0, 0)`;
  };

  const emit = (next: number) => {
    if (latest.current === next) return;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const stop = () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  };

  const settle = (at: number, commit: boolean) => {
    stop();
    vel.current = 0;
    paint(at);
    const next = snap(at);
    emit(next);
    if (commit) onValueCommit?.(next);
  };

  /**
   * Runs the tape on frames: a spring toward `target`, or with `decay` an exponential coast toward it from `from`.
   * A coast that projects past an end runs toward its ideal point until it crosses the end, then the wall spring takes
   * over with the speed it had. Every tick passing the needle is emitted, so the readout rolls with the tape.
   */
  const run = (target: number, cfg: SpringConfig, opts: { velocity?: number; decay?: { from: number; ideal: number }; coast?: boolean; commit?: boolean } = {}) => {
    stop();
    const commit = opts.commit ?? true;
    if (prefersReducedMotion()) return settle(clamp(target, min, hi), commit);
    const rest = step / 200;
    let s = { x: pos.current, v: opts.velocity ?? vel.current };
    let mode: "spring" | "decay" = opts.decay ? "decay" : "spring";
    let goal = target;
    let spring = cfg;
    const t0 = performance.now();
    let last = t0;
    const tick = (now: number) => {
      if (mode === "decay" && opts.decay) {
        const { from, ideal } = opts.decay;
        const e = Math.exp(-(now - t0) / TIME_CONSTANT);
        const x = ideal - (ideal - from) * e;
        const v = ((ideal - from) / (TIME_CONSTANT / 1000)) * e;
        if (x < min || x > hi) {
          // The coast reached an end: the wall spring takes it from here, speed and all.
          mode = "spring";
          goal = clamp(x, min, hi);
          s = { x: goal, v };
          spring = WALL;
        } else if (Math.abs(ideal - x) < rest) {
          return settle(ideal, commit);
        } else s = { x, v };
      } else {
        s = stepSpring(s, goal, now - last, spring);
        if (isSettled(s, goal, { ...spring, rest })) return settle(goal, commit);
      }
      last = now;
      vel.current = s.v;
      paint(s.x);
      if (opts.coast) emit(snap(s.x));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const glideTo = (next: number, commit = true) => {
    emit(next);
    run(next, GLIDE, { commit });
  };

  // A value from outside (a reset, a linked field) moves the tape there. Values this tape emitted are already under the needle.
  useLayoutEffect(() => {
    if (current === latest.current) return;
    latest.current = current;
    if (drag.current) return;
    run(current, GLIDE, { commit: false });
  });
  // A new spacing, step or range redraws the tape under the same value.
  useLayoutEffect(() => {
    paint(pos.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perUnit, min]);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      clearTimeout(wheelTimer.current);
    },
    [],
  );

  // A horizontal trackpad scroll moves the tape; vertical scrolling is left to the page.
  useEffect(() => {
    const el = viewport.current;
    if (!el || disabled) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      stop();
      const next = clamp(pos.current + e.deltaX / perUnit, min, hi);
      paint(next);
      emit(snap(next));
      clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(() => glideTo(snap(pos.current)), 120);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    // Grabbing a coasting tape catches it where it is, like a finger on a spinning wheel.
    stop();
    vel.current = 0;
    drag.current = { id: e.pointerId, x: e.clientX, from: pos.current, moved: false, samples: [{ t: e.timeStamp, v: pos.current }] };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < TAP_SLOP) return;
      d.moved = true;
      setDragging(true);
    }
    const raw = d.from - dx / perUnit;
    const edge = clamp(raw, min, hi);
    const placed = prefersReducedMotion() ? edge : edge + rubberBand((raw - edge) * perUnit * 0.55, STRETCH) / perUnit;
    paint(placed);
    d.samples.push({ t: e.timeStamp, v: placed });
    if (d.samples.length > 6) d.samples.shift();
    emit(snap(edge));
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (!d.moved) {
      // A tap glides the tape so the tapped tick comes to the needle.
      if (e.type !== "pointerup") return glideTo(snap(pos.current), false);
      const r = viewport.current?.getBoundingClientRect();
      if (r) glideTo(snap(pos.current + (e.clientX - (r.left + r.width / 2)) / perUnit));
      return;
    }
    const first = d.samples[0]!;
    const last = d.samples.at(-1)!;
    const elapsed = (last.t - first.t) / 1000;
    const velocity = e.type === "pointerup" && elapsed > 0.008 && e.timeStamp - last.t < 60 ? (last.v - first.v) / elapsed : 0;
    const release = pos.current;
    // Past an end the band pulls the tape home with the speed it was thrown at.
    if (release < min || release > hi) return run(clamp(release, min, hi), HOME, { velocity, coast: true });
    const ideal = snap(release + POWER * velocity);
    if (ideal === snap(release)) return run(ideal, GLIDE, { velocity, coast: true });
    // A throw toward an end projects past it; the coast runs toward the unclamped point and the wall catches it.
    const past = release + POWER * velocity;
    run(ideal, GLIDE, { coast: true, decay: { from: release, ideal: past < min || past > hi ? past : ideal } });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const now = latest.current;
    const moves: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: large, PageDown: -large };
    let wanted: number;
    if (e.key === "Home") wanted = min;
    else if (e.key === "End") wanted = hi;
    else if (e.key in moves) wanted = now + (e.shiftKey && e.key.startsWith("Arrow") ? Math.sign(moves[e.key]!) * large : moves[e.key]!);
    else return;
    e.preventDefault();
    const next = snap(wanted);
    if (next === now) return;
    glideTo(next);
  };

  const text = format(current);
  // Tick labels carry only the decimals their own spacing needs, so a half-kilo scale reads 30, 35, 40.
  const tickFormat = formatTick ?? ((v: number) => v.toLocaleString("en-US", { maximumFractionDigits: decimalsOf(Number(majorStep.toFixed(decimals))) }));
  const majorPx = spacing * majorEvery;
  const majorCount = Math.floor((hi - min) / majorStep + 1e-9) + 1;
  const reach = Math.ceil(1600 / majorPx) + 1;
  // Labels near the needle only, so a long tape does not mount thousands of them; the window follows the committed value.
  const centre = Math.round((current - min) / majorStep);
  const from = Math.max(0, centre - reach);
  const to = Math.min(majorCount - 1, centre + reach);
  const majors: { index: number; value: number }[] = [];
  for (let i = from; i <= to; i++) majors.push({ index: i, value: Number((min + i * majorStep).toFixed(decimals)) });
  const tapeStyle = {
    "--su-ruler-step": `${spacing}px`,
    "--su-ruler-major": `${majorPx}px`,
    "--su-ruler-half": majorEvery % 2 === 0 ? `${majorPx / 2}px` : "0px",
    width: (hi - min) * perUnit + 1,
    transform: `translate3d(${initialX}px, 0, 0)`,
  } as CSSProperties;

  return (
    <div
      id={id}
      role={disabled ? "group" : undefined}
      aria-disabled={disabled || undefined}
      className={cn("grid w-full min-w-0 justify-items-center gap-1 text-[13px] select-none", disabled && "opacity-50", className)}
    >
      <span id={labelId} className="max-w-full text-center text-muted-foreground">
        {label}
      </span>
      <div aria-hidden="true" dir={RTL_TEXT.test(text) ? "rtl" : "ltr"} className="mb-3 inline-flex max-w-full items-baseline gap-[.3em] text-2xl leading-[1.1] font-medium tabular-nums">
        <Rolling text={text} />
        {unit && <span className="text-[15px] text-muted-foreground">{unit}</span>}
      </div>
      {/* The tape is a physical scale: it runs left to right in every writing direction. */}
      <div
        ref={viewport}
        dir="ltr"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={labelId}
        aria-valuemin={min}
        aria-valuemax={hi}
        aria-valuenow={current}
        aria-valuetext={unit ? `${text} ${unit}` : text}
        aria-orientation="horizontal"
        aria-disabled={disabled || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        onKeyDown={onKeyDown}
        className={cn(
          "relative h-[72px] w-full touch-pan-y overflow-hidden rounded-xl border bg-card [-webkit-tap-highlight-color:transparent]",
          "[--su-ruler-tick:color-mix(in_srgb,var(--foreground)_22%,transparent)] [--su-ruler-tick-major:color-mix(in_srgb,var(--foreground)_50%,transparent)]",
          // Hairlines on a dark card need more ink to read at the same weight.
          "dark:[--su-ruler-tick:color-mix(in_srgb,var(--foreground)_34%,transparent)] dark:[--su-ruler-tick-major:color-mix(in_srgb,var(--foreground)_62%,transparent)]",
          disabled ? "cursor-not-allowed" : dragging ? "cursor-grabbing" : "cursor-grab",
          focusRing,
        )}
      >
        {/* Ticks fade toward the edges, so the eye stays on the needle and the tape reads as running on past view. */}
        <div className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,#000_22%,#000_78%,transparent)]">
          <div ref={tape} className="absolute inset-y-0 left-[calc(50%-.5px)] will-change-transform" style={tapeStyle}>
            <span
              className="absolute inset-x-0 top-0 h-7 bg-repeat-x"
              style={{
                backgroundImage:
                  "linear-gradient(to right, var(--su-ruler-tick-major) 0 1px, transparent 1px), linear-gradient(to right, var(--su-ruler-tick) 0 1px, transparent 1px), linear-gradient(to right, var(--su-ruler-tick) 0 1px, transparent 1px)",
                backgroundSize: "var(--su-ruler-major) 1.75rem, var(--su-ruler-half) 1.25rem, var(--su-ruler-step) .75rem",
              }}
            />
            {majors.map((m) => (
              <span key={m.index} className="pointer-events-none absolute top-9 -translate-x-1/2 text-[11.5px] whitespace-nowrap text-muted-foreground tabular-nums" style={{ left: m.index * majorPx }}>
                {tickFormat(m.value)}
              </span>
            ))}
          </div>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute top-0 left-[calc(50%-1px)] h-9 w-0.5 rounded-b-full bg-primary" />
      </div>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  );
}

export default RulerSlider;
