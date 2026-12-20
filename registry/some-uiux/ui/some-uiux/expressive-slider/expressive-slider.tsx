"use client";
/** @registry name="expressive-slider" type="ui" title="Expressive Slider" description="A single value slider in three characters: wave (equaliser bars that swell into a crest at the value), bubble (a value bubble pops off the thumb and leans with the drag speed) and fluid (a thumbless pill whose fill glides behind a rounded cap and inverts the label it covers)." */
/* Adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/range-slider-wave.tsx, range-slider-bubble.tsx, range-slider-fluid.tsx and lib/hooks/use-slider.ts @3dab42e. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";

export type ExpressiveSliderVariant = "wave" | "bubble" | "fluid";

export interface ExpressiveSliderProps {
  /** wave: bars crest at the value. bubble: a track and thumb with a value bubble. fluid: a thumbless pill. Default "wave". */
  variant?: ExpressiveSliderVariant;
  /** Names the slider. Wave and bubble show it above the control; fluid prints it inside the pill. */
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  /** Every change, each step of a drag included. */
  onValueChange?: (value: number) => void;
  /** Once a drag is released, or after a key changes the value. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** PageUp, PageDown and Shift with an arrow move this far. Default a tenth of the range, on the step grid. */
  largeStep?: number;
  /** The readout, the bubble and aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Hide the readout (beside the label, or inside the fluid pill). The bubble still shows while dragging or using keys. */
  hideValue?: boolean;
  /** Wave only: how many bars, 8 to 64. Default 32. */
  bars?: number;
  /** Adds a hidden input for forms; a reset of that form puts the slider back to where it started. */
  name?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Wave: the drawing height (px) and the crest's width in bars. */
const WAVE_H = 56;
const SPREAD = 2.6;
/** Each character moves at its own pace: the crest a little underdamped so it wobbles as it travels, the thumb and fill critically damped. */
const POS_SPRING = {
  wave: { stiffness: 420, damping: 22, mass: 0.5 },
  bubble: { stiffness: 900, damping: 60 },
  fluid: { stiffness: 620, damping: 50 },
} as const;
const PRESS_SPRING = { stiffness: 520, damping: 32 };
/** Loose, so the bubble keeps leaning a beat after the hand stops. */
const LEAN_SPRING = { stiffness: 260, damping: 22, mass: 0.4 };
/** Drag speed (px/s) that gives the full lean, the lean's angle, and how long the bubble lingers after a release. */
const FULL_TILT = 900;
const TILT_DEG = 14;
const LINGER = 700;
/** The bubble variant's rail is inset by the thumb's radius each side, so the thumb at either end stays inside the box. */
const PAD = 10;
/** Forced colours drop the author backgrounds: the fluid fill keeps the system highlight so the value stays visible. */
const FORCED_FILL = "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const decimalsOf = (v: number) => {
  const s = String(v);
  return s.includes("e-") ? Number(s.split("e-")[1]) : (s.split(".")[1] ?? "").length;
};
/** Values in a right-to-left script read in their own direction; numbers and Latin text stay left to right in any page. */
const RTL_TEXT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

/** One wave bar at a given crest position: its end points (a round-capped line), and whether the fill has reached it. */
function waveBar(i: number, n: number, at: number, amp: number, stroke: number) {
  const head = (at / 100) * (n - 1);
  const d = i - head;
  const crest = Math.exp(-(d * d) / (2 * SPREAD * SPREAD));
  const length = Math.max(stroke, (0.2 + crest * amp) * WAVE_H);
  const half = (length - stroke) / 2;
  return { y1: (WAVE_H / 2 - half).toFixed(2), y2: (WAVE_H / 2 + half).toFixed(2), on: at > 0 && i <= Math.round(head) };
}
const strokeFor = (width: number, n: number) => clamp((width / n) * 0.55, 2, 8);

type Springs = { pos: SpringHandle; press: SpringHandle; lean: SpringHandle };

