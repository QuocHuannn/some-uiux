"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/digital-clock.tsx @2898c0d. */

/**
 * DigitalClock: the time on seven-segment digits, like a bedside or a station clock. Unlit segments stay faintly
 * visible, lit ones fade in quickly when a digit changes, and the colon blinks once a second. It follows a time zone,
 * shows 24 or 12 hours (with a blank leading digit and an AM/PM mark, like real hardware) and seconds or not.
 *
 * It ticks on the second boundary, only while it is on screen and the tab is visible; coming back reads the clock
 * again, so it never shows a stale time. Before hydration every segment is unlit, so server and client markup match.
 * Screen readers get a <time> with the time to the minute (no live announcements every second). Pass `value` to show
 * a fixed time instead of the current one.
 *
 * Changes from the source: bevelled segments with gaps, a slant, a soft glow in dark mode, segment fades, ticks aligned
 * to the second and paused offscreen and in hidden tabs, a blank state before hydration (not a false midnight), a
 * minute-level <time> for assistive tech instead of a timer read every second, a label, AM/PM mark and fixed values.
 */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";

/* Segments a (top), b (top right), c (bottom right), d (bottom), e (bottom left), f (top left), g (middle) as
   bevelled hexagons in a 56 x 100 box. */
const H = 5; // half the stroke
const G = 2.5; // gap at each joint
const [X0, X1] = [H + G, 56 - H - G];
const horizontal = (cy: number) => `${X0},${cy} ${X0 + H},${cy - H} ${X1 - H},${cy - H} ${X1},${cy} ${X1 - H},${cy + H} ${X0 + H},${cy + H}`;
const vertical = (cx: number, y0: number, y1: number) => `${cx},${y0} ${cx + H},${y0 + H} ${cx + H},${y1 - H} ${cx},${y1} ${cx - H},${y1 - H} ${cx - H},${y0 + H}`;
const [TOP, BOTTOM] = [
  [H + G, 50 - G],
  [50 + G, 100 - H - G],
] as const;
const SEGMENTS = [horizontal(H), vertical(56 - H, ...TOP), vertical(56 - H, ...BOTTOM), horizontal(100 - H), vertical(H, ...BOTTOM), vertical(H, ...TOP), horizontal(50)];

/** Lit segments per digit, as a 7-bit mask in the order a…g (bit 0 = a). */
const DIGITS = [0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110, 0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111];

const CSS = `
@keyframes su-clock-blink{0%,49.9%{opacity:1}50%,100%{opacity:var(--su-clock-off,.12)}}
[data-su-clock] [data-seg]{opacity:var(--su-clock-off,.12);transition:opacity 90ms linear}
[data-su-clock] [data-seg][data-on]{opacity:1}
[data-su-clock][data-blink] [data-colon]{animation:su-clock-blink 1s steps(1,end) infinite}
[data-su-clock][data-paused] [data-colon]{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){[data-su-clock] [data-seg]{transition:none}[data-su-clock][data-blink] [data-colon]{animation:none}}
`;

function Digit({ digit }: { digit: number | null }) {
  const mask = digit === null ? 0 : DIGITS[digit] ?? 0;
  return (
    <svg aria-hidden="true" viewBox="0 0 56 100" fill="currentColor" className="block h-[1em] w-[0.56em] shrink-0">
      {SEGMENTS.map((points, i) => (
        <polygon key={i} points={points} data-seg="" data-on={mask & (1 << i) ? "" : undefined} />
      ))}
    </svg>
  );
}

function Colon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 100" fill="currentColor" data-colon="" className="mx-[0.04em] block h-[1em] w-[0.16em] shrink-0">
      <polygon points="8,26 14,32 8,38 2,32" />
      <polygon points="8,62 14,68 8,74 2,68" />
    </svg>
  );
}

interface Parts {
  hours: string;
  minutes: string;
  seconds: string;
  period: "AM" | "PM";
  iso: string;
}

/** One formatter per named time zone, shared by every clock: building one costs far more than a tick. */
const formatters = new Map<string, Intl.DateTimeFormat>();

