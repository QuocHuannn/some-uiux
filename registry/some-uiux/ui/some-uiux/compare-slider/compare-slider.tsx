"use client";
/** @registry name="compare-slider" type="ui" title="Compare Slider" description="Two layers in one frame with a divider you drag or move with the keys to reveal one over the other: horizontal or vertical, side labels, drag anywhere, by the handle or on hover." */
// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/compare-slider.tsx @8385bba;
// step rounding and presses on controls inside the layers from @c3d999f.

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { clampPercent, compareAriaValue, compareKeyValue, compareValueText, isControlTarget, percentAt, snapPercent, type CompareOrientation } from "./compare-slider-utils";

export { clampPercent, compareAriaValue, compareKeyValue, compareValueText, isControlTarget, percentAt, snapPercent, type CompareOrientation } from "./compare-slider-utils";

export interface CompareSliderProps {
  /** The first layer: left of the divider, or above it when vertical. */
  before: ReactNode;
  /** The second layer: right of the divider, or below it. */
  after: ReactNode;
  /** A tag in the corner of each side, such as "Before" and "After". Strings also name the sides for screen readers. */
  beforeLabel?: ReactNode;
  afterLabel?: ReactNode;
  /** Where the divider sits, 0…100 from the left (or the top). */
  value?: number;
  defaultValue?: number;
  /** Every move while dragging or pressing keys. */
  onValueChange?: (value: number) => void;
  /** Once per gesture: on release, or after each key press. */
  onValueCommit?: (value: number) => void;
  orientation?: CompareOrientation;
  /**
   * `drag` (default): press anywhere and drag. `handle`: only the divider and its knob start a drag, so the rest of the
   * frame stays free for clicks and page scrolling. `hover`: the divider follows the mouse; touch still drags.
   */
  interaction?: "drag" | "handle" | "hover";
  /** Arrow keys move this much, in percent, and land on its multiples. Default 1. */
  step?: number;
  /** Dragging and clicking round to `step` too, so the divider stops only on its multiples. Default false. */
  snap?: boolean;
  /** PageUp / PageDown and Shift+arrow. Default 10. */
  largeStep?: number;
  disabled?: boolean;
  /** Name of the divider for screen readers. Default "Divider". */
  "aria-label"?: string;
  /** Turns the position into the text a screen reader hears. Default "Before 40%, After 60%". */
  getValueText?: (value: number) => string;
  /** The frame. Its size comes from here: the default is aspect-[3/2] at full width. */
  className?: string;
  style?: CSSProperties;
}

function Chevron({ dir }: { dir: "left" | "right" | "up" | "down" }) {
  const d = { left: "M9.5 4 5.5 8l4 4", right: "M6.5 4l4 4-4 4", up: "M4 9.5 8 5.5l4 4", down: "M4 6.5l4 4 4-4" }[dir];
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.75] [stroke-linecap:round] [stroke-linejoin:round]">
      <path d={d} />
    </svg>
  );
}

const TAG = "pointer-events-none absolute z-[1] max-w-[calc(50%-24px)] truncate rounded-[7px] bg-background/85 px-2 py-1 text-[12px] leading-4 font-medium text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_1px_2px_rgb(0_0_0/0.12)] backdrop-blur-sm";

/**
 * Two layers stacked in one frame with a divider between them. Drag the divider (or press anywhere, by `interaction`),
 * or focus its knob and use the arrows, PageUp/PageDown and Home/End. The knob is a real slider for screen readers.
 */
