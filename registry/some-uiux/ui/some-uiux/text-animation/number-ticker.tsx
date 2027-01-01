"use client";
/** @registry name="number-ticker" type="ui" title="Number ticker" description="Digits that roll to the new value, for costs, tokens and live metrics." */

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, TextShell, useLive } from "./text-core";

export interface NumberTickerProps {
  value: number;
  /**
   * Rolls up from this the first time it comes into view. The server HTML (and so a page without JS) and reduced
   * motion show the final value; a ticker already on screen when the page hydrates keeps it. Default: no roll on first view.
   */
  from?: number;
  /** Intl.NumberFormat options, or your own formatter. */
  format?: Intl.NumberFormatOptions | ((n: number) => string);
  /** Default "en-US", so the server and the browser write the same number. */
  locale?: string;
  /** Ms for a digit to roll. Default 900. */
  duration?: number;
  /** Text before / after the number (not animated), e.g. "$" or " tokens". */
  prefix?: string;
  suffix?: string;
  paused?: boolean;
  className?: string;
}

/** Format with Intl options or a function. */
export function formatNumber(n: number, format: NumberTickerProps["format"], locale = "en-US"): string {
  if (typeof format === "function") return format(n);
  return new Intl.NumberFormat(locale, format).format(n);
}

export interface TickerSlot {
  /** Stable key: position counted from the right, so new leading digits do not reshuffle the rest. */
  key: string;
  /** A digit 0–9, or null for a fixed character (comma, dot, sign, letter). */
  digit: number | null;
  char: string;
}

/** Characters of a formatted number as slots: digits roll, everything else stays put. */
export function tickerSlots(text: string): TickerSlot[] {
  const chars = Array.from(text);
  return chars.map((char, i) => {
    const fromRight = chars.length - 1 - i;
    const d = /[0-9]/.test(char) ? Number(char) : null;
    return { key: `${d === null ? "c" : "d"}${fromRight}`, digit: d, char };
  });
}

const DIGITS = "0123456789";

const noSubscribe = () => () => {};
const REDUCE = "(prefers-reduced-motion: reduce)";

/** Whether any part of the element is inside the viewport. */
function onScreen(el: Element | null): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
}

/**
 * A number whose digits roll to the new value, for costs, token counts and other live metrics.
 * Format it with Intl options (currency, compact, decimals) or a function. Screen readers get the
 * formatted value; reduced motion jumps straight to it. Holds still offscreen and rolls on return.
 */
export function NumberTicker({ value, from, format, locale, duration = 900, prefix, suffix, paused, className }: NumberTickerProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { live, reduced } = useLive(root, paused);
  // The first render (server HTML included) shows the final value, so the number is right without JS.
  const [shown, setShown] = useState(value);
  // True while this render hydrates server HTML (already painted with the final value), false for a client mount.
  const serverRender = useSyncExternalStore(noSubscribe, () => false, () => true);
  const hydrated = useRef(serverRender);
  // A roll up from `from` waiting for the ticker to come on screen.
  const pending = useRef(false);
  // Before the first paint: drop to `from` when it can animate and the drop is not seen (a client mount, or offscreen
  // during hydration). A ticker already showing its final value on screen keeps it rather than jumping back.
  useLayoutEffect(() => {
    if (from === undefined || from === value || matchMedia(REDUCE).matches) return;
    if (hydrated.current && onScreen(root.current)) return;
    pending.current = true;
    setShown(from);
    // Only on mount: later values roll from the one shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Follow the value only while live, so it rolls when it comes back into view. The first roll waits until the
  // ticker is really on screen (live starts true, and counts a margin around the viewport) and a frame at `from` is painted.
  useEffect(() => {
    if (!live) return;
    const el = root.current;
    if (!pending.current || !el || typeof IntersectionObserver === "undefined") {
      pending.current = false;
      setShown(value);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          pending.current = false;
          setShown(value);
        });
      });
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [live, value]);
  const display = reduced ? value : shown;
  const text = formatNumber(display, format, locale);
  const label = `${prefix ?? ""}${formatNumber(value, format, locale)}${suffix ?? ""}`;
  const slots = tickerSlots(text);

  return (
    <TextShell kind="number-ticker" label={label} live={live} rootRef={root} className={cn("inline-flex tabular-nums", className)}>
      {/* Digits keep their order under dir="rtl" (a flex row would mirror them). */}
      <span dir="ltr" className="inline-flex items-end leading-[1.15]">
        {prefix && <span className="whitespace-pre">{prefix}</span>}
        {slots.map((s, i) =>
          s.digit === null ? (
            <span key={s.key} className="whitespace-pre">
              {s.char}
            </span>
          ) : (
            <span key={s.key} className="relative inline-block h-[1.15em] overflow-hidden [mask-image:linear-gradient(transparent,#000_22%,#000_78%,transparent)]">
              {/* Invisible digit holds the width; the column slides behind it. */}
              <span className="invisible">0</span>
              <span
                className="absolute inset-x-0 top-0 flex flex-col text-center"
                style={{
                  transform: `translateY(${-s.digit * 10}%)`,
                  // Higher places settle a touch later, like a mechanical counter.
                  transition: `transform ${duration}ms ${EASE} ${Math.min(slots.length - 1 - i, 6) * 28}ms`,
                }}
              >
                {Array.from(DIGITS).map((d) => (
                  <span key={d} className="h-[1.15em]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          ),
        )}
        {suffix && <span className="whitespace-pre">{suffix}</span>}
      </span>
    </TextShell>
  );
}

export default NumberTicker;