function partsOf(date: Date, hour12: boolean, timeZone?: string): Parts {
  let h24: number, minute: number, second: number;
  if (timeZone) {
    let f = formatters.get(timeZone);
    if (!f) formatters.set(timeZone, (f = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23", timeZone })));
    const got: Record<string, string> = {};
    for (const p of f.formatToParts(date)) got[p.type] = p.value;
    h24 = Number(got.hour) % 24;
    minute = Number(got.minute);
    second = Number(got.second);
  } else {
    // The device's zone, read on every tick so a zone change (travel) shows at once.
    h24 = date.getHours();
    minute = date.getMinutes();
    second = date.getSeconds();
  }
  const two = (n: number) => String(n).padStart(2, "0");
  const h = hour12 ? h24 % 12 || 12 : h24;
  return {
    hours: hour12 ? String(h).padStart(2, " ") : two(h),
    minutes: two(minute),
    seconds: two(second),
    period: h24 < 12 ? "AM" : "PM",
    iso: `${two(h24)}:${two(minute)}`,
  };
}

export interface DigitalClockProps {
  /** IANA time zone, e.g. "Asia/Ho_Chi_Minh". Default: the device's zone. */
  timeZone?: string;
  /** 12-hour display with a blank leading digit and an AM/PM mark. Default false (24 hours). */
  hour12?: boolean;
  /** Show the seconds. Default true. */
  showSeconds?: boolean;
  /** Blink the colons once a second. Default true. */
  blink?: boolean;
  /** Lean the digits like an LED display. Default true. */
  slant?: boolean;
  /** Show this time instead of the current one (it does not tick). */
  value?: Date;
  /** Read before the time by screen readers, e.g. a city: "Lisbon, 14:05". */
  label?: string;
  /** Font size sets the digit height; colour sets the segments (currentColor). */
  className?: string;
  style?: CSSProperties;
}

export function DigitalClock({ timeZone, hour12 = false, showSeconds = true, blink = true, slant = true, value, label, className, style }: DigitalClockProps) {
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Date | null>(null);
  const fixed = value !== undefined;

  // Tick on the second boundary while on screen and visible; read the clock again whenever it comes back.
  useEffect(() => {
    const el = root.current;
    if (fixed || !el) return;
    let onScreen = true;
    let timer = 0;
    const tick = () => {
      const d = new Date();
      setNow(d);
      timer = window.setTimeout(tick, 1000 - d.getMilliseconds() + 5);
    };
    const sync = () => {
      const live = onScreen && !document.hidden;
      el.toggleAttribute("data-paused", !live);
      window.clearTimeout(timer);
      timer = 0;
      if (live) tick();
    };
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => ((onScreen = e.isIntersecting), sync())) : null;
    io?.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      window.clearTimeout(timer);
      io?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [fixed]);

  const date = value ?? now;
  const p = date ? partsOf(date, hour12, timeZone) : null;
  const groups = p ? [p.hours, p.minutes, ...(showSeconds ? [p.seconds] : [])] : ["  ", "  ", ...(showSeconds ? ["  "] : [])];
  const spoken = p ? (hour12 ? `${p.hours.trim()}:${p.minutes} ${p.period}` : `${p.hours}:${p.minutes}`) : "";

  return (
    <div
      ref={root}
      // A clock reads left to right in every script: RTL pages must not reverse the digit groups.
      dir="ltr"
      data-su-clock=""
      data-blink={blink && !fixed && p ? "" : undefined}
      className={cn("inline-flex items-end gap-[0.12em] text-5xl leading-none dark:drop-shadow-[0_0_0.12em_color-mix(in_oklab,currentColor_45%,transparent)]", className)}
      style={style}
    >
      <style href="su-digital-clock" precedence="default">
        {CSS}
      </style>
      <time dateTime={p?.iso} className="sr-only">
        {label ? `${label}, ` : ""}
        {spoken || "Loading the time"}
      </time>
      <span aria-hidden="true" className={cn("inline-flex items-center gap-[0.06em]", slant && "[transform:skewX(-6deg)]")}>
        {groups.map((pair, i) => (
          <span key={i} className="inline-flex items-center gap-[0.06em]">
            {i > 0 && <Colon />}
            <Digit digit={pair[0] === " " ? null : Number(pair[0])} />
            <Digit digit={pair[1] === " " ? null : Number(pair[1])} />
          </span>
        ))}
      </span>
      {hour12 && (
        <span aria-hidden="true" className="w-[2.2ch] pb-[0.06em] font-mono text-[max(10px,0.2em)] font-semibold leading-none tracking-wider">
          {p?.period}
        </span>
      )}
    </div>
  );
}

export default DigitalClock;
