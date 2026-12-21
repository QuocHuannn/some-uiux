"use client";
/** @registry name="angle-field" type="ui" title="Angle Field" description="An angle as a settings row: a dial that goes all the way round and an input in degrees. Press the dial to point it, drag around it (Shift for fine turns), Escape to give the drag up; the keys step past 359° back to 0°. Compass or maths convention." */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/bases/audio-ui/elements/angle-field.tsx and
   the `wrap` dial of apps/www/src/registry/primitives/knob/core.ts @35c14c8.
   Rewritten for some-uiux without the UI SDK kernel: a self-contained full-turn dial (role="slider") on kit tokens beside a
   typed degrees input, with relative dragging and a fine mode. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface AngleFieldProps {
  /** Degrees, 0 up to (but not) 360 (controlled). */
  value?: number;
  /** Starting angle, and what a reset returns to. Default 0. */
  defaultValue?: number;
  /** Every change: each move of a drag, each key, each typed value. */
  onValueChange?: (value: number) => void;
  /** Once per gesture: on release, after a key, a reset or a typed value. Not after a drag given up with Escape. */
  onValueCommit?: (value: number) => void;
  /** Default 1. */
  step?: number;
  /** Page keys and Shift with an arrow. Default 15. */
  largeStep?: number;
  /** "compass": 0° points up and angles turn clockwise (CSS gradients, headings). "math": 0° points right and angles turn counter-clockwise. Default "compass". */
  convention?: "compass" | "math";
  /** Visible name; it names the dial and the input. */
  label?: ReactNode;
  "aria-label"?: string;
  /** "inline": the label on the left, the dial and input on the right. "stack": the label above. Default "inline". */
  layout?: "inline" | "stack";
  /** 32 or 40px dial. Default "md". */
  size?: "sm" | "md";
  /** Show the typed degrees input beside the dial. Default true. */
  input?: boolean;
  /** The angle as text for screen readers. Default "135°". */
  formatValue?: (value: number) => string;
  disabled?: boolean;
  /** Submitted with forms as a hidden input. */
  name?: string;
  id?: string;
  className?: string;
}

/** Holding Shift turns this much slower than the pointer. */
const FINE = 0.25;
/** Inside this radius (px) the pointer's angle is too jumpy to follow. */
const HUB_PX = 4;
const TICKS = [0, 45, 90, 135, 180, 225, 270, 315];

const decimals = (step: number) => {
  const dot = String(step).indexOf(".");
  return dot < 0 ? 0 : String(step).length - dot - 1;
};
/** On the step grid, wrapped into [0, 360): a step past 359° is 0° again. Not a finite number: 0°. */
export function wrapAngle(n: number, step = 1) {
  if (!Number.isFinite(n)) return 0;
  const snapped = Math.round(n / step) * step;
  const wrapped = ((snapped % 360) + 360) % 360;
  return Number((wrapped >= 360 - 1e-9 ? 0 : wrapped).toFixed(decimals(step)));
}
/** The shortest signed turn from `a` to `b`, in degrees (-180, 180]. */
const turn = (a: number, b: number) => {
  const d = (((b - a) % 360) + 540) % 360 - 180;
  return d === -180 ? 180 : d;
};
/** Screen angle, clockwise from the top, of a value in the given convention. */
const toScreen = (v: number, convention: "compass" | "math") => (convention === "compass" ? v : 90 - v);
const polar = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180;
  return { x: 20 + r * Math.sin(rad), y: 20 - r * Math.cos(rad) };
};
const r2 = (n: number) => Math.round(n * 100) / 100;

interface Drag {
  id: number;
  from: number;
  raw: number;
  lastAngle: number | null;
  cx: number;
  cy: number;
  changed: boolean;
  cancel: () => void;
}

/**
 * An angle in a settings row: a full-turn dial and a degrees input showing the same value. Press the dial to point it at
 * the pointer and drag around it; Shift turns a quarter as fast for fine work, Escape gives the drag up, Alt+click and
 * Delete reset. Arrows step, Shift+arrow and Page keys take a large step, Home is 0° and End the last step before 360°;
 * every step wraps.
 */