export function CompareSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  value,
  defaultValue = 50,
  onValueChange,
  onValueCommit,
  orientation = "horizontal",
  interaction = "drag",
  step = 1,
  snap = false,
  largeStep = 10,
  disabled = false,
  "aria-label": ariaLabel = "Divider",
  getValueText,
  className,
  style,
}: CompareSliderProps) {
  const [own, setOwn] = useState(() => clampPercent(defaultValue));
  const v = value !== undefined ? clampPercent(value) : own;
  const latest = useRef(v);
  // A controlled value can change between gestures; the handlers compare against the newest one.
  useLayoutEffect(() => {
    latest.current = v;
  });

  const frame = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; touch: boolean; grip: boolean; moved: boolean; x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const vertical = orientation === "vertical";
  const beforeName = typeof beforeLabel === "string" ? beforeLabel : "Before";
  const afterName = typeof afterLabel === "string" ? afterLabel : "After";

  const set = (next: number) => {
    const n = clampPercent(next);
    if (n === latest.current) return;
    latest.current = n;
    if (value === undefined) setOwn(n);
    onValueChange?.(n);
  };

  const fromPointer = (e: PointerEvent) => {
    const r = frame.current?.getBoundingClientRect();
    if (!r) return;
    const at = percentAt(e.clientX, e.clientY, r, orientation);
    set(snap ? snapPercent(at, step) : at);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    // A link, button or field inside a layer keeps its own press, focus and click.
    if (isControlTarget(e.target, e.currentTarget)) return;
    const t = e.target as Node;
    const grip = !!(knob.current?.contains(t) || bar.current?.contains(t));
    if (interaction === "handle" && !grip) return;
    const touch = e.pointerType === "touch";
    press.current = { id: e.pointerId, touch, grip, moved: false, x: e.clientX, y: e.clientY };
    if (!touch || grip) setDragging(true);
    // No text selection and no native image drag; the knob takes focus so the keys work right after.
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // A finger on the frame may be the start of a page scroll: the divider waits for the first sideways move (or a tap).
    if (!touch || grip) {
      knob.current?.focus({ preventScroll: true });
      fromPointer(e);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (p && p.id === e.pointerId) {
      if (!p.moved) {
        const dx = Math.abs(e.clientX - p.x);
        const dy = Math.abs(e.clientY - p.y);
        if (Math.max(dx, dy) < 3) return;
        // A finger on the frame that first moves across the slider's axis is scrolling the page: let it go.
        if (p.touch && !p.grip && (vertical ? dx > dy : dy > dx)) {
          press.current = null;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          return;
        }
        p.moved = true;
        setDragging(true);
      }
      fromPointer(e);
    } else if (!p && interaction === "hover" && e.pointerType === "mouse" && !disabled) {
      fromPointer(e);
    }
  };

  const end = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    // pointercancel: the browser took the touch for scrolling, so the divider stays where it was.
    if (cancelled) return;
    if (p.touch && !p.moved) fromPointer(e);
    onValueCommit?.(latest.current);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const next = compareKeyValue(e.key, e.shiftKey, latest.current, { orientation, step, largeStep });
    if (next === null) return;
    e.preventDefault();
    if (next === latest.current) return;
    set(next);
    onValueCommit?.(next);
  };

  const pct = `${v}%`;
  // The knob stays inside the frame at the ends, so its ring is never cut off; the line goes all the way.
  const knobAt = `clamp(24px, ${pct}, calc(100% - 24px))`;
  const valueText = getValueText ? getValueText(v) : compareValueText(v, beforeName, afterName);

  return (
    <div
      ref={frame}
      data-orientation={orientation}
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onDragStart={(e) => e.preventDefault()}
      style={style}
      className={cn(
        "relative isolate aspect-[3/2] w-full overflow-hidden rounded-[12px] border border-border bg-muted select-none [-webkit-touch-callout:none]",
        "[&_img]:[-webkit-user-drag:none]",
        // A finger can still scroll the page across the divider's axis; pinch-zoom stays on.
        interaction !== "handle" && !disabled && (vertical ? "touch-pan-x touch-pinch-zoom" : "touch-pan-y touch-pinch-zoom"),
        disabled ? "opacity-60" : interaction === "drag" ? (vertical ? "cursor-row-resize" : "cursor-col-resize") : undefined,
        className,
      )}
    >
      <div className="absolute inset-0">
        {after}
        {afterLabel != null && <span className={cn(TAG, vertical ? "bottom-3 left-3" : "top-3 right-3")}>{afterLabel}</span>}
      </div>
      <div className="absolute inset-0" style={{ clipPath: vertical ? `inset(0 0 ${100 - v}% 0)` : `inset(0 ${100 - v}% 0 0)` }}>
        {before}
        {beforeLabel != null && <span className={cn(TAG, "top-3 left-3")}>{beforeLabel}</span>}
      </div>

      {/* The line, with a wider invisible strip around it to grab. */}
      <div
        ref={bar}
        aria-hidden="true"
        className={cn(
          "absolute z-[2] flex touch-none justify-center",
          vertical ? "inset-x-0 h-6 -translate-y-1/2 flex-col" : "inset-y-0 w-6 -translate-x-1/2",
          !disabled && (vertical ? "cursor-row-resize" : "cursor-col-resize"),
        )}
        style={vertical ? { top: pct } : { left: pct }}
      >
        <span
          className={cn(
            // Always the light end of the theme (background in light, foreground in dark): the line sits on media, not on a surface.
            "block bg-background shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_22%,transparent),0_0_8px_rgb(0_0_0/0.25)] dark:bg-foreground dark:shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_0_8px_rgb(0_0_0/0.4)]",
            vertical ? "h-0.5 w-full" : "h-full w-0.5",
          )}
        />
      </div>

      <div
        ref={knob}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={compareAriaValue(v, orientation)}
        aria-valuetext={valueText}
        aria-orientation={orientation}
        aria-disabled={disabled || undefined}
        onKeyDown={onKeyDown}
        className={cn(
          "absolute z-[3] grid size-9 touch-none place-items-center rounded-full bg-background text-foreground outline-none",
          "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_2px_8px_rgb(0_0_0/0.22)] dark:shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--foreground)_85%,transparent),0_2px_8px_rgb(0_0_0/0.4)]",
          "transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          // A finger-sized hit area.
          "before:absolute before:-inset-1 before:rounded-full pointer-coarse:before:-inset-1.5",
          vertical ? "left-1/2 -translate-x-1/2 -translate-y-1/2" : "top-1/2 -translate-x-1/2 -translate-y-1/2",
          !disabled && (vertical ? "cursor-row-resize" : "cursor-col-resize"),
          dragging && "scale-110",
          focusRing,
        )}
        style={vertical ? { top: knobAt } : { left: knobAt }}
      >
        <span className={cn("flex text-muted-foreground", vertical ? "flex-col -space-y-1" : "-space-x-1")}>
          <Chevron dir={vertical ? "up" : "left"} />
          <Chevron dir={vertical ? "down" : "right"} />
        </span>
      </div>
    </div>
  );
}

export default CompareSlider;
