"use client";
/** @registry name="grip-textarea" type="ui" title="Grip Textarea" description="A text area whose resize corner works for everyone: drag it with a mouse or a finger, move it with the arrow keys, or double-press it to fit the text and back. The three dots of the grip run together into one drop while held and lean with the pull." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/liquid-grip at dae24ee. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref, type RefCallback, type TextareaHTMLAttributes } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, rubberBand, type SpringHandle } from "@/lib/some-uiux/motion";
import { fieldClass } from "../field-class";

export interface GripTextareaLabels {
  /** Name of the grip, for screen readers. */
  grip: (label: string) => string;
  /** The height as screen readers say it. */
  height: (px: number) => string;
  /** The tooltip of the grip. */
  tip: string;
}

export interface GripTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "rows"> {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  /** A line under the field. */
  hint?: ReactNode;
  /** Replaces the hint in red and marks the field invalid. */
  error?: ReactNode;
  /** Height of the field in px. */
  height?: number;
  /** Default 96: four lines. */
  defaultHeight?: number;
  /** Called once the grip is let go, on each key, and on a fit. */
  onHeightChange?: (height: number) => void;
  /** Default 72. */
  minHeight?: number;
  /** Default 420. */
  maxHeight?: number;
  /** The words of the grip, for another language. */
  labels?: Partial<GripTextareaLabels>;
  ref?: Ref<HTMLTextAreaElement>;
}

/** The dots of the grip at rest, in the 24px box, and the point they run together at. */
const DOTS = [
  [17.5, 10],
  [17.5, 17.5],
  [10, 17.5],
] as const;
const MEET = 15.6;
const STEP = 16;
const LABELS: GripTextareaLabels = { grip: (label) => `Height of ${label}`, height: (px) => `${px} pixels`, tip: "Drag to resize, double-press to fit the text" };

/**
 * GripTextarea: a native textarea with a handle of its own. The browser's corner is out of reach for the keyboard and
 * missing on phones; this one is a separator that says how tall the field is and takes the same keys as a slider.
 */
