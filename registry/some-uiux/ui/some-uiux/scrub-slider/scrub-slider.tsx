"use client";
/** @registry name="scrub-slider" type="ui" title="Scrub Slider" description="An inspector row you scrub: drag anywhere along the pill and a recessed fill with a vertical notch follows the hand 1:1, optional step dots light one after another, the row swells a touch on a spring while pressed and the value rolls on an odometer." */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, Odometer, SPRING, type SpringHandle } from "@/lib/some-uiux/motion";
import { clamp, keyValue, snap } from "@/components/ui/some-uiux/slider";

export interface ScrubSliderProps {
  /** The name inside the row, on the left. */
  label: ReactNode;
  min?: number;
  max?: number;
  step?: number;
  /** PageUp and PageDown move by this. Default ten steps. */
  largeStep?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Once a drag or key press settles. */
  onValueCommit?: (value: number) => void;
  /** The readout and the screen-reader value. */
  formatValue?: (value: number) => string;
  /** Step dots along the row: true for one per step, or a count. */
  dots?: boolean | number;
  /** 32 or 36px tall. */
  size?: "sm" | "md";
  disabled?: boolean;
  /** Adds a hidden input for forms. */
  name?: string;
  className?: string;
}

/** A move under this many px is a tap: it jumps to where it landed. */
const TAP_PX = 3;
const MAX_DOTS = 40;

/**
 * A scrubbable inspector row. The fill and notch are moved by transform on every pointer move (no re-render per frame);
 * the value snaps to the step grid and rolls on the odometer. Arrows step, PageUp/PageDown take large steps, Home/End go
 * to the ends. The press swell is a spring on transform only, so nothing around the row moves.
 */
