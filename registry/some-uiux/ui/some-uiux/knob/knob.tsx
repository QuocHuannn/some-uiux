"use client";
/** @registry name="knob" type="ui" title="Knob" description="A rotary control for a parameter: turn it around or drag up and down, Shift for fine moves, the wheel and the keys, a double click to reset, an arc that can grow from a centre, marks, a log scale and a value you can type." */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/bases/audio-ui/elements/knob.tsx and
   apps/www/src/registry/primitives/knob/core.ts @655ee1d.
   Rewritten for some-uiux without the UI SDK kernel: one React component on kit tokens, role="slider" like the kit Slider,
   and the same gestures. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SWEEP_ANGLE, arcPath, angleAt, clamp, fractionOf, keyValue, middleOf, parseTyped, pointAt, rangeHint, scaleOf, snap, valueAtFraction, type ParamRange, type ParamScale } from "./knob-utils";

export * from "./knob-utils";

export type KnobSize = "sm" | "md" | "lg" | "xl";
export type KnobMark = number | { value: number; label?: ReactNode };

export interface KnobProps {
  /** The value (controlled). */
  value?: number;
  /** Starting value, and what a reset (double click, Alt+click, Delete) returns to. Default the middle of the travel. */
  defaultValue?: number;
  /** Every change: while turning, per key and per wheel notch. */
  onValueChange?: (value: number) => void;
  /** Once per gesture: on release, after a key, a reset, a typed value, or when the wheel stops. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  /** Default 1. */
  step?: number;
  /** PageUp / PageDown and Shift with an arrow. Default 10 steps. */
  largeStep?: number;
  /** "log" spreads a wide range evenly by ratio (20 Hz to 20 kHz). Needs min > 0. Default "linear". */
  scale?: ParamScale;
  /** Where the arc grows from, e.g. 0 on a -1…1 pan. Default `min`. */
  anchor?: number;
  /** "circular" follows the pointer around the dial; "vertical" turns it by dragging up and down. Default "circular". */
  dragMode?: "circular" | "vertical";
  /** 40, 48, 64 or 96px. Default "md". */
  size?: KnobSize;
  /** Graduations around the dial; give a label to print it. */
  marks?: readonly KnobMark[];
  /** The line under the dial: the label that swaps to the value while turned, hovered or focused ("auto"), both ("always"), or the label only. Default "auto". */
  valueLabel?: "auto" | "always" | "hidden";
  /** Type the value: Enter or F2 on the knob, or a double click on the value. */
  editable?: boolean;
  /** The value as text, for the readout and screen readers ("8.7 kHz"). */
  formatValue?: (value: number) => string;
  /** Reads typed text. Default: the first number, with k for thousands ("2.5k", "-6 dB"). */
  parseValue?: (text: string) => number | null;
  /** Wheel steps: while the knob has focus ("focus"), whenever the pointer is over it (true), or never. Default "focus". */
  wheel?: boolean | "focus";
  /** Visible name under the dial. */
  label?: ReactNode;
  "aria-label"?: string;
  "aria-describedby"?: string;
  disabled?: boolean;
  /** Submitted with forms as a hidden input. */
  name?: string;
  id?: string;
  className?: string;
}

const SIZE: Record<KnobSize, { box: string; px: number; text: string }> = {
  sm: { box: "size-10", px: 40, text: "text-[11.5px]" },
  md: { box: "size-12", px: 48, text: "text-[12px]" },
  lg: { box: "size-16", px: 64, text: "text-[12.5px]" },
  xl: { box: "size-24", px: 96, text: "text-[13px]" },
};

/** Drag travel, in px, for the whole range in vertical mode. */
const VERTICAL_RANGE_PX = 180;
/** Holding Shift turns this much slower than the pointer. */
const FINE = 0.25;
/** A press that moves less than this is a tap; two taps close together reset. */
const TAP_PX = 4;
const DOUBLE_TAP_MS = 320;
/** How far outside the dial a tick ends and a label sits, in px. */
const TICK_OUT = 6;
const LABEL_OUT = 16;
/** The wheel's notches are one change, committed this long after the last. */
const WHEEL_RUN_MS = 300;

interface Gesture {
  id: number;
  from: number;
  position: number;
  lastAngle: number;
  lastY: number;
  startX: number;
  startY: number;
  moved: number;
  changed: boolean;
  cx: number;
  cy: number;
  dead: number;
}

