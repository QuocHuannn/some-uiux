"use client";
/** @registry name="slot-text" type="ui" title="Slot Text" description="Text and numbers that spin into their new value like slot machine reels: digits count through the wheel in the direction the number moved, letters shuffle through the alphabet, and reels stop one after another from left to right on a soft, overshoot-free landing." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/slot-text/slot-text.tsx via https://uiarc.dev/r/slot-text.json (fetched 2026-12-15).

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, SwapText, useMotionList } from "@/lib/some-uiux/motion";
import { TEXT_GATE, useLive } from "@/components/ui/some-uiux/text-animation/text-core";

export interface SlotTextProps {
  /** The value. Numbers go through `format`; strings show as they are. */
  value: string | number;
  /** Formats a number. Default en-US grouping, so 12480 reads 12,480. */
  format?: (value: number) => string;
  /** Ms the first reel spins; later reels add `stagger`. Default 900. */
  duration?: number;
  /** Ms between reels stopping, left to right. Default 70. */
  stagger?: number;
  /** Extra full turns a digit makes before it lands. 0 rolls straight to the new digit. Default 1. */
  spins?: number;
  /** Which end reels are matched from when the length changes. Numbers default to "end", so 999 to 1,000 grows on the left. */
  align?: "start" | "end";
  /** Announce each new value politely to screen readers. */
  announce?: boolean;
  /** Shows changes at once, without spinning. Offscreen and hidden tabs do the same. */
  paused?: boolean;
  className?: string;
}