export function ScrubSlider({
  label,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  formatValue = (v) => String(Number(v.toFixed(6))),
  dots = false,
  size = "md",
  disabled,
  name,
  className,
}: ScrubSliderProps) {
  const id = useId();
  const [own, setOwn] = useState(() => snap(defaultValue ?? min, min, max, step));
  const current = value ?? own;
  const row = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const labelEl = useRef<HTMLSpanElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const [pressed, setPressed] = useState(false);
  const [clear, setClear] = useState({ from: 0, to: 1 });
  const drag = useRef<{ id: number; x: number; from: number; moved: number; width: number } | null>(null);
  const shown = useRef((current - min) / (max - min || 1));
  const swell = useRef<SpringHandle | null>(null);
  const glide = useRef<SpringHandle | null>(null);
  const big = largeStep ?? step * 10;

  /** Writes the fill's edge (0..1) and lights the dots it passed. */
  const paint = (f: number) => {
    shown.current = f;
    const el = fill.current;
    if (el) el.style.transform = `translate3d(${(f - 1) * 100}%, 0, 0)`;
    row.current?.querySelectorAll<HTMLElement>("[data-dot]").forEach((d) => {
      d.dataset.lit = String(Number(d.dataset.at) <= f + 1e-6);
    });
  };
  useLayoutEffect(() => {
    glide.current = createSpring(shown.current, { config: SPRING.glide, onUpdate: paint });
    swell.current = createSpring(0, {
      config: SPRING.glide,
      onUpdate: (v) => {
        if (row.current) row.current.style.transform = `scale(${1 + 0.018 * v})`;
      },
    });
    return () => {
      glide.current?.stop();
      swell.current?.stop();
    };
  }, []);
  /** Outside a drag the fill glides to the value. */
  useLayoutEffect(() => {
    if (drag.current) return;
    glide.current?.set((current - min) / (max - min || 1));
  }, [current, min, max]);
  /** Dots under the label or the readout are hidden so the words stay clean. */
  useLayoutEffect(() => {
    const r = row.current;
    if (!r) return;
    const measure = () => {
      const w = r.clientWidth || 1;
      setClear({ from: ((labelEl.current?.offsetWidth ?? 0) + 24) / w, to: 1 - ((readout.current?.offsetWidth ?? 0) + 22) / w });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(r);
    return () => ro.disconnect();
  }, [label]);
  useEffect(() => paint(shown.current));

  const commitTo = (next: number, commit: boolean) => {
    const v = snap(clamp(next, min, max), min, max, step);
    if (v !== current) {
      if (value === undefined) setOwn(v);
      onValueChange?.(v);
    }
    if (commit) onValueCommit?.(v);
    return v;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    const r = row.current;
    if (!r) return;
    e.preventDefault();
    r.setPointerCapture(e.pointerId);
    r.focus({ preventScroll: true });
    glide.current?.stop();
    drag.current = { id: e.pointerId, x: e.clientX, from: shown.current, moved: 0, width: r.getBoundingClientRect().width };
    setPressed(true);
    swell.current?.set(1);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved < TAP_PX) return;
    const f = clamp(d.from + dx / d.width, 0, 1);
    paint(f);
    commitTo(min + f * (max - min), false);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setPressed(false);
    swell.current?.set(0);
    const rect = row.current!.getBoundingClientRect();
    const target = d.moved < TAP_PX ? min + clamp((e.clientX - rect.left) / rect.width, 0, 1) * (max - min) : min + shown.current * (max - min);
    const v = commitTo(target, true);
    glide.current?.jump(shown.current);
    glide.current?.set((v - min) / (max - min || 1));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const next = keyValue(e.key, current, { min, max, step, largeStep: big });
    if (next === null) return;
    e.preventDefault();
    commitTo(next, true);
  };

  const count = dots === true ? Math.round((max - min) / step) + 1 : typeof dots === "number" ? dots : 0;
  const marks = count > 1 && count <= MAX_DOTS ? Array.from({ length: count }, (_, i) => i / (count - 1)) : [];
  const text = formatValue(current);
  const numeric = /^-?[\d.,]+$/.test(text);

  return (
    <div
      ref={row}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-labelledby={`${id}-label`}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={current}
      aria-valuetext={text}
      aria-disabled={disabled || undefined}
      data-pressed={pressed || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate flex w-full cursor-ew-resize touch-none items-center justify-between gap-3 overflow-hidden rounded-[10px] select-none will-change-transform [-webkit-touch-callout:none]",
        size === "sm" ? "h-8 px-2.5 text-[12.5px]" : "h-9 px-3 text-[13px]",
        "bg-[color-mix(in_srgb,var(--foreground)_4.5%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_9%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--card))] dark:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_13%,transparent)]",
        "transition-[box-shadow,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)",
        pressed && "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_0_0_2px_var(--card),0_0_0_4px_color-mix(in_srgb,var(--foreground)_22%,transparent)] dark:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_20%,transparent),0_0_0_2px_var(--card),0_0_0_4px_color-mix(in_srgb,var(--foreground)_30%,transparent)]",
        disabled && "cursor-not-allowed opacity-55",
        focusRing,
        className,
      )}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <span ref={fill} className="absolute inset-0 bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)] will-change-transform dark:bg-[color-mix(in_srgb,var(--foreground)_17%,transparent)]" style={{ transform: "translate3d(-100%, 0, 0)" }}>
          <span className="absolute top-1/2 right-1.5 h-3.5 w-[2px] -translate-y-1/2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_45%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_60%,transparent)]" />
        </span>
        {marks.map((at, i) => (
          <span
            key={i}
            data-dot=""
            data-at={at}
            className={cn(
              "absolute top-1/2 size-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_28%,transparent)] transition-[background-color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) data-[lit=true]:scale-125 data-[lit=true]:bg-[color-mix(in_srgb,var(--foreground)_75%,transparent)]",
              (at < clear.from || at > clear.to) && "hidden",
            )}
            style={{ left: `${at * 100}%` }}
          />
        ))}
      </span>
      <span ref={labelEl} id={`${id}-label`} className="truncate font-medium text-muted-foreground">
        {label}
      </span>
      <span ref={readout} className="shrink-0 font-medium text-foreground tabular-nums">
        {numeric ? <Odometer value={current} format={() => text} /> : text}
      </span>
      {name && <input type="hidden" name={name} value={current} />}
    </div>
  );
}

export default ScrubSlider;
