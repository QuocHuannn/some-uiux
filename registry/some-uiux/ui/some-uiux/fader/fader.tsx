"use client";
/** @registry name="fader" type="ui" title="Fader" description="A mixer-style linear control: vertical or horizontal, a cap you grab without a jump, Shift for fine moves, a fill that can grow from a centre, a scale of marks, an optional level meter beside the track, a double click to reset, a value you can type, and a motor that drives the cap to a recalled value and lets go when you grab it." */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/bases/audio-ui/elements/fader.tsx and
   apps/www/src/registry/primitives/fader/core.ts @655ee1d.
   Rewritten for some-uiux without the UI SDK kernel: one React component on kit tokens, role="slider" like the kit Slider,
   and the knob's parameter math. */
/* The motor (a value set by someone else drives the cap there, your hand takes it back) is adapted from hiteshbandhu/bevel
   (MIT, © 2026 the Bevel authors) packages/ui/src/components/motorized-fader.tsx @dc3ffb7. Rewritten on the kit's spring: it
   can be grabbed mid-travel, keeps its speed when sent somewhere else, and moves the fill and the readout with the cap. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { clamp, fractionOf, keyValue, middleOf, parseTyped, rangeHint, scaleOf, snap, valueAtFraction, type ParamRange, type ParamScale } from "@/components/ui/some-uiux/knob/knob-utils";

export type FaderSize = "sm" | "md" | "lg";
export type FaderMark = number | { value: number; label?: ReactNode };

export interface FaderProps {
  /** The value (controlled). */
  value?: number;
  /** Starting value, and what a reset (double click, Alt+click, Delete) returns to. Default the middle of the travel. */
  defaultValue?: number;
  /** Every change: while dragging, per key and per wheel notch. */
  onValueChange?: (value: number) => void;
  /** Once per gesture: on release, after a key, a reset, a typed value, or when the wheel stops. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  /** Default 1. */
  step?: number;
  /** PageUp / PageDown and Shift with an arrow. Default 10 steps. */
  largeStep?: number;
  /** "log" spreads a wide range by ratio. Needs min > 0. Default "linear". */
  scale?: ParamScale;
  /** Where the fill grows from, e.g. 0 on a -50…50 balance. Default `min`. */
  anchor?: number;
  /** Default "vertical". */
  orientation?: "vertical" | "horizontal";
  /** Track and cap size. Default "md". */
  size?: FaderSize;
  /** Length of a vertical fader's travel (px or any CSS length). Default 160. A horizontal fader fills its width. */
  length?: number | string;
  /** A scale beside the track; give a label to print it. */
  marks?: readonly FaderMark[];
  /** Grip lines on the cap. Default 3; false for a plain cap. */
  thumbMarks?: number | false;
  /** The value next to the cap while hovered, dragged or focused ("auto"), on its own line ("always"), or never. Default "auto". */
  valueLabel?: "auto" | "always" | "hidden";
  /** Type the value: Enter or F2 on the cap, or a double click on the value. */
  editable?: boolean;
  /** The value as text, for the readout and screen readers ("-6 dB"). */
  formatValue?: (value: number) => string;
  /** Reads typed text. Default: the first number, with k for thousands ("-6 dB", "2.5k"). */
  parseValue?: (text: string) => number | null;
  /** Wheel steps while the cap has focus ("focus"), whenever the pointer is over the fader (true), or never. Default "focus". */
  wheel?: boolean | "focus";
  /**
   * A value set from outside (a scene recalled, an agent's move) drives the cap there instead of jumping it. The value is
   * already the new one while the cap travels; grabbing the cap stops it where it is and that becomes the value. Your own
   * moves stay immediate. With reduced motion the cap is there at once. Default false.
   */
  motor?: boolean;
  /** A live level, 0 to 1, drawn as a meter beside the track (the input of a mic gain, the output of a voice). */
  level?: number;
  /** Visible name: above a vertical fader, left of a horizontal one. */
  label?: ReactNode;
  "aria-label"?: string;
  "aria-describedby"?: string;
  disabled?: boolean;
  /** Submitted with forms as a hidden input. */
  name?: string;
  id?: string;
  className?: string;
}

/** Along the travel × across it, in px, per size: track thickness, cap length along and across, grip length. */
const SIZE: Record<FaderSize, { track: number; along: number; across: number; grip: number; text: string }> = {
  sm: { track: 4, along: 12, across: 20, grip: 8, text: "text-[11.5px]" },
  md: { track: 6, along: 16, across: 28, grip: 12, text: "text-[12px]" },
  lg: { track: 8, along: 20, across: 32, grip: 14, text: "text-[12.5px]" },
};

