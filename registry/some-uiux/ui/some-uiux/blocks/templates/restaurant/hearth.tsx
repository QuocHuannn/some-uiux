"use client";
/** @registry part-of="template-restaurant" */

/**
 * Hearth: tonight's fire as a chart you sit down at. The curve is the temperature through the service, the bed under it
 * is drawn live, and one knob rides the curve from start time to start time. Press or drag anywhere on the fire, or use
 * the arrow keys. A touch that turns into a
 * page scroll moves nothing. It draws only while on screen in a visible tab, and holds one frame under reduced motion.
 * Under the canvas lies a still drawing of the same fire: it is what shows before the first frame, without WebGL2, and
 * while the GPU has taken the context away.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SAMPLES, createHearth, type HearthRenderer } from "./hearth-shader";
import { HearthStill } from "./hearth-still";
import type { Fire, RestaurantWords, Slot } from "./restaurant-data";
import { degreesAt, fireCurve, minutes, shown, stageAt } from "./restaurant-utils";

/** The peak of the curve sits this far up the drawing; the rest is headroom for the knob's label. */
const HEAD = 0.94;
const FPS = 30;
const MAX_PIXELS = 900_000;
/** A finger that has moved this far sideways is choosing a time, not scrolling. */
const SLOP = 6;

export interface HearthProps {
  fire: Fire;
  /** The start times on the axis. */
  seatings: readonly Slot[];
  /** The start time the knob stands on, "HH:MM". */
  value: string;
  onValueChange: (time: string) => void;
  /** Names the slider, e.g. "Sit down at, Wednesday 23 December". */
  label: string;
  words: RestaurantWords;
  /** Until the book has answered, no start time is drawn as full. */
  loading?: boolean;
  className?: string;
}