/**
 * One value, three characters. Wave: a row of bars swells into a crest at the value and the crest travels as it
 * changes. Bubble: a track and thumb; a value bubble pops off the thumb while dragging or using keys and leans with the
 * speed of the drag. Fluid: a thumbless pill, the whole of it is the control; the fill glides behind a rounded cap and
 * the label turns inverse where it is covered. Drag anywhere on the control; arrows step, Shift+arrows, PageUp and
 * PageDown take large steps, Home and End go to the ends. Every moving part is written as a transform or an SVG
 * attribute from closed-form springs, never React state per frame.
 */
export function ExpressiveSlider({
  variant = "wave",
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  formatValue,
  hideValue = false,
  bars = 32,
  name,
  disabled = false,
  id,
  className,
}: ExpressiveSliderProps) {
  const labelId = `${useId()}-label`;
  const step = stepProp > 0 ? stepProp : 1;
  const hi = Math.max(min, max);
  const span = hi - min || 1;
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const snap = (v: number) => clamp(Number((min + Math.round((v - min) / step) * step).toFixed(decimals)), min, hi);
  // Where the slider started: a form reset comes back here (for a controlled slider, the value it mounted with).
  const [start] = useState(() => snap(defaultValue ?? value ?? min));
  const [own, setOwn] = useState(start);
  const current = value === undefined ? own : clamp(value, min, hi);
  const format = formatValue ?? ((v: number) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  // A locked slider (min equal to max) shows its one value as full, not as an empty track that reads like zero.
  const pct = (v: number) => (hi === min ? 100 : ((v - min) / span) * 100);
  const count = clamp(Math.round(bars) || 32, 8, 64);

  const root = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLDivElement>(null);
  const pressEl = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const fillText = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLDivElement>(null);
  const dropText = useRef<HTMLDivElement>(null);
  const thumbLayer = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const labelEl = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const resetRef = useRef<() => void>(() => {});
  const bubbleShown = useRef(false);
  const lines = useRef<(SVGLineElement | null)[]>([]);
  /** Right to left: the control is mirrored as a whole, so everything below stays logical; only the pointer and the arrows flip. */
  const rtl = useRef(false);
  const width = useRef(1);
  const height = useRef(48);
  const bubbleWidth = useRef(0);
  const latest = useRef(current);
  // The server and first paint place everything here; afterwards only the springs write the moving parts.
  const [initialPct] = useState(() => pct(current));
  const goal = useRef(initialPct);
  const drag = useRef<number | null>(null);
  const linger = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const springs = useRef<Springs | null>(null);
  const paintRef = useRef<() => void>(() => {});
  const paintBubbleRef = useRef<() => void>(() => {});
  const [dragging, setDragging] = useState(false);
  const [keyed, setKeyed] = useState(false);
  const [lingering, setLingering] = useState(false);

  /** The bubble: centred on the thumb, held inside the component at both ends, leaning with the drag speed. */
  const paintBubble = () => {
    const s = springs.current;
    const a = anchor.current;
    if (!s || !a) return;
    const w = width.current;
    const half = bubbleWidth.current / 2;
    const lo = half - PAD;
    const top = w + PAD - half;
    const cx = lo > top ? w / 2 : clamp((clamp(s.pos.value, 0, 100) / 100) * w, lo, top);
    a.style.transform = `translate3d(${(cx - half).toFixed(2)}px, 0, 0)`;
    const lean = s.lean.value;
    if (bubble.current) bubble.current.style.transform = `rotate(${(-lean * TILT_DEG).toFixed(2)}deg) scale(${(1 + Math.abs(lean) * 0.16).toFixed(3)}, ${(1 - Math.abs(lean) * 0.1).toFixed(3)})`;
    // The bubble rides over the label row; where it would cover the label, the label steps back like the readout does.
    const labelBox = labelEl.current;
    if (labelBox) {
      let cover = false;
      if (bubbleShown.current && bubble.current) {
        const b = bubble.current.getBoundingClientRect();
        const l = labelBox.getBoundingClientRect();
        cover = b.left < l.right + 8 && b.right > l.left - 8 && b.top < l.bottom && b.bottom > l.top;
      }
      labelBox.style.opacity = cover ? "0" : "";
    }
  };

  /** Everything that moves with the value, from the springs' current values. */
  const paint = () => {
    const s = springs.current;
    if (!s) return;
    const at = clamp(s.pos.value, 0, 100);
    const press = prefersReducedMotion() ? 0 : s.press.value;
    if (variant === "wave") {
      const stroke = strokeFor(width.current, count);
      const amp = 0.58 + 0.2 * s.press.value;
      lines.current.forEach((el, i) => {
        if (!el) return;
        const b = waveBar(i, count, s.pos.value, amp, stroke);
        el.setAttribute("y1", b.y1);
        el.setAttribute("y2", b.y2);
        el.setAttribute("stroke-width", stroke.toFixed(2));
        el.toggleAttribute("data-on", b.on);
      });
      return;
    }
    if (variant === "fluid") {
      // The fill is a full-width capsule slid in from the start; its rounded end is the liquid cap. Shorter than one
      // pill height, the pill's own rounded start would cut it into a lens, so there a round drop stands in for it,
      // growing from a dot at the start into a full circle, the exact shape the capsule has when it takes over.
      const w = width.current;
      const h = Math.min(height.current, w);
      const x = (at / 100) * w;
      const small = x < h;
      const k = small ? x / h : 1;
      const shown = small && k >= 0.02;
      // Each copy of the label inside a fill takes the exact inverse of its fill (--su-ki), so it stays put glyph for glyph.
      const c = control.current;
      if (c) {
        c.style.setProperty("--su-at", at.toFixed(3));
        c.style.setProperty("--su-k", k.toFixed(4));
        c.style.setProperty("--su-ki", shown ? (1 / k).toFixed(4) : "1");
      }
      if (fill.current) fill.current.style.opacity = small ? "0" : "";
      if (drop.current) drop.current.style.opacity = shown ? "" : "0";
      if (dropText.current) dropText.current.style.width = `${w}px`;
      if (pressEl.current) pressEl.current.style.transform = press ? `scale(${(1 + press * 0.03).toFixed(4)})` : "";
      return;
    }
    if (fill.current) fill.current.style.transform = `translate3d(${(at - 100).toFixed(3)}%, 0, 0)`;
    if (thumbLayer.current) thumbLayer.current.style.transform = `translate3d(${(at - 100).toFixed(3)}%, 0, 0)`;
    // The lean follows the thumb's own speed, so it eases off as the thumb settles and stands upright at rest.
    const speed = (s.pos.velocity / 100) * width.current;
    s.lean.set(prefersReducedMotion() ? 0 : clamp(speed / FULL_TILT, -1, 1));
    paintBubble();
  };

  useLayoutEffect(() => {
    paintRef.current = paint;
    paintBubbleRef.current = paintBubble;
  });

  useLayoutEffect(() => {
    const pos = createSpring(goal.current, { config: POS_SPRING[variant], onUpdate: () => paintRef.current() });
    const press = createSpring(0, { config: PRESS_SPRING, onUpdate: () => paintRef.current() });
    const lean = createSpring(0, { config: LEAN_SPRING, onUpdate: () => paintBubbleRef.current() });
    springs.current = { pos, press, lean };
    if (root.current) rtl.current = getComputedStyle(root.current).direction === "rtl";
    const box = control.current?.getBoundingClientRect();
    width.current = box?.width || 1;
    height.current = box?.height || 48;
    if (variant === "bubble") width.current = Math.max(1, width.current - 2 * PAD);
    paintRef.current();
    return () => {
      for (const sp of [pos, press, lean]) sp.stop();
      springs.current = null;
    };
    // One set of springs per character; paint reads refs only.
  }, [variant]);

  // A new bar count mounts new bars at the first-render shape: repaint them at once.
  useLayoutEffect(() => {
    paintRef.current();
  }, [count]);

  useEffect(() => {
    const el = control.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect.width || 1;
      width.current = variant === "bubble" ? Math.max(1, w - 2 * PAD) : w;
      height.current = entry?.contentRect.height || 48;
      paintRef.current();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [variant]);
  useEffect(() => () => clearTimeout(linger.current), []);

  // Every value, from a drag, a key or the props, springs the drawing there from wherever it is.
  useLayoutEffect(() => {
    latest.current = current;
    const s = springs.current;
    const target = pct(current);
    if (!s || goal.current === target) return;
    goal.current = target;
    s.pos.set(target);
  });

  const text = format(current);
  const showBubble = variant === "bubble" && (dragging || keyed || lingering);
  // The bubble's width decides how far it may slide before it holds at an edge.
  useLayoutEffect(() => {
    if (variant !== "bubble") return;
    bubbleWidth.current = bubble.current?.offsetWidth ?? 0;
    bubbleShown.current = showBubble;
    paintBubbleRef.current();
  }, [text, showBubble, variant]);

  const emit = (next: number) => {
    if (latest.current === next) return;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  // A reset of the form the hidden input belongs to.
  useLayoutEffect(() => {
    resetRef.current = () => {
      if (latest.current === start) return;
      emit(start);
      onValueCommit?.(start);
    };
  });
  useEffect(() => {
    const f = input.current?.form;
    if (!f) return;
    const onReset = () => resetRef.current();
    f.addEventListener("reset", onReset);
    return () => f.removeEventListener("reset", onReset);
  }, [name]);

  const readDirection = () => {
    if (root.current) rtl.current = getComputedStyle(root.current).direction === "rtl";
  };

  const valueAtPointer = (clientX: number) => {
    const r = control.current?.getBoundingClientRect();
    if (!r) return latest.current;
    const inset = variant === "bubble" ? PAD : 0;
    const w = Math.max(1, r.width - 2 * inset);
    const x = rtl.current ? r.right - inset - clientX : clientX - r.left - inset;
    return snap(min + clamp(x / w, 0, 1) * span);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || !e.isPrimary || !springs.current) return;
    readDirection();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = e.pointerId;
    setDragging(true);
    clearTimeout(linger.current);
    setLingering(false);
    slider.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    springs.current.press.set(1);
    emit(valueAtPointer(e.clientX));
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // Disabled mid-drag: the value holds until the pointer is released.
    if (drag.current !== e.pointerId || disabled) return;
    emit(valueAtPointer(e.clientX));
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current !== e.pointerId) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    springs.current?.press.set(0);
    setDragging(false);
    if (variant === "bubble") {
      setLingering(true);
      linger.current = setTimeout(() => setLingering(false), LINGER);
    }
    onValueCommit?.(latest.current);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const now = latest.current;
    const large = largeStep ?? Math.max(step, snap(min + span / 10) - min);
    readDirection();
    // In a right-to-left page the control runs from the right, so ArrowLeft moves toward the end.
    const forward = rtl.current ? -step : step;
    const moves: Record<string, number> = { ArrowRight: forward, ArrowUp: step, ArrowLeft: -forward, ArrowDown: -step, PageUp: large, PageDown: -large };
    let wanted: number;
    if (e.key === "Home") wanted = min;
    else if (e.key === "End") wanted = hi;
    else if (e.key in moves) wanted = now + (e.shiftKey && e.key.startsWith("Arrow") ? Math.sign(moves[e.key]!) * large : moves[e.key]!);
    else return;
    e.preventDefault();
    setKeyed(true);
    const next = snap(wanted);
    if (next === now) return;
    emit(next);
    onValueCommit?.(next);
  };

  const handlers = {
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
    onLostPointerCapture: onPointerEnd,
    // Keeps a press from selecting text or moving focus anywhere but the slider.
    onMouseDown: (e: { preventDefault(): void }) => e.preventDefault(),
  };
  const cursor = disabled ? "cursor-not-allowed" : dragging ? "cursor-grabbing" : "cursor-pointer";

  const sliderProps = {
    ref: slider,
    role: "slider",
    tabIndex: disabled ? -1 : 0,
    "aria-labelledby": labelId,
    "aria-valuemin": min,
    "aria-valuemax": hi,
    "aria-valuenow": current,
    "aria-valuetext": text,
    "aria-orientation": "horizontal" as const,
    "aria-disabled": disabled || undefined,
    onKeyDown,
    onBlur: () => setKeyed(false),
  };

  const header = variant !== "fluid" && (
    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-[13px]">
      <span ref={labelEl} id={labelId} className="min-w-0 font-medium transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)">
        {label}
      </span>
      {!hideValue && (
        <span
          aria-hidden="true"
          dir={RTL_TEXT.test(text) ? "rtl" : "ltr"}
          className={cn("text-muted-foreground tabular-nums transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", showBubble && "opacity-0")}
        >
          {text}
        </span>
      )}
    </div>
  );

  // The bars only carry the first-paint shape; the springs write them after that, so a value change (every step of a
  // drag) skips reconciling them.
  const waveBars = useMemo(() => {
    if (variant !== "wave") return null;
    const stroke = strokeFor(320, count);
    return (
      <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" height={WAVE_H}>
        {Array.from({ length: count }, (_, i) => {
          const b = waveBar(i, count, initialPct, 0.58, stroke);
          const x = `${(((i + 0.5) / count) * 100).toFixed(3)}%`;
          return (
            <line
              key={i}
              ref={(el) => void (lines.current[i] = el)}
              x1={x}
              x2={x}
              y1={b.y1}
              y2={b.y2}
              strokeWidth={stroke}
              strokeLinecap="round"
              data-on={b.on || undefined}
              className="stroke-[color-mix(in_srgb,var(--foreground)_30%,transparent)] transition-[stroke] duration-(--su-dur-fast) ease-(--su-ease-out) data-on:stroke-primary forced-colors:stroke-[CanvasText] data-on:forced-colors:stroke-[Highlight]"
            />
          );
        })}
      </svg>
    );
  }, [variant, count, initialPct]);

  let body: ReactNode;
  if (variant === "wave") {
    body = (
      <div {...handlers} ref={control} className={cn("relative h-14 touch-pan-y select-none [-webkit-tap-highlight-color:transparent] rtl:-scale-x-100", cursor)}>
        {waveBars}
        <div {...sliderProps} className={cn("absolute -inset-x-1 inset-y-0 rounded-[10px] outline-none", focusRing)} />
      </div>
    );
  } else if (variant === "bubble") {
    body = (
      // The bubble floats up over the label row while it shows, so no room is held for it at rest.
      <div {...handlers} ref={control} className={cn("relative h-9 touch-pan-y select-none [-webkit-tap-highlight-color:transparent] rtl:-scale-x-100", cursor)}>
        <div className="absolute inset-x-2.5 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_11%,transparent)] forced-colors:outline forced-colors:outline-1">
          <div
            ref={fill}
            className="absolute inset-0 rounded-full bg-primary will-change-transform forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none"
            style={{ transform: `translate3d(${initialPct - 100}%, 0, 0)` }}
          />
        </div>
        <div className="pointer-events-none absolute inset-x-2.5 inset-y-0">
          <span ref={anchor} aria-hidden="true" className="absolute bottom-[calc(50%+17px)] left-0 flex will-change-transform">
            <span
              data-show={showBubble || undefined}
              className={cn(
                "flex origin-bottom translate-y-1.5 scale-50 opacity-0 transition-[opacity,scale,translate] duration-100 ease-(--su-ease-out)",
                "data-show:translate-y-0 data-show:scale-100 data-show:opacity-100 data-show:duration-(--su-dur-glide) data-show:ease-(--su-ease-glide)",
                "motion-reduce:translate-y-0 motion-reduce:scale-100",
              )}
            >
              <span
                ref={bubble}
                className="relative inline-flex h-6 origin-[50%_125%] items-center rounded-full bg-primary px-2.5 text-[12px] font-medium whitespace-nowrap text-primary-foreground tabular-nums shadow-[0_2px_8px_rgb(0_0_0/0.18)] will-change-transform forced-colors:outline forced-colors:outline-1"
              >
                <span aria-hidden="true" className="absolute -bottom-1 left-1/2 size-2.5 -translate-x-1/2 rotate-45 rounded-[3px] bg-primary forced-colors:hidden" />
                {/* Counter-mirrored, so the value reads normally inside the mirrored control. */}
                <span dir={RTL_TEXT.test(text) ? "rtl" : "ltr"} className="relative inline-block rtl:-scale-x-100">
                  {text}
                </span>
              </span>
            </span>
          </span>
          <div ref={thumbLayer} className="absolute inset-0 will-change-transform" style={{ transform: `translate3d(${initialPct - 100}%, 0, 0)` }}>
            <div
              {...sliderProps}
              className={cn(
                "pointer-events-auto absolute top-1/2 right-0 size-5 translate-x-1/2 -translate-y-1/2 touch-pan-y rounded-full border-2 border-primary bg-card",
                "shadow-[0_1px_3px_rgb(0_0_0/0.2),0_2px_8px_rgb(0_0_0/0.08)]",
                "transition-[scale] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                // A generous invisible hit area for fingertips.
                "before:absolute before:-inset-3 before:rounded-full",
                dragging && "scale-[1.25] motion-reduce:scale-100",
                focusRing,
              )}
            />
          </div>
        </div>
      </div>
    );
  } else {
    const row = (labelled: boolean) => (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-between gap-3 px-5 text-sm font-medium">
        <span id={labelled ? labelId : undefined} className="min-w-0 truncate">
          {label}
        </span>
        {!hideValue && (
          <span dir={RTL_TEXT.test(text) ? "rtl" : "ltr"} className="shrink-0 tabular-nums">
            {text}
          </span>
        )}
      </div>
    );
    body = (
      <div ref={pressEl} className="will-change-transform">
        {/* Not mirrored like the other variants: the label rows must stay in the page's own direction. The paint writes
            only direction-free numbers (--su-at, --su-k, --su-ki); the classes below turn them into moves toward the
            inline start, so a right-to-left page fills from the right. */}
        <div
          {...handlers}
          ref={control}
          className={cn("relative h-12 touch-pan-y select-none [-webkit-tap-highlight-color:transparent]", cursor)}
          style={{ "--su-at": initialPct, "--su-k": 1, "--su-ki": 1 } as CSSProperties}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)] text-foreground forced-colors:outline forced-colors:outline-1 forced-colors:-outline-offset-1"
          >
            {row(true)}
            {/* The fill slides in from the start; its rounded end is the liquid cap. The copy of the label inside it slides
                back by the same amount, so it stays put and lines up glyph for glyph with the one underneath. */}
            <div
              ref={fill}
              className={cn(
                "absolute inset-0 overflow-hidden rounded-full bg-primary text-primary-foreground will-change-transform [translate:calc((var(--su-at)_-_100)_*_1%)_0] rtl:[translate:calc((100_-_var(--su-at))_*_1%)_0]",
                FORCED_FILL,
              )}
              // Server HTML cannot size the drop, so a fill shorter than about a pill height waits for the first paint.
              style={{ opacity: initialPct < 15 ? 0 : undefined }}
            >
              <div ref={fillText} className="absolute inset-0 will-change-transform [translate:calc((100_-_var(--su-at))_*_1%)_0] rtl:[translate:calc((var(--su-at)_-_100)_*_1%)_0]">
                {row(false)}
              </div>
            </div>
            <div
              ref={drop}
              className={cn("absolute start-0 top-0 size-12 origin-[0_50%] overflow-hidden rounded-full bg-primary text-primary-foreground will-change-transform [scale:var(--su-k)] rtl:origin-[100%_50%]", FORCED_FILL)}
              style={{ opacity: 0 }}
            >
              <div ref={dropText} className="absolute inset-y-0 start-0 w-0 origin-[0_50%] will-change-transform [scale:var(--su-ki)] rtl:origin-[100%_50%]">
                {row(false)}
              </div>
            </div>
          </div>
          <div {...sliderProps} className={cn("absolute inset-0 rounded-full outline-none", focusRing)} />
        </div>
      </div>
    );
  }

  return (
    // role=group + aria-disabled marks the dimmed readout as inactive UI (WCAG exempts it from contrast).
    <div
      ref={root}
      id={id}
      role={disabled ? "group" : undefined}
      aria-disabled={disabled || undefined}
      data-variant={variant}
      data-dragging={dragging || undefined}
      className={cn("grid w-full min-w-0 gap-2", disabled && "opacity-50", className)}
    >
      {header}
      {body}
      {name && <input ref={input} type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  );
}

export default ExpressiveSlider;
