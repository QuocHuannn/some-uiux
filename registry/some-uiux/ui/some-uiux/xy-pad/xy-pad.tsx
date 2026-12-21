"use client";
/** @registry name="xy-pad" type="ui" title="XY Pad" description="Two numbers on one surface: press anywhere to put the point there and drag it, Shift for fine moves, Escape to give the drag up, Alt+click or Delete to reset. Each axis is a real slider for keyboards and screen readers, with the arrows moving on both axes, Page and Home/End on the focused one." */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/bases/audio-ui/elements/xy-field.tsx and
   apps/www/src/registry/primitives/xypad/core.ts @35c14c8.
   Rewritten for some-uiux without the UI SDK kernel: one React component on kit tokens, two native range inputs for the
   axes, relative dragging with a fine mode, and the same press, reset and cancel gestures. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface XYPoint {
  x: number;
  y: number;
}

export interface XYPadProps {
  /** The point (controlled). */
  value?: XYPoint;
  /** Starting point, and what a reset returns to. Default the centre. */
  defaultValue?: XYPoint;
  /** Every change: each move of a drag, each key. */
  onValueChange?: (value: XYPoint) => void;
  /** Once per gesture: on release, after a key or a reset. Not after a drag given up with Escape. */
  onValueCommit?: (value: XYPoint) => void;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  /** Default 1/100 of the axis. */
  stepX?: number;
  stepY?: number;
  /** Page keys and Shift with an arrow move this many steps. Default 10. */
  largeStepMultiplier?: number;
  /** Visible name over the pad; it names both axes for screen readers. */
  label?: ReactNode;
  "aria-label"?: string;
  /** Names of the two axes, read after the label ("Cutoff", "Resonance") and printed on the pad's edges. Default X, Y. */
  axisLabels?: [string, string];
  /** One axis as text, for the readout and screen readers. Default: the number at the step's precision. */
  formatX?: (x: number) => string;
  formatY?: (y: number) => string;
  /** The readout over the pad, on the right of the label. `false` hides it. */
  formatValue?: ((value: XYPoint) => ReactNode) | false;
  /** Divisions of the guide grid on each axis. Default 4; 0 for none. */
  grid?: number;
  /** 28 or 32px label row and a 1:1 or 4:3 pad. Default "md". */
  size?: "sm" | "md";
  disabled?: boolean;
  /** Submitted with forms as `<name>-x` and `<name>-y`. */
  name?: string;
  id?: string;
  className?: string;
}

/** Holding Shift moves the point this much slower than the pointer. */
const FINE = 0.25;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const decimals = (step: number) => {
  const s = String(step);
  const e = s.indexOf("e-");
  if (e >= 0) return Number(s.slice(e + 2));
  const dot = s.indexOf(".");
  return dot < 0 ? 0 : s.length - dot - 1;
};
/** On the step grid that starts at `min`, inside the range, without float noise. */
const snap = (n: number, min: number, max: number, step: number) => {
  const snapped = min + Math.round((n - min) / step) * step;
  return Number(clamp(snapped, min, max).toFixed(decimals(step)));
};
const same = (a: XYPoint, b: XYPoint) => a.x === b.x && a.y === b.y;

interface Drag {
  id: number;
  /** The point when the press began, for Escape. */
  from: XYPoint;
  /** Unclamped position in value units, so a point dragged past an edge comes back in step with the pointer. */
  rawX: number;
  rawY: number;
  lastX: number;
  lastY: number;
  w: number;
  h: number;
  changed: boolean;
  cancel: () => void;
}

/**
 * A two-axis pad. A press puts the point under the pointer and a drag moves it; Shift slows the drag to a quarter for
 * fine moves, Escape gives the drag up and puts the point back. Alt+click and Delete reset. Each axis is a native range
 * input (so touch screen readers can swipe it), and both answer the arrows: left/right move x, up/down move y; Page
 * keys, Home and End act on the focused axis.
 */