const FINE = 0.25;
const TAP_PX = 4;
const DOUBLE_TAP_MS = 320;
const WHEEL_RUN_MS = 300;
/** The motor: no overshoot, most of the way in a third of a second. In shares of the travel, so it rests under 0.1%. */
const MOTOR = { stiffness: 150, damping: 25, rest: 0.0008 };

interface Gesture {
  id: number;
  from: number;
  position: number;
  last: number;
  start: { x: number; y: number };
  moved: number;
  changed: boolean;
  length: number;
}

const markValue = (m: FaderMark) => (typeof m === "number" ? m : m.value);
const pct = (f: number) => `${Math.round(f * 10000) / 100}%`;

/**
 * A linear control in the style of a mixer: press the track to jump there, grab the cap to move it from where it is,
 * hold Shift for fine moves, Escape to give a drag up. Arrows move a step (up and right raise it), PageUp/PageDown or
 * Shift+arrow ten, Home/End jump, Delete resets; a double click or Alt+click resets too. With `motor`, a value set from
 * outside drives the cap there, until a hand takes it.
 */
export function Fader({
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
  orientation = "vertical",
  size = "md",
  length = 160,
  marks,
  thumbMarks = 3,
  valueLabel = "auto",
  editable = false,
  formatValue = String,
  parseValue = parseTyped,
  wheel = "focus",
  motor = false,
  level,
  label,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  disabled = false,
  name,
  id,
  className,
}: FaderProps) {
  const vertical = orientation === "vertical";
  const scale = scaleOf(scaleProp, min, max);
  const range: ParamRange = { min, max, step, largeStep: largeStep ?? step * 10, scale };
  const reset = snap(defaultValue ?? middleOf(range), min, max, step);
  const [own, setOwn] = useState(reset);
  const current = clamp(value ?? own, min, max);
  const latest = useRef(current);

  const base = useId();
  const labelId = `${base}-label`;
  const msgId = `${base}-msg`;
  const rail = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const control = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const lastTap = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const s = SIZE[size];
  const fmt = formatValue;
  const cb = useRef({ onValueChange, onValueCommit, value, disabled, wheel, range });
  /** Where the cap is drawn while the motor drives it (a share of the travel); null when it sits at the value. */
  const [travel, setTravel] = useState<number | null>(null);
  const drive = useRef<SpringHandle | null>(null);
  const target = fractionOf(current, min, max, scale);
  const lastTarget = useRef(target);
  useEffect(() => () => drive.current?.stop(), []);
  /** Stops the motor and says where it left the cap; null when it was not running. */
  const stopMotor = () => {
    const d = drive.current;
    if (!d?.running) return null;
    d.stop();
    setTravel(null);
    return d.value;
  };
  // The handlers and the wheel listener read the latest props and value from these refs, synced after each render. The
  // motor starts only when the target moved since the last one, so the state it sets ends the chain.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  useLayoutEffect(() => {
    // A value the hand set is in `latest` already; anything else came from outside.
    const outside = current !== latest.current;
    const from = lastTarget.current;
    lastTarget.current = target;
    if (!motor || gesture.current) stopMotor();
    else if (from !== target && (outside || drive.current?.running)) {
      const d = (drive.current ??= createSpring(from, { config: MOTOR, onUpdate: setTravel, onRest: () => setTravel(null) }));
      if (!d.running) d.jump(from);
      d.set(target);
    }
    latest.current = current;
    cb.current = { onValueChange, onValueCommit, value, disabled, wheel, range };
  });

  const update = (next: number) => {
    const { range: r, value: controlled, onValueChange: change } = cb.current;
    const v = snap(next, r.min, r.max, r.step);
    if (v === latest.current) return v;
    // A key, the wheel or a typed value while the cap travels: it is there at once.
    stopMotor();
    if (controlled === undefined) setOwn(v);
    latest.current = v;
    change?.(v);
    return v;
  };
  const commit = (v = latest.current) => cb.current.onValueCommit?.(v);
  const resetNow = () => commit(update(reset));

  /** The share of the travel under a pointer: 0 at min (bottom or left), 1 at max. */
  const shareAt = (x: number, y: number) => {
    const r = rail.current!.getBoundingClientRect();
    return vertical ? (r.bottom - y) / (r.height || 1) : (x - r.left) / (r.width || 1);
  };

  /* ── Pointer ── */

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || editing || !rail.current) return;
    if ((e.target as HTMLElement).closest("[data-fader-readout]")) return;
    e.preventDefault();
    thumb.current?.focus({ preventScroll: true });
    if (e.altKey) {
      resetNow();
      return;
    }
    const onCap = !!thumb.current?.contains(e.target as Node);
    const r = rail.current.getBoundingClientRect();
    const from = latest.current;
    const stopped = stopMotor();
    // The cap moves from where it is drawn, mid-travel too; a press on the track jumps there first.
    const position = onCap ? (stopped ?? fractionOf(from, min, max, scale)) : clamp(shareAt(e.clientX, e.clientY), 0, 1);
    gesture.current = {
      id: e.pointerId,
      from,
      position,
      last: vertical ? e.clientY : e.clientX,
      start: { x: e.clientX, y: e.clientY },
      moved: 0,
      changed: false,
      length: (vertical ? r.height : r.width) || 1,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    if (!onCap || stopped !== null) {
      lastTap.current = 0;
      if (update(valueAtFraction(position, min, max, scale)) !== from) gesture.current.changed = true;
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    g.moved = Math.max(g.moved, Math.hypot(e.clientX - g.start.x, e.clientY - g.start.y));
    const now = vertical ? e.clientY : e.clientX;
    const delta = vertical ? g.last - now : now - g.last;
    g.last = now;
    // Kept unclamped: a pointer gone past an end comes back before the cap does.
    g.position += (delta / g.length) * (e.shiftKey ? FINE : 1);
    const before = latest.current;
    if (update(valueAtFraction(clamp(g.position, 0, 1), min, max, scale)) !== before) g.changed = true;
  };

  const endGesture = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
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
    if (g.moved <= TAP_PX && !g.changed) {
      const t = e.timeStamp;
      if (t - lastTap.current <= DOUBLE_TAP_MS) {
        lastTap.current = 0;
        resetNow();
      } else lastTap.current = t;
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
      if (control.current?.hasPointerCapture(g.id)) control.current.releasePointerCapture(g.id);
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

  useEffect(() => {
    const el = control.current;
    if (!el) return;
    let timer = 0;
    const onWheel = (e: WheelEvent) => {
      const { disabled: off, wheel: mode, range: r } = cb.current;
      if (off || !mode || e.ctrlKey || e.metaKey) return;
      if (mode === "focus" && document.activeElement !== thumb.current) return;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- update reads refs only; the listener is bound once
  }, []);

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
    if (refocus) thumb.current?.focus({ preventScroll: true });
    return true;
  };

  /* ── Drawing ── */

  const f = travel ?? target;
  const anchorF = anchor === undefined ? 0 : fractionOf(anchor, min, max, scale);
  const lo = Math.min(f, anchorF);
  const hi = Math.max(f, anchorF);
  const text = fmt(current);
  const ticks = (marks ?? []).map((m) => ({ value: markValue(m), label: typeof m === "number" ? undefined : m.label })).filter((m) => m.value >= min && m.value <= max);
  const labelled = ticks.some((m) => m.label !== undefined);
  const meter = level === undefined ? null : clamp(level, 0, 1);
  const lineEdit = editing && valueLabel === "always";
  const bubbleEdit = editing && !lineEdit;
  /** Moves something as long as its window by a share of that length: up, or to the right. */
  const slide = (at: number) => ({ transform: vertical ? `translateY(${pct(-at)})` : `translateX(${pct(at)})` });
  /**
   * The layers that carry the cap and the bubble are as long as the travel. They hang back from the value towards the
   * side a page does not scroll to (up, or left; right in a right-to-left page), so they never widen it.
   */
  const carrier = { style: vertical ? slide(f) : { ["--su-at" as string]: Math.round(f * 10000) / 10000 }, className: cn("pointer-events-none absolute inset-0", !vertical && "[transform:translateX(calc((var(--su-at)-1)*100%))] rtl:[transform:translateX(calc(var(--su-at)*100%))]") };
  const atValue = "right-0 translate-x-1/2 rtl:right-auto rtl:left-0 rtl:-translate-x-1/2";
  const reveal =
    "opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/fader:opacity-100 group-has-[:focus-visible]/fader:opacity-100 group-data-dragging/fader:opacity-100 motion-reduce:transition-none";

  const editor = (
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
        "h-5 w-[8ch] min-w-0 rounded-[6px] bg-card px-1 text-center text-[12px] text-foreground tabular-nums outline-none",
        "shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_3px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
        "aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.8),0_0_0_3px_rgb(239_68_68/0.2)]",
      )}
    />
  );

  const readoutLine =
    valueLabel === "always" ? (
      <div data-fader-readout className={cn("flex min-h-5 items-center tabular-nums text-muted-foreground", vertical ? "justify-center" : "justify-end", s.text)}>
        {lineEdit ? (
          editor
        ) : (
          <span aria-hidden="true" onDoubleClick={editable && !disabled ? startEdit : undefined} className={cn("whitespace-nowrap", editable && !disabled && "cursor-text")}>
            {text}
          </span>
        )}
      </div>
    ) : null;

  const scaleMarks = ticks.length ? (
    <div aria-hidden="true" className={cn("relative", vertical ? "self-stretch" : "mx-0")} style={vertical ? { marginBlock: s.along / 2 } : { marginInline: s.along / 2 }}>
      {/* Gives the column the width of its widest label. */}
      {vertical && labelled && (
        <div className="invisible flex h-0 flex-col overflow-hidden pe-3 text-[10px] leading-none tabular-nums">
          {ticks.map((m) => (
            <span key={m.value} className="whitespace-nowrap">
              {m.label}
            </span>
          ))}
        </div>
      )}
      {ticks.map((m) => {
        const mf = fractionOf(m.value, min, max, scale);
        const on = mf >= lo - 1e-9 && mf <= hi + 1e-9;
        return (
          <span
            key={m.value}
            className={cn("absolute flex items-center gap-1", vertical ? "end-0 translate-y-1/2 flex-row-reverse" : "top-0 -translate-x-1/2 flex-col")}
            style={vertical ? { bottom: pct(mf) } : { left: pct(mf) }}
          >
            <span className={cn(vertical ? "h-px w-1.5" : "h-1.5 w-px", on ? "bg-primary" : "bg-[color-mix(in_srgb,var(--foreground)_32%,transparent)]")} />
            {m.label !== undefined && (
              <span className={cn("text-[10px] leading-none whitespace-nowrap tabular-nums", on ? "text-foreground" : "text-muted-foreground")}>{m.label}</span>
            )}
          </span>
        );
      })}
    </div>
  ) : null;

  return (
    <div
      role={disabled ? "group" : undefined}
      aria-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      data-travelling={travel !== null || undefined}
      data-orientation={orientation}
      className={cn("group/fader", vertical ? "inline-flex flex-col items-center gap-2" : "flex w-full flex-col gap-2", disabled && "opacity-50", className)}
    >
      {(label !== undefined || (!vertical && valueLabel === "always")) && (
        <div className={cn("flex items-baseline gap-3 text-[13px]", vertical ? "justify-center" : "justify-between")}>
          {label !== undefined && (
            <span id={labelId} className={cn("font-medium", vertical && s.text)}>
              {label}
            </span>
          )}
          {!vertical && readoutLine}
        </div>
      )}

      <div className={cn("flex", vertical ? "flex-row items-stretch gap-1.5" : "flex-col gap-1")}>
        {vertical && scaleMarks}
        <div
          ref={control}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endGesture(e, false)}
          onPointerCancel={(e) => endGesture(e, true)}
          onLostPointerCapture={(e) => endGesture(e, false)}
          className={cn("relative flex touch-none justify-center select-none [-webkit-touch-callout:none]", disabled ? "cursor-not-allowed" : "cursor-pointer", vertical ? "flex-col" : cn("w-full min-w-32", valueLabel === "auto" && "mt-6"))}
          style={vertical ? { height: length, width: s.across, paddingBlock: s.along / 2 } : { height: s.across, paddingInline: s.along / 2 }}
        >
          <div ref={rail} className={cn("relative", vertical ? "mx-auto h-full" : "my-auto w-full")} style={vertical ? { width: s.track } : { height: s.track }}>
            <span aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_11%,transparent)]">
              {/* One window on each side of the anchor; the fill slides out of the anchor inside its own. */}
              {[
                { from: anchorF, span: 1 - anchorF, filled: f - anchorF, sign: 1 },
                { from: 0, span: anchorF, filled: anchorF - f, sign: -1 },
              ].map(
                (side) =>
                  side.span > 0 && (
                    <span key={side.sign} className="absolute overflow-hidden" style={vertical ? { insetInline: 0, bottom: pct(side.from), height: pct(side.span) } : { insetBlock: 0, left: pct(side.from), width: pct(side.span) }}>
                      <span className="absolute inset-0 bg-primary" style={slide(side.sign * (clamp(side.filled / side.span, 0, 1) - 1))} />
                    </span>
                  ),
              )}
            </span>
            <span className={cn(carrier.className, "z-10")} style={carrier.style}>
            <span
              ref={thumb}
              id={id}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-orientation={orientation}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={current}
              aria-valuetext={text}
              aria-disabled={disabled || undefined}
              aria-label={label !== undefined ? undefined : ariaLabel}
              aria-labelledby={label !== undefined ? labelId : undefined}
              aria-describedby={[ariaDescribedBy, invalid ? msgId : ""].filter(Boolean).join(" ") || undefined}
              aria-keyshortcuts={editable ? "Enter F2" : undefined}
              onKeyDown={onKeyDown}
              className={cn(
                "pointer-events-auto absolute flex items-center justify-center gap-[3px] rounded-[5px] bg-card outline-none",
                "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent),0_1px_3px_rgb(0_0_0/0.18)]",
                // A wider invisible hit area for fingers.
                "before:absolute before:-inset-2 pointer-coarse:before:-inset-3",
                "transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                dragging && "scale-105",
                vertical ? "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 flex-col" : cn("top-1/2 -translate-y-1/2 flex-row", atValue),
                disabled ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing",
                focusRing,
              )}
              style={vertical ? { width: s.across, height: s.along } : { width: s.along, height: s.across }}
            >
              {thumbMarks !== false &&
                Array.from({ length: Math.max(0, thumbMarks) }, (_, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={cn("rounded-full", i === Math.floor(Math.max(0, thumbMarks) / 2) ? "bg-foreground/70" : "bg-foreground/25")}
                    style={vertical ? { width: s.grip, height: 1 } : { height: s.grip, width: 1 }}
                  />
                ))}
            </span>
            </span>
            {valueLabel !== "always" && (valueLabel === "auto" || bubbleEdit) && (
              <span className={cn(carrier.className, "z-20")} style={carrier.style}>
              <span
                data-fader-readout
                aria-hidden={bubbleEdit ? undefined : true}
                className={cn(
                  "pointer-events-auto absolute whitespace-nowrap",
                  vertical ? "bottom-0 translate-y-1/2" : atValue,
                  !bubbleEdit && reveal,
                )}
                style={vertical ? { left: `calc(50% + ${s.across / 2 + 8}px)` } : { bottom: `calc(50% + ${s.across / 2 + 8}px)` }}
              >
                {bubbleEdit ? (
                  editor
                ) : (
                  <span
                    onDoubleClick={editable && !disabled ? startEdit : undefined}
                    className="block rounded-[7px] bg-foreground px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums text-background shadow-[0_2px_8px_rgb(0_0_0/0.18)]"
                  >
                    {text}
                  </span>
                )}
              </span>
              </span>
            )}
          </div>
        </div>
        {meter !== null && (
          <span
            aria-hidden="true"
            className={cn("relative overflow-hidden rounded-full", vertical ? "w-1 bg-linear-to-t from-emerald-500 via-amber-400 to-red-500" : "h-1 bg-linear-to-r from-emerald-500 via-amber-400 to-red-500")}
            style={vertical ? { marginBlock: s.along / 2 } : { marginInline: s.along / 2 }}
          >
            {/* The unlit part covers the meter from the top (or the right) down to the level. */}
            <span
              className={cn("absolute inset-0 bg-[color-mix(in_srgb,var(--foreground)_10%,var(--background))]", vertical ? "origin-top" : "origin-right")}
              style={{ transform: vertical ? `scaleY(${Math.round((1 - meter) * 1000) / 1000})` : `scaleX(${Math.round((1 - meter) * 1000) / 1000})` }}
            />
          </span>
        )}
        {!vertical && scaleMarks && <div className={labelled ? "h-5" : "h-2"}>{scaleMarks}</div>}
      </div>

      {vertical && readoutLine}
      <span id={msgId} role="status" className="sr-only">
        {invalid ? rangeHint(min, max, fmt) : ""}
      </span>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  );
}

export default Fader;