export function AngleField({
  value,
  defaultValue = 0,
  onValueChange,
  onValueCommit,
  step = 1,
  largeStep = 15,
  convention = "compass",
  label,
  "aria-label": ariaLabel,
  layout = "inline",
  size = "md",
  input = true,
  formatValue = (n) => `${n}°`,
  disabled = false,
  name,
  id,
  className,
}: AngleFieldProps) {
  const reset = wrapAngle(defaultValue, step);
  const [own, setOwn] = useState(reset);
  const current = wrapAngle(value ?? own, step);
  const latest = useRef(current);
  useLayoutEffect(() => {
    latest.current = current;
  });
  const drag = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);
  // Unmounted mid-drag: drop the document Escape listener with it.
  useEffect(() => () => drag.current?.cancel(), []);
  const [draft, setDraft] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);

  const base = useId();
  const labelId = `${base}-label`;
  const dialId = id ?? `${base}-dial`;

  const set = (next: number, commit: boolean) => {
    const v = wrapAngle(next, step);
    if (v !== latest.current) {
      latest.current = v;
      setOwn(v);
      onValueChange?.(v);
    }
    if (commit) onValueCommit?.(v);
    return v;
  };

  const angleAt = (d: Pick<Drag, "cx" | "cy">, x: number, y: number) => {
    const dx = x - d.cx;
    const dy = y - d.cy;
    if (Math.hypot(dx, dy) < HUB_PX) return null;
    const screen = (Math.atan2(dx, -dy) * 180) / Math.PI;
    return convention === "compass" ? screen : 90 - screen;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    if (e.altKey) {
      set(reset, true);
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const target = e.currentTarget;
    const pointerId = e.pointerId;
    const doc = target.ownerDocument;
    const escape = (k: globalThis.KeyboardEvent) => {
      if (k.key !== "Escape" || !drag.current) return;
      k.preventDefault();
      k.stopPropagation();
      const d = drag.current;
      d.cancel();
      set(d.from, false);
    };
    const cancel = () => {
      doc.removeEventListener("keydown", escape, true);
      drag.current = null;
      setDragging(false);
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    };
    const from = latest.current;
    const d: Drag = { id: pointerId, from, raw: from, lastAngle: null, cx, cy, changed: false, cancel };
    const at = angleAt(d, e.clientX, e.clientY);
    // A press on the dial points it there; a press on the hub keeps the angle and only starts the drag.
    if (at !== null) {
      d.raw = at;
      d.lastAngle = at;
    }
    doc.addEventListener("keydown", escape, true);
    drag.current = d;
    target.setPointerCapture(pointerId);
    setDragging(true);
    d.changed = set(d.raw, false) !== from;
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const at = angleAt(d, e.clientX, e.clientY);
    if (at === null) return;
    if (d.lastAngle !== null) d.raw += turn(d.lastAngle, at) * (e.shiftKey ? FINE : 1);
    d.lastAngle = at;
    if (set(d.raw, false) !== d.from) d.changed = true;
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    d.cancel();
    // A cancelled pointer (a system gesture, capture taken away) leaves the dial where it was turned, so it settles too.
    if (d.changed) onValueCommit?.(latest.current);
  };

  const keyStep = (e: KeyboardEvent<HTMLElement>): number | null => {
    const big = e.shiftKey ? largeStep : step;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        return latest.current + big;
      case "ArrowLeft":
      case "ArrowDown":
        return latest.current - big;
      case "PageUp":
        return latest.current + largeStep;
      case "PageDown":
        return latest.current - largeStep;
      default:
        return null;
    }
  };

  const onDialKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    let next = keyStep(e);
    if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 360 - step;
    else if (e.key === "Delete" || e.key === "Backspace") next = reset;
    if (next === null) return;
    e.preventDefault();
    if (drag.current) return;
    set(next, true);
  };

  /** Enter keeps refused text in the input, marked invalid, to be corrected; leaving the input puts the angle back. */
  const applyDraft = (leaving: boolean) => {
    if (draft === null) return;
    const n = Number.parseFloat(draft.replace(",", "."));
    if (Number.isFinite(n)) {
      setDraft(null);
      setRefused(false);
      set(n, true);
    } else if (leaving || draft.trim() === "") {
      setDraft(null);
      setRefused(false);
    } else {
      setRefused(true);
    }
  };

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyDraft(false);
      return;
    }
    if (e.key === "Escape") {
      if (draft !== null || refused) {
        e.preventDefault();
        e.stopPropagation();
        setDraft(null);
        setRefused(false);
      }
      return;
    }
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown" && e.key !== "PageUp" && e.key !== "PageDown") return;
    const next = keyStep(e);
    if (next === null) return;
    e.preventDefault();
    setDraft(null);
    setRefused(false);
    set(next, true);
  };

  const screen = toScreen(current, convention);
  const tip = polar(screen, 13);
  const start = polar(toScreen(0, convention), 17);
  const end = polar(screen, 17);
  const sector =
    current === 0
      ? null
      : `M20 20 L${r2(start.x)} ${r2(start.y)} A17 17 0 ${current > 180 ? 1 : 0} ${convention === "compass" ? 1 : 0} ${r2(end.x)} ${r2(end.y)} Z`;
  const named = label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel };
  const inputName = typeof label === "string" ? label : ariaLabel;
  const dialPx = size === "sm" ? "size-8" : "size-10";

  return (
    <div
      role="group"
      {...named}
      data-disabled={disabled ? "" : undefined}
      className={cn(
        "flex min-w-0",
        layout === "inline" ? "items-center justify-between gap-3" : "flex-col gap-1.5",
        className,
      )}
    >
      {label ? (
        <span id={labelId} className={cn("min-w-0 truncate font-medium", disabled ? "text-muted-foreground" : "text-foreground", size === "sm" ? "text-[12px]" : "text-[12.5px]")}>
          {label}
        </span>
      ) : null}
      <div className={cn("flex flex-none items-center gap-2", disabled && "opacity-50")}>
        <div
          id={dialId}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          {...named}
          aria-valuemin={0}
          aria-valuemax={360 - step}
          aria-valuenow={current}
          aria-valuetext={formatValue(current)}
          aria-disabled={disabled || undefined}
          data-dragging={dragging ? "" : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onKeyDown={onDialKeyDown}
          className={cn(
            "relative flex-none touch-none rounded-full select-none pointer-coarse:size-11",
            dialPx,
            disabled ? "cursor-not-allowed" : "cursor-grab data-dragging:cursor-grabbing",
            focusRing,
          )}
        >
          <svg aria-hidden="true" viewBox="0 0 40 40" className="size-full overflow-visible">
            <circle cx={20} cy={20} r={19} className="fill-[color-mix(in_srgb,var(--muted)_70%,var(--background))] stroke-border" strokeWidth={1} />
            {sector ? <path d={sector} className="fill-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,transparent)]" /> : null}
            {TICKS.map((t) => {
              const a = polar(toScreen(t, convention), 19);
              const b = polar(toScreen(t, convention), t % 90 === 0 ? 15.5 : 17);
              return <line key={t} x1={r2(a.x)} y1={r2(a.y)} x2={r2(b.x)} y2={r2(b.y)} strokeWidth={1} className="stroke-[color-mix(in_srgb,var(--foreground)_28%,transparent)]" />;
            })}
            <line x1={20} y1={20} x2={r2(tip.x)} y2={r2(tip.y)} strokeWidth={2.25} strokeLinecap="round" className="stroke-[color:var(--su-accent,var(--primary))]" />
            <circle cx={r2(tip.x)} cy={r2(tip.y)} r={2.5} className="fill-[color:var(--su-accent,var(--primary))]" />
            <circle cx={20} cy={20} r={2} className="fill-foreground" />
          </svg>
        </div>
        {input ? (
          <span
            className={cn(
              "relative flex h-7 w-[4.25rem] items-center rounded-[8px] border bg-background pointer-coarse:h-9",
              refused ? "border-destructive" : "border-input",
              "focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring focus-within:outline-solid",
            )}
          >
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              aria-label={inputName ? `${inputName} in degrees` : "Degrees"}
              aria-invalid={refused || undefined}
              disabled={disabled}
              value={draft ?? String(current)}
              onChange={(e) => {
                setDraft(e.target.value);
                setRefused(false);
              }}
              onFocus={(e) => e.currentTarget.select()}
              onBlur={() => applyDraft(true)}
              onKeyDown={onInputKeyDown}
              className="h-full w-full min-w-0 bg-transparent pr-4 pl-2 text-right font-mono text-[12px] text-foreground tabular-nums outline-none"
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-1.5 font-mono text-[12px] text-muted-foreground">
              °
            </span>
          </span>
        ) : null}
      </div>
      {name ? <input type="hidden" name={name} value={current} /> : null}
    </div>
  );
}

export default AngleField;
