"use client";
/** @registry name="waveform" type="ui" title="Waveform" description="Audio bars on a crisp canvas: a static waveform from peaks you pass (or decode from a file), a scrolling one that pauses offscreen, and a scrubber you drag or move with the keyboard." */
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/waveform.tsx @1909af6. */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { fadeEnds, layoutBars, paintBars, prepareCanvas, resolveColor, useCanvasBox } from "./waveform-canvas";
import { clamp01, resample, speechLevelAt, spokenTime } from "./waveform-utils";

export {
  barCountFor,
  clamp01,
  formatTime,
  hash01,
  peaksFromAudioBuffer,
  peaksFromSamples,
  resample,
  seededPeaks,
  speechLevel,
  speechLevelAt,
  spokenTime,
} from "./waveform-utils";
export { fadeEnds, layoutBars, paintBars, prepareCanvas, resolveColor, useCanvasBox, type BarLayout, type CanvasBox, type PaintBars } from "./waveform-canvas";

const ACCENT = "var(--su-accent, var(--primary))";

interface BarStyle {
  /** Height of the drawing in px (or any CSS length). Default 64. */
  height?: number | string;
  /** Bar width in px. Default 3. */
  barWidth?: number;
  /** Space between bars in px. Default 2. */
  barGap?: number;
  /** Corner radius in px. Default half the bar width (round ends). */
  barRadius?: number;
  /** Shortest bar in px, so silence reads as a row of dots. Default 2. */
  minBarHeight?: number;
  /** Bars grow from the middle (a voice) or from the bottom (a meter). Default "center". */
  align?: "center" | "bottom";
  /** Bar colour, any CSS colour. Default the text colour: set it with a `text-*` class. */
  color?: string;
  /** Fade both ends to transparent: `true` for 24px, or a width in px. */
  fade?: boolean | number;
}

const cssHeight = (h: number | string) => (typeof h === "number" ? `${h}px` : h);
const fadePx = (fade: boolean | number | undefined, fallback: number) => (fade === true ? fallback : typeof fade === "number" ? fade : 0);

/* ── Waveform ── */

export interface WaveformProps extends BarStyle, Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** Peaks, 0 to 1, oldest first. Stretched or squeezed to the bars that fit (the loudest value of a bucket is kept). Empty draws a flat track. */
  data: readonly number[];
  /** 0 to 1: bars left of it take `progressColor`, the rest `color`. Leave it out for one colour. */
  progress?: number;
  /** Colour of the played part. Default the accent (`--su-accent`, else `--primary`). */
  progressColor?: string;
  /** Names the waveform for assistive tech (role="img"). Without it the drawing is decorative and hidden. */
  label?: string;
}

/** Draws `data` as bars. Static: it repaints when the data, the size, the progress or the theme changes, never on a timer. */
export function Waveform({ data, progress, progressColor = ACCENT, label, height = 64, barWidth = 3, barGap = 2, barRadius, minBarHeight = 2, align = "center", color = "currentColor", fade, className, style, ...rest }: WaveformProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useCanvasBox(root);

  useLayoutEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv || !box || box.w < 1) return;
    const ctx = prepareCanvas(cv, box);
    if (!ctx) return;
    const restFill = resolveColor(el, color);
    const played = resolveColor(el, progressColor);
    const split = progress === undefined ? -1 : clamp01(progress) * box.w;
    const paint = () => {
      if (data.length === 0) {
        // No peaks yet: a thin rounded track, so the space still reads as audio.
        const t = Math.max(2, Math.round(minBarHeight));
        const y = align === "bottom" ? box.h - t : Math.round((box.h - t) / 2);
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(0, y, box.w, t, t / 2);
        else ctx.rect(0, y, box.w, t);
        ctx.fill();
        return;
      }
      const layout = layoutBars(box.w, barWidth, barGap);
      paintBars(ctx, { levels: resample(data, layout.count), layout, height: box.h, barWidth, radius: barRadius ?? barWidth / 2, minHeight: minBarHeight, align, dpr: box.dpr });
    };
    const clip = (from: number, to: number, fill: string) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(from, 0, to - from, box.h);
      ctx.clip();
      ctx.fillStyle = fill;
      paint();
      ctx.restore();
    };
    if (split < 0) {
      ctx.fillStyle = restFill;
      paint();
    } else {
      clip(0, split, played);
      clip(split, box.w, restFill);
    }
    fadeEnds(ctx, box.w, box.h, fadePx(fade, 24));
  }, [box, data, progress, progressColor, color, barWidth, barGap, barRadius, minBarHeight, align, fade]);

  return (
    <div
      ref={root}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative w-full text-foreground", className)}
      style={{ height: cssHeight(height), ...style }}
      {...rest}
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block size-full" />
    </div>
  );
}