const markValue = (m: KnobMark) => (typeof m === "number" ? m : m.value);
/** Positions rounded to 1/100 px (and degrees), so the server and the browser print the same style. */
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * A rotary control. Turn it around its centre (or drag up and down with `dragMode="vertical"`), hold Shift for fine
 * moves, Escape gives a drag up. Arrows move a step, PageUp/PageDown or Shift+arrow ten, Home/End jump, Delete resets.
 * A double click (or double tap) and Alt+click reset too. The arc grows from `anchor`, so a pan or a pitch reads from 0.
 */
export function Knob({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  scale: scaleProp = "linear",
  anchor,
  dragMode = "circular",
  size = "md",
  marks,
  valueLabel = "auto",
  editable = false,
  formatValue = String,
  parseValue = parseTyped,
  wheel = "focus",
  label,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  disabled = false,
  name,
  id,
  className,
}: KnobProps) {
  const scale = scaleOf(scaleProp, min, max);
  const range: ParamRange = { min, max, step, largeStep: largeStep ?? step * 10, scale };
  const reset = snap(defaultValue ?? middleOf(range), min, max, step);
  const [own, setOwn] = useState(reset);
  const current = clamp(value ?? own, min, max);
  const latest = useRef(current);

  const base = useId();
  const labelId = `${base}-label`;
  const msgId = `${base}-msg`;
  const dial = useRef<HTMLSpanElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const lastTap = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);

  const s = SIZE[size];
  const fmt = formatValue;
  const cb = useRef({ onValueChange, onValueCommit, value, disabled, wheel, range, step });
  // The handlers and the wheel listener read the latest props and value from these refs, synced after each render.
  useLayoutEffect(() => {
    latest.current = current;
    cb.current = { onValueChange, onValueCommit, value, disabled, wheel, range, step };
  });

  /** Sets a value on the grid; reports it when it changed. Returns the value now held. */
  const update = (next: number) => {
    const { range: r, value: controlled, onValueChange: change } = cb.current;
    const v = snap(next, r.min, r.max, r.step);
    if (v === latest.current) return v;
    if (controlled === undefined) setOwn(v);
    latest.current = v;
    change?.(v);
    return v;
  };
  const commit = (v = latest.current) => cb.current.onValueCommit?.(v);
  const resetNow = () => commit(update(reset));

  /* ── Pointer ── */

  const onPointerDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (disabled || e.button !== 0 || editing) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.focus({ preventScroll: true });
    if (e.altKey) {
      resetNow();
      return;
    }
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    gesture.current = {
      id: e.pointerId,
      from: latest.current,
      position: fractionOf(latest.current, min, max, scale),
      lastAngle: Math.atan2(e.clientY - cy, e.clientX - cx),
      lastY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: 0,
      changed: false,
      cx,
      cy,
      dead: Math.max(2, r.width * 0.08),
    };
    el.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLSpanElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    g.moved = Math.max(g.moved, Math.hypot(e.clientX - g.startX, e.clientY - g.startY));
    if (g.moved <= TAP_PX) return;
    const speed = e.shiftKey ? FINE : 1;
    if (dragMode === "vertical") {
      g.position += ((g.lastY - e.clientY) / VERTICAL_RANGE_PX) * speed;
    } else {
      const angle = Math.atan2(e.clientY - g.cy, e.clientX - g.cx);
      // Inside the hub the angle jumps about; follow it without turning.
      if (Math.hypot(e.clientX - g.cx, e.clientY - g.cy) > g.dead) {
        let d = angle - g.lastAngle;
        if (d > Math.PI) d -= 2 * Math.PI;
        else if (d < -Math.PI) d += 2 * Math.PI;
        g.position += (d / ((SWEEP_ANGLE * Math.PI) / 180)) * speed;
      }
      g.lastAngle = angle;
    }
    g.lastY = e.clientY;
    // Kept unclamped: a pointer gone past an end comes back before the knob does.
    const before = latest.current;
    if (update(valueAtFraction(clamp(g.position, 0, 1), min, max, scale)) !== before) g.changed = true;
  };

  const endGesture = (e: PointerEvent<HTMLSpanElement>, cancelled: boolean) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancelled) {
      if (g.changed) update(g.from);
      lastTap.current = 0;
      return;
    }
    if (g.moved <= TAP_PX) {
      const now = e.timeStamp;
      if (now - lastTap.current <= DOUBLE_TAP_MS) {
        lastTap.current = 0;
        resetNow();
      } else lastTap.current = now;
      return;
    }
    lastTap.current = 0;
    if (g.changed) commit();
  };

  /* ── Keys ── */

  const startEdit = () => {
    setDraft(fmt(latest.current));
    setInvalid(false);
    setEditing(true);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (disabled) return;
    if (e.key === "Escape" && gesture.current) {
      e.preventDefault();
      const g = gesture.current;
      gesture.current = null;
      setDragging(false);
      if (dial.current?.hasPointerCapture(g.id)) dial.current.releasePointerCapture(g.id);
      if (g.changed) update(g.from);
      return;
    }
    if (editable && (e.key === "Enter" || e.key === "F2")) {
      e.preventDefault();
      startEdit();
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      resetNow();
      return;
    }
    const next = keyValue(e.key, e.shiftKey, latest.current, range);
    if (next === null) return;
    e.preventDefault();
    const before = latest.current;
    if (update(next) !== before) commit();
  };

  /* ── Wheel: a native listener, so it can stop the page from scrolling ── */

  useEffect(() => {
    const el = dial.current;
    if (!el) return;
    let timer = 0;
    const onWheel = (e: WheelEvent) => {
      const { disabled: off, wheel: mode, range: r } = cb.current;
      if (off || !mode || e.ctrlKey || e.metaKey) return;
      if (mode === "focus" && document.activeElement !== el) return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : -e.deltaX;
      if (Math.abs(delta) < 0.1) return;
      e.preventDefault();
      const next = keyValue(delta < 0 ? "ArrowUp" : "ArrowDown", e.shiftKey, latest.current, r);
      if (next === null) return;
      update(next);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => cb.current.onValueCommit?.(latest.current), WHEEL_RUN_MS);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(timer);
    };
    // update reads refs only; the listener is bound once.
  }, []);

  /* ── Typing a value ── */

  const finishEdit = (accept: boolean, refocus: boolean) => {
    if (accept) {
      const n = parseValue(draft);
      if (n === null || !Number.isFinite(n)) {
        setInvalid(true);
        return false;
      }
      const before = latest.current;
      if (update(n) !== before) commit();
    }
    setEditing(false);
    setInvalid(false);
    if (refocus) dial.current?.focus({ preventScroll: true });
    return true;
  };

  /* ── Drawing ── */

  const f = fractionOf(current, min, max, scale);
  const anchorF = anchor === undefined ? 0 : fractionOf(anchor, min, max, scale);
  const angle = angleAt(f);
  const ticks = (marks ?? []).map((m) => ({ value: markValue(m), label: typeof m === "number" ? undefined : m.label })).filter((m) => m.value >= min && m.value <= max);
  // Room around the dial for the marks: the same above and below for every knob with labelled marks (so a row of knobs
  // keeps its dials level), and only as wide as this knob's own ticks and labels need on the sides.
  const R = s.px / 2;
  const labelled = ticks.some((m) => m.label !== undefined);
  const padY = ticks.length ? (labelled ? LABEL_OUT + 6 : TICK_OUT + 2) : 0;
  let padX = 0;
  for (const m of ticks) {
    const a = (angleAt(fractionOf(m.value, min, max, scale)) * Math.PI) / 180;
    // A label's half width: about 3px a character at 10px, a little more for anything that is not text.
    const hw = m.label === undefined ? 1 : typeof m.label === "string" || typeof m.label === "number" ? String(m.label).length * 3 + 2 : 12;
    padX = Math.max(padX, Math.abs(Math.sin(a)) * (m.label === undefined ? R + TICK_OUT : R + LABEL_OUT) + hw - R);
  }
  padX = Math.ceil(padX);
  const padTop = padY;
  const padBottom = padY;
  const cx = padX + R;
  const cy = padTop + R;
  const lo = Math.min(f, anchorF);
  const hi = Math.max(f, anchorF);
  const track = arcPath(24, 24, 21.5, 0, 1);
  const fill = arcPath(24, 24, 21.5, anchorF, f);
  const text = fmt(current);
  const showValue = valueLabel === "always" || (valueLabel === "auto" && !label);
  const hasLine = valueLabel !== "hidden" || label !== undefined || editing;

  return (
    <div
      role={disabled ? "group" : undefined}
      aria-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      className={cn("group/knob inline-flex flex-col items-center gap-1.5", disabled && "opacity-50", className)}
    >
      <div className="relative" style={{ width: s.px + padX * 2, height: s.px + padTop + padBottom }}>
        {ticks.map((m) => {
          const mf = fractionOf(m.value, min, max, scale);
          const on = mf >= lo - 1e-9 && mf <= hi + 1e-9;
          const tick = pointAt(cx, cy, R + TICK_OUT - 2, mf);
          const tag = pointAt(cx, cy, R + LABEL_OUT, mf);
          return (
            <span key={m.value} aria-hidden="true">
              <span
                className={cn("absolute h-1 w-px -translate-x-1/2 -translate-y-1/2", on ? "bg-primary" : "bg-[color-mix(in_srgb,var(--foreground)_32%,transparent)]")}
                style={{ left: r2(tick.x), top: r2(tick.y), rotate: `${r2(angleAt(mf))}deg` }}
              />
              {m.label !== undefined && (
                <span
                  className={cn("absolute -translate-x-1/2 -translate-y-1/2 text-[10px] leading-none whitespace-nowrap tabular-nums", on ? "text-foreground" : "text-muted-foreground")}
                  style={{ left: r2(tag.x), top: r2(tag.y) }}
                >
                  {m.label}
                </span>
              )}
            </span>
          );
        })}
        <span
          ref={dial}
          id={id}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          aria-valuetext={text}
          aria-disabled={disabled || undefined}
          aria-label={label ? undefined : ariaLabel}
          aria-labelledby={label ? labelId : undefined}
          aria-describedby={[ariaDescribedBy, invalid ? msgId : ""].filter(Boolean).join(" ") || undefined}
          aria-keyshortcuts={editable ? "Enter F2" : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endGesture(e, false)}
          onPointerCancel={(e) => endGesture(e, true)}
          onLostPointerCapture={(e) => endGesture(e, false)}
          onKeyDown={onKeyDown}
          className={cn(
            "absolute touch-none rounded-full outline-none select-none [-webkit-touch-callout:none]",
            disabled ? "cursor-not-allowed" : dragMode === "vertical" ? "cursor-ns-resize" : dragging ? "cursor-grabbing" : "cursor-grab",
            focusRing,
            s.box,
          )}
          style={{ left: padX, top: padTop }}
        >
          <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
            {track && <path d={track} fill="none" strokeWidth={3} strokeLinecap="round" className="stroke-[color-mix(in_srgb,var(--foreground)_11%,transparent)]" />}
            {fill && <path d={fill} fill="none" strokeWidth={3} strokeLinecap="round" className="stroke-primary" />}
          </svg>
          {/* The cap turns; its needle points at the value. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-[15%] rounded-full bg-card",
              "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_1px_3px_rgb(0_0_0/0.16),inset_0_1px_0_rgb(255_255_255/0.08)]",
              "transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
              dragging && "scale-[1.04]",
            )}
            style={{ rotate: `${r2(angle)}deg` }}
          >
            <span className="absolute top-[9%] left-1/2 h-[30%] w-[2px] -translate-x-1/2 rounded-full bg-foreground" />
          </span>
        </span>
      </div>

      {hasLine && (
        <div className={cn("grid min-h-4 max-w-full place-items-center text-center leading-4", s.text)}>
          {editing ? (
            <input
              autoFocus
              value={draft}
              aria-label={`${typeof label === "string" ? label : ariaLabel ?? "Value"}, type a value`}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? msgId : undefined}
              inputMode="decimal"
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                setDraft(e.target.value);
                setInvalid(false);
              }}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  e.preventDefault();
                  finishEdit(true, true);
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  finishEdit(false, true);
                }
              }}
              onBlur={() => {
                if (!finishEdit(true, false)) finishEdit(false, false);
              }}
              className={cn(
                "h-5 w-[8ch] min-w-0 rounded-[6px] bg-card px-1 text-center tabular-nums outline-none",
                "shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_3px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
                "aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.8),0_0_0_3px_rgb(239_68_68/0.2)]",
              )}
            />
          ) : (
            <>
              {label !== undefined && (
                <span
                  id={labelId}
                  className={cn(
                    "col-start-1 row-start-1 truncate font-medium text-foreground",
                    valueLabel === "auto" &&
                      "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/knob:opacity-0 group-has-[:focus-visible]/knob:opacity-0 group-data-dragging/knob:opacity-0 motion-reduce:transition-none",
                  )}
                >
                  {label}
                </span>
              )}
              {valueLabel !== "hidden" && (
                <span
                  aria-hidden="true"
                  onDoubleClick={editable && !disabled ? startEdit : undefined}
                  className={cn(
                    "tabular-nums whitespace-nowrap text-muted-foreground",
                    valueLabel === "always" && label !== undefined ? "" : "col-start-1 row-start-1",
                    !showValue &&
                      "opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/knob:opacity-100 group-has-[:focus-visible]/knob:opacity-100 group-data-dragging/knob:opacity-100 motion-reduce:transition-none",
                    editable && !disabled && "cursor-text",
                  )}
                >
                  {text}
                </span>
              )}
            </>
          )}
        </div>
      )}
      <span id={msgId} role="status" className="sr-only">
        {invalid ? rangeHint(min, max, fmt) : ""}
      </span>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  );
}


export default Knob;