const DIGITS = "0123456789";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = LOWER.toUpperCase();
/** Fast out, a long soft landing, never past the target. */
const LANDING = "cubic-bezier(.12,.8,.16,1)";
/** Cell pitch in em: taller than the line, so the neighbours of a landed glyph sit fully outside the window. */
const CELL = 1.6;
/** How long a reel that is no longer needed takes to close its width. */
const LEAVE = MOTION.slow;

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (s: string) => (segmenter ? Array.from(segmenter.segment(s), (g) => g.segment) : Array.from(s));
/** Right-to-left and joining scripts cannot be cut into reels without breaking their order or shaping; they swap as a whole. */
const WHOLE_TEXT = /[\u0590-\u08FF\u0900-\u0DFF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const classOf = (c: string) => (DIGITS.includes(c) ? DIGITS : LOWER.includes(c) ? LOWER : UPPER.includes(c) ? UPPER : null);
const show = (c: string) => (c === " " ? "\u00a0" : c);

/** A deterministic shuffle, so the same change always spins the same letters (and the server and client agree). */
function seeded(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** The reel's cells, from what is on screen now to the target. Digits count through the wheel; letters shuffle in their own case. */
export function slotStrip(from: string, to: string, spins: number, rising: boolean, seed: number): string[] {
  if (from === to) return [to];
  const set = classOf(to);
  if (!set) return [from, to];
  if (set === DIGITS && classOf(from) === DIGITS) {
    const a = Number(from);
    const b = Number(to);
    const steps = spins * 10 + (rising ? (b - a + 10) % 10 : (a - b + 10) % 10);
    return Array.from({ length: steps + 1 }, (_, i) => String((a + (rising ? i : -i) + 100) % 10));
  }
  const random = seeded(seed);
  const fillers = Array.from({ length: Math.max(2, spins * 5 + 2) }, () => set[Math.floor(random() * set.length)]!);
  return [from, ...fillers, to];
}

interface ReelState {
  char: string;
  strip: string[];
  /** The cell (fractional) the spin starts from. */
  from: number;
  grow: boolean;
}

function Reel({ char, order, entering, exiting, rising, duration, stagger, spins, animate }: { char: string; order: number; entering: boolean; exiting: boolean; rising: boolean; duration: number; stagger: number; spins: number; animate: boolean }) {
  const slot = useRef<HTMLSpanElement>(null);
  const strip = useRef<HTMLSpanElement>(null);
  const runs = useRef<Animation[]>([]);
  const width = useRef(0);
  const played = useRef<ReelState | null>(null);
  const [reel, setReel] = useState<ReelState>(() => ({
    char,
    strip: entering && animate ? slotStrip("", char, spins, rising, char.charCodeAt(0) + order) : [char],
    from: 0,
    grow: entering && animate,
  }));

  // A new target restarts the reel from the cell on screen right now, keeping its sub-cell offset, so nothing jumps.
  useLayoutEffect(() => {
    if (exiting || char === reel.char) return;
    const el = strip.current;
    let at = reel.strip.length - 1;
    if (el && runs.current.some((a) => a.playState === "running")) {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === "none" ? undefined : getComputedStyle(el).transform);
      at = -m.m42 / (CELL * parseFloat(getComputedStyle(el).fontSize) || 1);
    }
    const index = Math.max(0, Math.min(reel.strip.length - 1, Math.round(at)));
    const visible = reel.strip[index] ?? char;
    // The restart point is where the strip is drawn, which only the DOM knows, so this state is set from a layout effect.
    setReel({
      char,
      strip: animate ? slotStrip(visible, char, spins, rising, char.charCodeAt(0) * 31 + visible.charCodeAt(0) * 7 + order + reel.strip.length) : [char],
      from: animate ? Math.max(0, at - index) : 0,
      grow: false,
    });
  }, [char, exiting, reel, animate, spins, rising, order]);

  // Spin the strip from its start cell to the last one, blur it while it moves fastest, and let the width follow the new glyph.
  // Each reel state plays once: a tab coming back or the reel scrolling into view does not replay an old spin.
  useLayoutEffect(() => {
    const el = strip.current;
    const box = slot.current;
    if (!el || !box || played.current === reel) return;
    played.current = reel;
    runs.current.forEach((a) => a.cancel());
    runs.current = [];
    const next = box.offsetWidth;
    const was = reel.grow ? 0 : width.current;
    width.current = next;
    const last = reel.strip.length - 1;
    if (!animate || typeof el.animate !== "function" || last === 0) return;
    const time = duration + order * stagger;
    runs.current.push(el.animate([{ transform: `translate3d(0, ${(-reel.from * CELL).toFixed(4)}em, 0)` }, { transform: `translate3d(0, ${-last * CELL}em, 0)` }], { duration: time, easing: LANDING, fill: "backwards" }));
    if (last > 1) runs.current.push(el.animate([{ filter: "blur(0px)" }, { filter: "blur(2px)", offset: 0.12 }, { filter: "blur(0px)", offset: 0.55 }], { duration: time, easing: "linear" }));
    if (was !== next) runs.current.push(box.animate([{ width: `${was}px` }, { width: `${next}px` }], { duration: Math.min(time, MOTION.glide), easing: EASE.glide }));
    runs.current.forEach((a) => a.finished?.catch(() => {}));
  }, [reel, animate, duration, stagger, order]);

  // A reel the new value no longer has closes its width and fades, then the list drops it.
  useLayoutEffect(() => {
    const box = slot.current;
    if (!exiting || !box || !animate || typeof box.animate !== "function") return;
    const a = box.animate([{ width: `${box.offsetWidth}px`, opacity: 1 }, { width: "0px", opacity: 0 }], { duration: LEAVE, easing: EASE.out, fill: "forwards" });
    a.finished?.catch(() => {});
    return () => a.cancel();
  }, [exiting, animate]);

  // Offscreen or a hidden tab: a spin in flight lands at once.
  useEffect(() => {
    if (!animate) runs.current.forEach((a) => a.finish());
  }, [animate]);
  useEffect(() => () => runs.current.forEach((a) => a.cancel()), []);

  return (
    <span ref={slot} className="relative inline-block h-[1.15em] flex-none">
      <span className="invisible inline-block whitespace-pre">{show(reel.char)}</span>
      {/* The window reaches a little past the line, so glyphs fade at its edges instead of being cut. */}
      <span className="absolute -inset-x-[.08em] -inset-y-[.22em] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_.24em,#000_calc(100%-.24em),transparent)]">
        <span
          ref={strip}
          className="absolute inset-x-[.08em] top-[-.005em] flex flex-col items-center will-change-transform"
          style={{ transform: `translate3d(0, ${-(reel.strip.length - 1) * CELL}em, 0)` }}
        >
          {reel.strip.map((c, i) => (
            <span key={i} className="block h-[1.6em] pt-[.225em] leading-[1.15] whitespace-pre">
              {show(c)}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

/**
 * A value that spins into place. Each character is a reel keyed by its place (from the end for numbers, so separators
 * and suffixes keep their reels as the number grows; a leading currency sign or plus is keyed from the start and never
 * spins into a digit). Digits count through the wheel the way the number moved, letters shuffle, other symbols swap,
 * and reels stop left to right. A new value mid-spin restarts each reel from the glyph it shows. A reel that appears or
 * leaves opens or closes its width. Right-to-left and joining scripts swap as a whole instead of spinning. Screen
 * readers get the value once (live with `announce`); reduced motion, `paused`, offscreen and hidden tabs show it at once.
 */
export function SlotText({ value, format, duration = 900, stagger = 70, spins = 1, align, announce = false, paused, className }: SlotTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { live } = useLive(root, paused);
  const text = typeof value === "number" ? (format ? format(value) : value.toLocaleString("en-US")) : value;
  const whole = WHOLE_TEXT.test(text);
  const fromEnd = (align ?? (typeof value === "number" ? "end" : "start")) === "end";
  const chars = whole ? [] : graphemes(text);
  const lead = fromEnd ? chars.findIndex((c) => /[\p{L}\p{N}]/u.test(c)) : 0;
  const prefix = lead < 0 ? chars.length : lead;
  const items = chars.map((char, i) => ({ char, order: i, key: i < prefix ? `p${i}` : fromEnd ? `e${chars.length - 1 - i}` : `s${i}` }));
  const rows = useMotionList(items, (it) => it.key, LEAVE);
  const [trend, setTrend] = useState({ value, rising: true });
  if (trend.value !== value) setTrend({ value, rising: typeof value === "number" && typeof trend.value === "number" ? value >= trend.value : true });

  return (
    <span ref={root} data-su-text="slot-text" data-live={live} className={cn("relative inline-block align-bottom leading-[1.15] whitespace-nowrap tabular-nums", className)}>
      <style href="su-text-core" precedence="default">
        {TEXT_GATE}
      </style>
      <span className="sr-only" aria-live={announce ? "polite" : undefined}>
        {text}
      </span>
      {whole ? (
        <span aria-hidden="true" dir="auto">
          <MotionStyle />
          <SwapText value={text}>{text}</SwapText>
        </span>
      ) : (
        // Reels are only used for left-to-right text, so they run left to right in any page.
        <span aria-hidden="true" dir="ltr" className="inline-flex h-[1.15em] items-start">
          {rows.map((row) => (
            <Reel
              key={row.key}
              char={row.item.char}
              order={row.item.order}
              entering={row.entering}
              exiting={row.exiting}
              rising={trend.rising}
              duration={duration}
              stagger={stagger}
              spins={Math.max(0, Math.round(spins))}
              animate={live}
            />
          ))}
        </span>
      )}
    </span>
  );
}

export default SlotText;