/* ── ScrollingWaveform ── */

export interface ScrollingWaveformProps extends BarStyle, Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** Levels to scroll through, looped. Without it, made-up speech (repeatable for a `seed`). */
  data?: readonly number[];
  /** Seed of the made-up speech. Default 1. */
  seed?: number;
  /** Pixels per second, right to left. Default 32. */
  speed?: number;
  /** Hold it still (the current frame stays). It also holds offscreen, in a hidden tab and under reduced motion. */
  paused?: boolean;
  /** Names it for assistive tech (role="img"). Without it the drawing is decorative and hidden. */
  label?: string;
}

/** Bars that drift right to left forever. One rAF loop while on screen; a still, complete frame under reduced motion. */
export function ScrollingWaveform({ data, seed = 1, speed = 32, paused, label, height = 64, barWidth = 3, barGap = 2, barRadius, minBarHeight = 2, align = "center", color = "currentColor", fade = true, className, style, ...rest }: ScrollingWaveformProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useCanvasBox(root);
  const { live } = useLive(root, paused);
  const offset = useRef(0);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv || !box || box.w < 1) return;
    const fill = resolveColor(el, color);
    const step = Math.max(1, barWidth + barGap);
    const levelAt = (k: number) => (data && data.length ? clamp01(data[((k % data.length) + data.length) % data.length] ?? 0) : speechLevelAt(k, seed));
    const draw = () => {
      const ctx = prepareCanvas(cv, box);
      if (!ctx) return;
      const first = Math.floor(offset.current / step);
      const count = Math.ceil(box.w / step) + 2;
      const levels = Array.from({ length: count }, (_, i) => levelAt(first + i));
      ctx.fillStyle = fill;
      paintBars(ctx, { levels, layout: { x0: 0, step, count }, offsetX: -(offset.current - first * step), height: box.h, barWidth, radius: barRadius ?? barWidth / 2, minHeight: minBarHeight, align, dpr: box.dpr });
      fadeEnds(ctx, box.w, box.h, fadePx(fade, 24));
    };
    draw();
    if (!live || speed <= 0) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // A long frame (a background tab coming back) moves at most a tenth of a second.
      offset.current += (speed * Math.min(100, now - last)) / 1000;
      last = now;
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [box, live, data, seed, speed, color, barWidth, barGap, barRadius, minBarHeight, align, fade]);

  return (
    <div
      ref={root}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative w-full text-foreground", className)}
      style={{ height: cssHeight(height), ...style }}
      {...rest}
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block size-full" />
    </div>
  );
}

/* ── WaveformScrubber ── */

export interface WaveformScrubberProps extends Omit<WaveformProps, "progress" | "label" | "onChange" | "defaultValue"> {
  /** Position in seconds. */
  value: number;
  /** Length in seconds. 0 or less: nothing to seek, the scrubber is inert. */
  duration: number;
  /** Called while dragging and on every key move, with the new position. Seek your player here. */
  onValueChange?: (seconds: number) => void;
  /** A drag started (pause the time updates of your player if they fight the thumb). */
  onSeekStart?: () => void;
  /** A drag ended, with where it landed. */
  onSeekEnd?: (seconds: number) => void;
  /** Arrow keys move this many seconds. Default 5. */
  step?: number;
  /** Names the slider for assistive tech. Default "Seek". */
  label?: string;
  /** aria-valuetext. Default "1 minute 5 seconds of 3 minutes 20 seconds". */
  formatValue?: (seconds: number, duration: number) => string;
  disabled?: boolean;
}