export function XYPad({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  minX = 0,
  maxX = 1,
  minY = 0,
  maxY = 1,
  stepX: stepXProp,
  stepY: stepYProp,
  largeStepMultiplier = 10,
  label,
  "aria-label": ariaLabel,
  axisLabels = ["X", "Y"],
  formatX: formatXProp,
  formatY: formatYProp,
  formatValue,
  grid = 4,
  size = "md",
  disabled = false,
  name,
  id,
  className,
}: XYPadProps) {
  const stepX = stepXProp ?? (maxX - minX) / 100;
  const stepY = stepYProp ?? (maxY - minY) / 100;
  const fit = (p: XYPoint): XYPoint => ({ x: snap(p.x, minX, maxX, stepX), y: snap(p.y, minY, maxY, stepY) });
  const reset = fit(defaultValue ?? { x: (minX + maxX) / 2, y: (minY + maxY) / 2 });
  const [own, setOwn] = useState(reset);
  const current = fit(value ?? own);
  const latest = useRef(current);
  useLayoutEffect(() => {
    latest.current = current;
  });
  const drag = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);
  const [axis, setAxis] = useState<"x" | "y" | null>(null);
  // Unmounted mid-drag: drop the document Escape listener with it.
  useEffect(() => () => drag.current?.cancel(), []);

  const base = useId();
  const labelId = `${base}-label`;
  const formatX = formatXProp ?? ((n: number) => n.toFixed(decimals(stepX)));
  const formatY = formatYProp ?? ((n: number) => n.toFixed(decimals(stepY)));

  const set = (next: XYPoint, commit: boolean) => {
    const p = fit(next);
    if (!same(p, latest.current)) {
      latest.current = p;
      setOwn(p);
      onValueChange?.(p);
    }
    if (commit) onValueCommit?.(p);
    return p;
  };

  const fractionX = (current.x - minX) / (maxX - minX || 1);
  const fractionY = (current.y - minY) / (maxY - minY || 1);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    // Keep keyboard focus with the pad, so the arrows carry on from where the pointer left the point.
    (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus({ preventScroll: true });
    if (e.altKey) {
      set(reset, true);
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    const w = Math.max(1, box.width);
    const h = Math.max(1, box.height);
    const rawX = minX + clamp((e.clientX - box.left) / w, 0, 1) * (maxX - minX);
    const rawY = maxY - clamp((e.clientY - box.top) / h, 0, 1) * (maxY - minY);
    const from = latest.current;
    const doc = e.currentTarget.ownerDocument;
    const escape = (k: globalThis.KeyboardEvent) => {
      if (k.key !== "Escape" || !drag.current) return;
      k.preventDefault();
      k.stopPropagation();
      const d = drag.current;
      d.cancel();
      set(d.from, false);
    };
    const target = e.currentTarget;
    const pointerId = e.pointerId;
    const cancel = () => {
      doc.removeEventListener("keydown", escape, true);
      drag.current = null;
      setDragging(false);
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    };
    doc.addEventListener("keydown", escape, true);
    drag.current = { id: pointerId, from, rawX, rawY, lastX: e.clientX, lastY: e.clientY, w, h, changed: false, cancel };
    target.setPointerCapture(pointerId);
    setDragging(true);
    const p = set({ x: rawX, y: rawY }, false);
    drag.current.changed = !same(p, from);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const k = e.shiftKey ? FINE : 1;
    d.rawX += ((e.clientX - d.lastX) / d.w) * (maxX - minX) * k;
    d.rawY -= ((e.clientY - d.lastY) / d.h) * (maxY - minY) * k;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    // Clamp the accumulator to a little past the edges, so a long overshoot does not have to be dragged all the way back.
    d.rawX = clamp(d.rawX, minX - (maxX - minX) * 0.25, maxX + (maxX - minX) * 0.25);
    d.rawY = clamp(d.rawY, minY - (maxY - minY) * 0.25, maxY + (maxY - minY) * 0.25);
    const p = set({ x: d.rawX, y: d.rawY }, false);
    if (!same(p, d.from)) d.changed = true;
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    d.cancel();
    // A cancelled pointer (a system gesture, capture taken away) leaves the point where it was dragged, so it settles too.
    if (d.changed) onValueCommit?.(latest.current);
  };

  const onKeyDown = (which: "x" | "y", e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    const big = largeStepMultiplier;
    const p = latest.current;
    const sx = e.shiftKey ? stepX * big : stepX;
    const sy = e.shiftKey ? stepY * big : stepY;
    let next: XYPoint | null = null;
    switch (e.key) {
      case "ArrowLeft":
        next = { x: p.x - sx, y: p.y };
        break;
      case "ArrowRight":
        next = { x: p.x + sx, y: p.y };
        break;
      case "ArrowDown":
        next = { x: p.x, y: p.y - sy };
        break;
      case "ArrowUp":
        next = { x: p.x, y: p.y + sy };
        break;
      case "PageUp":
        next = which === "x" ? { x: p.x + stepX * big, y: p.y } : { x: p.x, y: p.y + stepY * big };
        break;
      case "PageDown":
        next = which === "x" ? { x: p.x - stepX * big, y: p.y } : { x: p.x, y: p.y - stepY * big };
        break;
      case "Home":
        next = which === "x" ? { x: minX, y: p.y } : { x: p.x, y: minY };
        break;
      case "End":
        next = which === "x" ? { x: maxX, y: p.y } : { x: p.x, y: maxY };
        break;
      case "Delete":
      case "Backspace":
        next = reset;
        break;
      default:
        return;
    }
    e.preventDefault();
    if (drag.current) return;
    set(next, true);
  };

  // Touch screen readers change a range input by its own step: take the new number from the input.
  const onInput = (which: "x" | "y", e: ChangeEvent<HTMLInputElement>) => {
    const n = Number(e.target.value);
    if (!Number.isFinite(n) || drag.current) return;
    set(which === "x" ? { x: n, y: latest.current.y } : { x: latest.current.x, y: n }, true);
  };

  const readout = formatValue === false ? null : formatValue ? formatValue(current) : `${formatX(current.x)}, ${formatY(current.y)}`;
  const name0 = typeof label === "string" ? label : (ariaLabel ?? "");
  const axisName = (i: 0 | 1) => (name0 ? `${name0} ${axisLabels[i]}` : axisLabels[i]);
  const lines = grid > 0 ? Array.from({ length: grid - 1 }, (_, i) => ((i + 1) / grid) * 100) : [];

  return (
    <div
      id={id}
      role="group"
      aria-labelledby={label ? labelId : undefined}
      aria-label={label ? undefined : ariaLabel}
      data-disabled={disabled ? "" : undefined}
      className={cn("flex min-w-0 flex-col gap-1.5", className)}
    >
      {label || readout !== null ? (
        <div className={cn("flex min-w-0 items-baseline justify-between gap-3", size === "sm" ? "text-[12px]" : "text-[12.5px]")}>
          {label ? (
            <span id={labelId} className={cn("min-w-0 truncate font-medium", disabled ? "text-muted-foreground" : "text-foreground")}>
              {label}
            </span>
          ) : (
            <span />
          )}
          {readout !== null ? (
            <span aria-hidden="true" dir="ltr" className="flex-none font-mono text-[11.5px] text-muted-foreground tabular-nums">
              {readout}
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        data-su-xy-pad=""
        data-dragging={dragging ? "" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        className={cn(
          "relative w-full touch-none rounded-[10px] border border-border bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] select-none",
          size === "sm" ? "aspect-[4/3]" : "aspect-square",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-crosshair",
        )}
      >
        {/* Grid, axis names and crosshair are clipped to the rounded pad; the thumb is not, so at an edge it shows whole. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
            {lines.map((at) => (
              <g key={at} stroke="color-mix(in srgb, var(--foreground) 8%, transparent)" strokeWidth={1} vectorEffect="non-scaling-stroke">
                <line x1={at} x2={at} y1={0} y2={100} vectorEffect="non-scaling-stroke" />
                <line x1={0} x2={100} y1={at} y2={at} vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
          {/* Axis names on the edges they grow toward (the pad is physical, so it does not mirror in right-to-left pages). */}
          <span dir="ltr" className="absolute right-2 bottom-1.5 text-[10.5px] font-medium text-muted-foreground/80">
            {axisLabels[0]} →
          </span>
          <span dir="ltr" className="absolute top-1.5 left-2 text-[10.5px] font-medium text-muted-foreground/80">
            ↑ {axisLabels[1]}
          </span>
          {/* Crosshair through the point; the focused axis's line darkens. */}
          <span
            className={cn(
              "absolute inset-y-0 w-px -translate-x-1/2 transition-colors duration-(--su-dur-fast) motion-reduce:transition-none",
              axis === "x" ? "bg-[color:var(--su-accent,var(--primary))]" : "bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)]",
            )}
            style={{ left: `${fractionX * 100}%` }}
          />
          <span
            className={cn(
              "absolute inset-x-0 h-px -translate-y-1/2 transition-colors duration-(--su-dur-fast) motion-reduce:transition-none",
              axis === "y" ? "bg-[color:var(--su-accent,var(--primary))]" : "bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)]",
            )}
            style={{ top: `${(1 - fractionY) * 100}%` }}
          />
        </div>
        <span
          className={cn(
            "absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[color:var(--su-accent,var(--primary))] bg-background shadow-[0_1px_3px_rgb(0_0_0/0.25)]",
            "transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
            "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-solid",
            dragging && "scale-110",
          )}
          style={{ left: `${fractionX * 100}%`, top: `${(1 - fractionY) * 100}%` }}
        >
          <input
            type="range"
            className="sr-only"
            aria-label={axisName(0)}
            aria-valuetext={formatX(current.x)}
            aria-orientation="horizontal"
            min={minX}
            max={maxX}
            step={stepX}
            value={current.x}
            disabled={disabled}
            name={name ? `${name}-x` : undefined}
            onChange={(e) => onInput("x", e)}
            onKeyDown={(e) => onKeyDown("x", e)}
            onFocus={() => setAxis("x")}
            onBlur={() => setAxis(null)}
          />
          <input
            type="range"
            className="sr-only"
            aria-label={axisName(1)}
            aria-valuetext={formatY(current.y)}
            aria-orientation="vertical"
            min={minY}
            max={maxY}
            step={stepY}
            value={current.y}
            disabled={disabled}
            name={name ? `${name}-y` : undefined}
            onChange={(e) => onInput("y", e)}
            onKeyDown={(e) => onKeyDown("y", e)}
            onFocus={() => setAxis("y")}
            onBlur={() => setAxis(null)}
          />
        </span>
      </div>
    </div>
  );
}

export default XYPad;
