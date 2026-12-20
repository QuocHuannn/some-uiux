"use client";
/** @registry name="value-flash" type="ui" title="Value Flash" description="Marks a number that just changed, in a stat or a table cell: the new value rolls in from the direction it moved, a soft tint flashes behind it and an up or down triangle says which way, so the change reads without relying on colour. Tones for figures where up is good, where down is good or where neither is; reduced motion shows the mark and the value without movement, and an opt-in polite announcement reads the settled value." */
/* Adapted from ddoemonn/interior (MIT, © 2026 ozzy) components/interior/value-flash.tsx @c4ff60a. */

/*
 * The change is detected during render (the previous value lives in state), so the first paint after a change already
 * carries the mark and nothing flashes on mount. Movement is WAAPI on transform and opacity only, started in a layout
 * effect keyed on the change, so a burst of changes restarts it from the new value instead of queueing.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";

export type FlashDirection = "up" | "down";

export interface ValueFlashState<T> {
  /** Which way the last change went, or null before any change. */
  direction: FlashDirection | null;
  /** The value before the last change. */
  from: T;
  /** Counts changes; use as a key to restart an effect per change. */
  changeId: number;
  /** True for `hold` ms after each change. */
  flashing: boolean;
}

export interface UseValueFlashOptions<T> {
  /** How long the mark stays, ms. Default 900. */
  hold?: number;
  /** For non-numbers: positive when `next` ranks above `previous`, negative below, 0 for no change worth marking. */
  compare?: (next: T, previous: T) => number;
}

/** Tracks a value and reports each change with its direction, for `hold` ms. Never on first render. */
export function useValueFlash<T>(value: T, { hold = 900, compare }: UseValueFlashOptions<T> = {}): ValueFlashState<T> {
  const [state, setState] = useState<{ value: T; flash: ValueFlashState<T> }>({ value, flash: { direction: null, from: value, changeId: 0, flashing: false } });
  let flash = state.flash;
  if (!Object.is(state.value, value)) {
    const delta = compare ? compare(value, state.value) : typeof value === "number" && typeof state.value === "number" ? value - state.value : 0;
    flash = delta === 0 || Number.isNaN(delta) ? flash : { direction: delta > 0 ? "up" : "down", from: state.value, changeId: flash.changeId + 1, flashing: true };
    setState({ value, flash });
  }
  const { changeId, flashing } = flash;
  useEffect(() => {
    if (!flashing) return;
    const t = setTimeout(() => setState((s) => (s.flash.changeId === changeId ? { ...s, flash: { ...s.flash, flashing: false } } : s)), hold);
    return () => clearTimeout(t);
  }, [changeId, flashing, hold]);
  return flash;
}

/**
 * What a change means. "up-good": up is green, down is red (revenue, uptime). "down-good": the reverse (cost, latency,
 * errors). "neutral": both in the accent colour (a queue length, a temperature).
 */
export type ValueFlashTone = "up-good" | "down-good" | "neutral";

export interface ValueFlashProps {
  value: number;
  /** Text for the value. Default String(value). */
  format?: (value: number) => string;
  /** What the number is, for the announcement: "Open tickets". */
  label?: string;
  tone?: ValueFlashTone;
  /** How long the mark stays, ms. Default 900. */
  hold?: number;
  /** Read the value out once it has been still for 700ms, with its direction. Off by default: turn it on for figures a person is waiting on, never for a live ticker. */
  announce?: boolean;
  /** Where the triangle goes: after the value, before it (right-aligned columns, so digits line up with the header), or nowhere. Its slot is always reserved. Default "end". */
  glyph?: "end" | "start" | "none";
  className?: string;
}

const GOOD = "text-emerald-700 dark:text-emerald-400";
const BAD = "text-red-600 dark:text-red-400";
const NEUTRAL = "text-primary";

function toneFor(tone: ValueFlashTone, direction: FlashDirection): string {
  if (tone === "neutral") return NEUTRAL;
  return (direction === "up") === (tone === "up-good") ? GOOD : BAD;
}