/**
 * A waveform you can seek: drag anywhere on it, or focus it and use the arrows (±step), Page Up and Page Down (±10%), Home
 * and End. The played part takes the accent colour, a playhead marks the position, and a faint line follows the mouse.
 */
export function WaveformScrubber({
  value,
  duration,
  onValueChange,
  onSeekStart,
  onSeekEnd,
  step = 5,
  label = "Seek",
  formatValue = (s, d) => `${spokenTime(s)} of ${spokenTime(d)}`,
  disabled,
  data,
  height = 48,
  color = "var(--muted-foreground)",
  progressColor = ACCENT,
  className,
  style,
  ...bars
}: WaveformScrubberProps) {
  const track = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const inert = disabled || !(duration > 0);
  const max = duration > 0 ? duration : 0;
  const shown = Math.min(max, Math.max(0, drag ?? value));
  const pct = max ? (shown / max) * 100 : 0;

  const at = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || r.width <= 0) return 0;
    return clamp01((clientX - r.left) / r.width) * max;
  };
  const move = (next: number) => {
    const v = Math.min(max, Math.max(0, next));
    onValueChange?.(v);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (inert || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    const v = at(e.clientX);
    setDrag(v);
    setHover(null);
    onSeekStart?.();
    move(v);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (inert) return;
    if (drag !== null) {
      const v = at(e.clientX);
      setDrag(v);
      move(v);
    } else if (e.pointerType === "mouse") {
      setHover(at(e.clientX));
    }
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (drag === null) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const v = drag;
    setDrag(null);
    onSeekEnd?.(v);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (inert) return;
    const big = max / 10;
    const next =
      e.key === "ArrowLeft" || e.key === "ArrowDown" ? shown - step
      : e.key === "ArrowRight" || e.key === "ArrowUp" ? shown + step
      : e.key === "PageDown" ? shown - big
      : e.key === "PageUp" ? shown + big
      : e.key === "Home" ? 0
      : e.key === "End" ? max
      : null;
    if (next === null) return;
    e.preventDefault();
    move(next);
  };

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={inert ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(shown)}
      aria-valuetext={formatValue(shown, max)}
      aria-disabled={inert || undefined}
      data-dragging={drag !== null || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => setHover(null)}
      onKeyDown={onKeyDown}
      className={cn(
        "group/scrub relative w-full touch-pan-y select-none rounded-[6px]",
        inert ? "cursor-default opacity-60" : "cursor-pointer",
        focusRing,
        className,
      )}
      style={{ height: cssHeight(height), ...style } as CSSProperties}
    >
      <Waveform data={data} progress={max ? shown / max : 0} progressColor={progressColor} color={color} height="100%" {...bars} />
      {hover !== null && drag === null && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: `${(hover / (max || 1)) * 100}%` }}>
          <div className="absolute inset-y-0 left-0 -ml-px w-px bg-foreground/25" />
        </div>
      )}
      {/* A layer without a width, placed with `left`: one as wide as the track would stick out of the page near the end. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: `${pct}%` }}>
        <div className="absolute inset-y-0 left-0 -ml-px w-0.5 rounded-full bg-[color:var(--su-accent,var(--primary))]" />
        <div
          className={cn(
            "absolute left-0 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-[color:var(--su-accent,var(--primary))] shadow-[0_1px_3px_rgb(0_0_0/0.25)]",
            "scale-0 opacity-0 transition-[scale,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
            !inert && "group-hover/scrub:scale-100 group-hover/scrub:opacity-100 group-focus-visible/scrub:scale-100 group-focus-visible/scrub:opacity-100 group-data-[dragging]/scrub:scale-100 group-data-[dragging]/scrub:opacity-100",
          )}
        />
      </div>
    </div>
  );
}

export default Waveform;