export function GripTextarea({ label, hideLabel = false, hint, error, height: heightProp, defaultHeight = 96, onHeightChange, minHeight = 72, maxHeight = 420, labels, className, id, disabled, style, ref, ...rest }: GripTextareaProps) {
  const words = { ...LABELS, ...labels };
  const uid = useId();
  const field = id ?? `${uid}-field`;
  const noteId = `${field}-note`;
  const goo = `su-goo-${uid.replace(/[^\w-]/g, "")}`;
  const bound = (n: number) => Math.round(Math.min(maxHeight, Math.max(minHeight, n)));

  const [own, setOwn] = useState(defaultHeight);
  const [live, setLive] = useState<number | null>(null);
  const settled = bound(heightProp ?? own);
  const height = live ?? settled;
  const [held, setHeld] = useState(false);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const dots = useRef<SVGGElement>(null);
  const setRef: RefCallback<HTMLTextAreaElement> = (el) => {
    area.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as { current: HTMLTextAreaElement | null }).current = el;
  };

  const commit = (n: number) => {
    const next = bound(n);
    if (heightProp === undefined) setOwn(next);
    if (next !== settled) onHeightChange?.(next);
  };

  /* ── The dots: `melt` pulls them together, `lean` is how far the hand is ahead of the field ── */
  const melt = useRef<SpringHandle | null>(null);
  const lean = useRef<SpringHandle | null>(null);
  useLayoutEffect(() => {
    const paint = () => {
      const g = dots.current;
      if (!g) return;
      const m = melt.current?.value ?? 0;
      const l = lean.current?.value ?? 0;
      [...g.children].forEach((dot, i) => {
        const [x, y] = DOTS[i]!;
        const dx = (MEET - x) * 0.72 * m;
        const dy = (MEET - y) * 0.72 * m + l * (0.55 + i * 0.25);
        (dot as SVGElement).style.transform = `translate(${dx}px, ${dy}px) scale(${1 + 0.35 * m})`;
      });
    };
    const a = (melt.current = createSpring(0, { config: { stiffness: 420, damping: 22, rest: 0.002 }, onUpdate: paint }));
    const b = (lean.current = createSpring(0, { config: { stiffness: 420, damping: 20 }, onUpdate: paint }));
    return () => {
      a.stop();
      b.stop();
    };
  }, []);
  const grab = (on: boolean) => {
    setHeld(on);
    if (!prefersReducedMotion()) melt.current?.set(on ? 1 : 0);
    else melt.current?.jump(0);
    if (!on) lean.current?.set(0);
  };
  // A key or a fit gives the grip a small kick the way the edge went.
  const kick = (way: number) => {
    if (way && !prefersReducedMotion()) lean.current?.set(0, { velocity: Math.sign(way) * 90 });
  };

  /* ── Dragging ── */
  const drag = useRef<{ id: number; y: number; from: number; last: number } | null>(null);
  const tapped = useRef(0);
  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (disabled || e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, y: e.clientY, from: height, last: e.clientY };
    grab(true);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const raw = d.from + e.clientY - d.y;
    const next = bound(raw);
    setLive(next);
    const speed = e.clientY - d.last;
    d.last = e.clientY;
    // Past an end the field stops and the drop stretches after the hand instead.
    if (!prefersReducedMotion()) lean.current?.set(raw === next || Math.abs(raw - next) < 1 ? Math.max(-3, Math.min(3, speed * 0.4)) : rubberBand(raw - next, 9));
  };
  const release = (e: ReactPointerEvent<HTMLElement>, keep: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (e.type === "pointerup") d.last = e.clientY;
    drag.current = null;
    grab(false);
    setLive(null);
    if (!keep) return;
    // Two presses without a move in between fit the text. Read here, since phones do not all send a double click.
    if (Math.abs(d.last - d.y) < 4) {
      const again = e.timeStamp - tapped.current < 350;
      tapped.current = again ? 0 : e.timeStamp;
      if (again) fit();
      return;
    }
    commit(d.from + d.last - d.y);
  };

  /* ── Fit to the text, and back to the height it had ── */
  const before = useRef<number | null>(null);
  const fit = () => {
    const el = area.current;
    if (!el || disabled) return;
    const had = el.style.height;
    // Without its transition, or the field would still be as tall as before when it is measured.
    el.style.setProperty("transition", "none", "important");
    el.style.height = "0px";
    const full = bound(el.scrollHeight);
    el.style.height = had;
    el.getBoundingClientRect();
    el.style.removeProperty("transition");
    const to = full !== settled ? full : (before.current ?? defaultHeight);
    before.current = settled;
    kick(to - settled);
    commit(to);
  };

  // Escape puts the field back to where the drag began.
  const cancel = () => {
    if (!drag.current) return;
    drag.current = null;
    grab(false);
    setLive(null);
  };
  useEffect(() => {
    if (!held) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      // This Escape is for the drag, not for a dialog around the field.
      e.stopPropagation();
      cancel();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  });

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (disabled || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) fit();
      return;
    }
    const by = e.shiftKey ? STEP * 4 : STEP;
    const to: Record<string, number | undefined> = { ArrowDown: settled + by, ArrowUp: settled - by, PageDown: settled + STEP * 4, PageUp: settled - STEP * 4, Home: minHeight, End: maxHeight };
    const next = to[e.key];
    if (next === undefined) return;
    e.preventDefault();
    kick(next - settled);
    commit(next);
  };

  const note = error ?? hint;

  return (
    <div className={cn("w-full", className)}>
      <label htmlFor={field} className={hideLabel ? "sr-only" : "mb-1.5 block text-[13px] font-medium"}>
        {label}
      </label>
      <div className="group/grip relative">
        <textarea
          {...rest}
          ref={setRef}
          id={field}
          disabled={disabled}
          aria-invalid={error ? true : rest["aria-invalid"]}
          aria-describedby={[note ? noteId : undefined, rest["aria-describedby"]].filter(Boolean).join(" ") || undefined}
          className={cn(fieldClass, "block resize-none px-3 py-2 pe-9 leading-relaxed max-sm:text-[16px]!", !held && "transition-[height,box-shadow]! duration-(--su-dur-glide)! ease-(--su-ease-glide)! motion-reduce:transition-none!")}
          style={{ ...style, height }}
        />
        <span
          role="separator"
          aria-orientation="horizontal"
          aria-label={words.grip(label)}
          aria-controls={field}
          aria-valuenow={height}
          aria-valuemin={minHeight}
          aria-valuemax={maxHeight}
          aria-valuetext={words.height(height)}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : 0}
          title={disabled ? undefined : words.tip}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => release(e, true)}
          onPointerCancel={(e) => release(e, false)}
          onLostPointerCapture={(e) => release(e, true)}
          onKeyDown={onKeyDown}
          className={cn(
            "absolute end-0.5 bottom-0.5 grid size-7 touch-none place-items-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) motion-reduce:transition-none",
            // A finger gets a 44px corner without a bigger grip.
            "before:absolute before:end-0 before:bottom-0 before:size-7 pointer-coarse:before:size-11",
            disabled ? "opacity-40" : "cursor-ns-resize hover:text-foreground",
            held && "text-foreground",
            focusRing,
            "focus-visible:-outline-offset-2!",
          )}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="relative size-6 overflow-visible rtl:-scale-x-100">
            <defs>
              <filter id={goo} x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="b" />
                <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" />
              </filter>
            </defs>
            <g ref={dots} fill="currentColor" filter={`url(#${goo})`}>
              {DOTS.map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
              ))}
            </g>
          </svg>
        </span>
      </div>
      {note ? (
        <p id={noteId} role={error ? "alert" : undefined} className={cn("mt-2 text-[12.5px] leading-[18px]", error ? "text-destructive" : "text-muted-foreground")}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

export default GripTextarea;