/** A number that marks each change: rolls in from the side it moved, tints, and shows an up or down triangle. */
export function ValueFlash({ value, format = String, label, tone = "up-good", hold = 900, announce = false, glyph: glyphSide = "end", className }: ValueFlashProps) {
  const { direction, from, changeId, flashing } = useValueFlash(value, { hold });
  const text = format(value);
  const before = format(from);
  const color = direction ? toneFor(tone, direction) : "";
  const incoming = useRef<HTMLSpanElement>(null);
  const outgoing = useRef<HTMLSpanElement>(null);
  const glyph = useRef<HTMLSpanElement>(null);
  const tint = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (changeId === 0) return;
    const reduced = prefersReducedMotion();
    const sign = direction === "down" ? -1 : 1;
    const runs: (Animation | undefined)[] = [];
    // The tint fades in fast and out slowly over the hold; with reduced motion it simply shows and clears.
    if (!reduced) {
      runs.push(
        incoming.current?.animate?.([{ transform: `translateY(${0.8 * sign}em)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: MOTION.slow, easing: EASE.out }),
        outgoing.current?.animate?.([{ transform: "none", opacity: 1 }, { transform: `translateY(${-0.7 * sign}em)`, opacity: 0 }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" }),
        glyph.current?.animate?.([{ transform: `translateY(${0.25 * sign}em) scale(0.5)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: MOTION.slow, easing: EASE.spring }),
        tint.current?.animate?.([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: hold, easing: "linear", fill: "forwards" }),
      );
    }
    return () => runs.forEach((a) => a?.cancel());
  }, [changeId, direction, hold]);

  const moved = direction === "up" ? "up" : "down";
  const hidden = direction && flashing ? `, ${moved} from ${before}` : "";
  // A burst is read against the value last read out (or the first value), not the step before the last one.
  const [settled, setSettled] = useState("");
  const spoken = useRef(value);
  const formatRef = useRef(format);
  useEffect(() => {
    formatRef.current = format;
  });
  useEffect(() => {
    if (!announce) {
      spoken.current = value;
      return;
    }
    if (changeId === 0) return;
    const t = setTimeout(() => {
      const base = spoken.current;
      spoken.current = value;
      if (base === value) return;
      setSettled(`${label ? `${label}: ` : ""}${formatRef.current(value)}, ${value > base ? "up" : "down"} from ${formatRef.current(base)}`);
    }, 700);
    return () => clearTimeout(t);
  }, [announce, changeId, value, label]);

  return (
    <span className={cn("relative inline-flex items-center gap-1 rounded-[6px] px-1.5 py-0.5 font-medium tabular-nums transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", flashing && color, className)} data-flashing={flashing || undefined} data-direction={direction ?? undefined}>
      {/* With reduced motion the tint is a plain on/off state: drawn while flashing, gone after the hold. */}
      <span ref={tint} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 rounded-[inherit] bg-[color-mix(in_srgb,currentColor_14%,transparent)] opacity-0", flashing && "motion-reduce:opacity-100")} />
      <span className="relative inline-grid overflow-hidden">
        <span ref={incoming} key={changeId} className="col-start-1 row-start-1">
          {text}
        </span>
        {flashing && (
          <span ref={outgoing} key={`out-${changeId}`} aria-hidden="true" className="col-start-1 row-start-1 opacity-0 motion-safe:opacity-100">
            {before}
          </span>
        )}
        <span className="sr-only">{hidden}</span>
      </span>
      {glyphSide !== "none" && (
        <span aria-hidden="true" className={cn("relative grid size-[0.7em] place-items-center", glyphSide === "start" && "order-first")}>
          {flashing && direction && (
            <span ref={glyph} key={changeId} className="block size-full">
              <svg viewBox="0 0 12 12" className="size-full" fill="currentColor">
                {direction === "up" ? <path d="M6 1.8 11 10H1Z" /> : <path d="M6 10.2 1 2h10Z" />}
              </svg>
            </span>
          )}
        </span>
      )}
      {announce && (
        <span role="status" aria-live="polite" className="sr-only">
          {settled}
        </span>
      )}
    </span>
  );
}