export function Hearth({ fire, seatings, value, onValueChange, label, words: w, loading, className }: HearthProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const renderer = useRef<HearthRenderer | null>(null);
  const [drawn, setDrawn] = useState(false);
  const { live, reduced } = useLive(root);

  const curve = useMemo(() => fireCurve(fire), [fire]);
  const span = curve.to - curve.from;
  const xOf = (m: number) => (m - curve.from) / span;
  const heightAt = (m: number) => (curve.at(m) / curve.peak) * HEAD;

  const now = minutes(value);
  const x = xOf(now);
  const y = heightAt(now);
  const index = Math.max(0, seatings.findIndex((s) => s.time === value));
  const degrees = w.degrees(degreesAt(curve, now));
  const stage = stageAt(fire, now);
  const current = seatings[index];

  // Held steady, so the still drawing is worked out once per fire.
  const share = useCallback((t: number) => (curve.at(curve.from + t * span) / curve.peak) * HEAD, [curve, span]);
  const outline = useMemo(() => {
    const n = 96;
    return Array.from({ length: n + 1 }, (_, i) => [i / n, 1 - (curve.at(curve.from + (span * i) / n) / curve.peak) * HEAD] as const);
  }, [curve, span]);
  const clip = `polygon(0% 100%, ${outline.map(([a, b]) => `${(a * 100).toFixed(2)}% ${(b * 100).toFixed(2)}%`).join(", ")}, 100% 100%)`;
  const line = outline.map(([a, b], i) => `${i ? "L" : "M"}${(a * 1000).toFixed(1)} ${(b * 1000).toFixed(1)}`).join("");

  // The knob's place, read by the frame loop without restarting it; the light eases after it.
  const goal = useRef(x);
  const lit = useRef(x);
  useEffect(() => {
    goal.current = x;
    if (reduced) {
      lit.current = x;
      renderer.current?.draw(clockAt.current, x);
    }
  }, [x, reduced]);

  /** Seconds on the fire's clock, kept so a resize redraws the frame that was showing. */
  const clockAt = useRef(4);
  // The curve goes to the shader on its own, so new data does not rebuild the renderer.
  const heights = useRef(new Float32Array(SAMPLES));
  useEffect(() => {
    for (let i = 0; i < SAMPLES; i++) heights.current[i] = (curve.at(curve.from + ((curve.to - curve.from) * i) / (SAMPLES - 1)) / curve.peak) * HEAD;
    renderer.current?.heights(heights.current);
    renderer.current?.draw(clockAt.current, lit.current);
  }, [curve]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const start = () => {
      const r = createHearth(el);
      renderer.current = r;
      if (!r) return;
      r.heights(heights.current);
      fit();
    };
    const fit = () => {
      const r = renderer.current;
      if (!r) return;
      const [cw, ch] = [el.clientWidth, el.clientHeight];
      // Fire is soft: a wide screen gets the same number of pixels as a laptop, not four times the work.
      const scale = Math.min(1.25, devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / Math.max(1, cw * ch)));
      el.width = Math.max(1, Math.round(cw * scale));
      el.height = Math.max(1, Math.round(ch * scale));
      r.draw(clockAt.current, lit.current);
      setDrawn(true);
    };
    const onLost = (e: Event) => {
      // Without this the browser never gives the context back.
      e.preventDefault();
      renderer.current = null;
      setDrawn(false);
    };
    el.addEventListener("webglcontextlost", onLost);
    el.addEventListener("webglcontextrestored", start);
    start();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const offPaper = onPaper(fit, () => (renderer.current ? el : null));
    return () => {
      ro.disconnect();
      offPaper();
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", start);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    if (!live || !drawn) return;
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 1000 / FPS - 2) return;
      // Seconds since the last frame, so a pause off screen does not make the flames jump.
      clockAt.current += last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t;
      lit.current += (goal.current - lit.current) * 0.12;
      renderer.current?.draw(clockAt.current, lit.current);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, drawn]);

  const pick = (i: number) => {
    const next = seatings[Math.min(seatings.length - 1, Math.max(0, i))];
    if (next && next.time !== value) onValueChange(next.time);
  };
  const fromPointer = (e: PointerEvent) => {
    const r = plot.current?.getBoundingClientRect();
    if (!r?.width || !seatings.length) return;
    const m = curve.from + ((e.clientX - r.left) / r.width) * span;
    let best = 0;
    seatings.forEach((s, i) => {
      if (Math.abs(minutes(s.time) - m) < Math.abs(minutes(seatings[best]!.time) - m)) best = i;
    });
    pick(best);
  };
  const held = useRef(false);
  const touch = useRef<{ id: number; x: number } | null>(null);
  const release = () => {
    held.current = false;
    touch.current = null;
  };
  const knob = useRef<HTMLButtonElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const to: Record<string, number> = { ArrowRight: index + 1, ArrowUp: index + 1, ArrowLeft: index - 1, ArrowDown: index - 1, PageUp: index + 2, PageDown: index - 2, Home: 0, End: seatings.length - 1 };
    const next = to[e.key];
    if (next === undefined) return;
    e.preventDefault();
    pick(next);
  };

  const full = !loading && current?.left === 0;
  return (
    <div ref={root} dir="ltr" className={cn("select-none", className)}>
      <div
        ref={plot}
        className="relative h-(--hearth-h) cursor-ew-resize touch-pan-y"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          // A finger may be about to scroll the page: it chooses once it moves sideways, or on a tap.
          if (e.pointerType === "touch") {
            touch.current = { id: e.pointerId, x: e.clientX };
            return;
          }
          held.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          knob.current?.focus({ preventScroll: true });
          e.preventDefault();
          fromPointer(e);
        }}
        onPointerMove={(e) => {
          const t = touch.current;
          if (t && t.id === e.pointerId && Math.abs(e.clientX - t.x) > SLOP) {
            touch.current = null;
            held.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (held.current) fromPointer(e);
        }}
        onPointerUp={(e) => {
          if (touch.current?.id === e.pointerId) fromPointer(e);
          release();
        }}
        onPointerCancel={release}
      >
        <div aria-hidden="true" className="absolute inset-0" style={{ clipPath: clip }}>
          <HearthStill heightAt={share} />
          <canvas ref={canvas} className={cn("absolute inset-0 block size-full transition-opacity duration-500 motion-reduce:transition-none", drawn ? "opacity-100" : "opacity-0")} />
        </div>
        <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <path d={line} fill="none" stroke="var(--foreground)" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* The sitting: a plumb line from the curve to the axis, with the time on it. */}
        <div className="pointer-events-none absolute inset-y-0 transition-[left] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ left: `${x * 100}%` }}>
          <span className="absolute bottom-0 w-px -translate-x-1/2 bg-white/80 transition-[height] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ height: `${y * 100}%` }} />
          <button
            ref={knob}
            type="button"
            role="slider"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={Math.max(0, seatings.length - 1)}
            aria-valuenow={index}
            aria-valuetext={[shown(value), degrees, stage?.name.toLowerCase(), full && (current?.past ? w.past : w.full)].filter(Boolean).join(", ")}
            onKeyDown={onKeyDown}
            className="group pointer-events-auto absolute size-11 -translate-x-1/2 translate-y-1/2 cursor-grab touch-pan-y outline-none transition-[bottom] duration-(--su-dur) ease-(--su-ease-out) active:cursor-grabbing motion-reduce:transition-none"
            style={{ bottom: `${y * 100}%` }}
          >
            <span className="absolute inset-2.5 rounded-full border-[1.5px] border-foreground bg-background transition-transform duration-(--su-dur-fast) group-hover:scale-110 group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-foreground group-active:scale-95 motion-reduce:transition-none" />
            <span className="absolute inset-[17px] rounded-full bg-(--ember)" />
          </button>
          <span className="absolute left-0 -translate-x-1/2 text-[13px] whitespace-nowrap tabular-nums transition-[bottom] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ bottom: `calc(${y * 100}% + 20px)` }}>
            {degrees}
          </span>
        </div>
      </div>

      {/* The axis: the clock, then what the cooks call each stretch of it. */}
      <div aria-hidden="true" className="border-t border-foreground">
        <div className="relative h-9">
          {seatings.map((s, i) => (
            <button
              key={s.time}
              type="button"
              tabIndex={-1}
              onClick={() => pick(i)}
              className={cn(
                "absolute top-0 h-full -translate-x-1/2 cursor-pointer px-1 text-[13px] tabular-nums before:absolute before:top-0 before:left-1/2 before:h-1.5 before:w-px before:bg-foreground",
                s.time === value ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
                !loading && s.left === 0 && "line-through",
                i % 2 === 1 && s.time !== value && "@max-[44rem]/rs:invisible",
                // On a phone the neighbours of an odd start time step aside for it.
                i % 2 === 0 && Math.abs(i - index) === 1 && "@max-[44rem]/rs:invisible",
              )}
              style={{ left: `${xOf(minutes(s.time)) * 100}%` }}
            >
              {shown(s.time)}
            </button>
          ))}
        </div>
        <div className="relative h-7">
          {fire.stages.map((s) => (
            <span
              key={s.name}
              className={cn("absolute top-0 border-l border-border pl-2 text-[13px] leading-5", stage?.name === s.name ? "text-foreground" : "text-muted-foreground")}
              style={{ left: `${xOf(minutes(s.from)) * 100}%` }}
            >
              {s.name}
              <span className="hidden text-muted-foreground tabular-nums @min-[44rem]/rs:inline"> {w.stageUntil(minutes(s.until) >= curve.to ? null : shown(s.until))}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
