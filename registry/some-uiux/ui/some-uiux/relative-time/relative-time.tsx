"use client";
/** @registry name="relative-time" type="ui" title="Relative time" description="A timestamp that reads \"3 min ago\" and keeps itself current, with a card on hover or focus that gives the exact time in your zone and any others you list. One shared clock for every timestamp on the page, paused in a hidden tab; hydration-safe." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/relative-time-card.tsx @9e4685e;
 * zone rows that wrap on narrow phones from @f8a0bcd.
 *
 * RelativeTime: the label comes from Intl.RelativeTimeFormat ("now", "12 seconds ago", "yesterday", "in 3 hours"), and after
 * `absoluteAfter` it turns into a short date. Every live timestamp reads one shared clock that ticks once a second while any
 * is mounted and the tab is visible; each one re-renders only when its own text changes, so a list of hundreds stays cheap.
 * The server (and the first client render) prints the absolute date in UTC, then the client swaps in the relative label, so
 * hydration never mismatches. Pass `now` to pin the clock (tests, screenshots, server-rendered digests). The trigger is a
 * button that opens the kit's Hover card on hover, focus or a tap: the time in the reader's zone first, then each of
 * `zones`, with its offset. `copyable` adds a button that copies the ISO timestamp (the card is then reachable with Tab).
 */

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { cn, dateText, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { HoverCard } from "../hover-card";

export type RelativeTimeStyle = "long" | "short" | "narrow";

export interface RelativeTimeProps {
  /** The moment: a Date, an ISO string or epoch milliseconds. */
  date: Date | string | number;
  /** Pins "now" (no ticking). Default: the shared live clock. */
  now?: Date | string | number;
  /** Unit length: "3 minutes ago", "3 min. ago" or "3m ago" (wording follows the locale). Default "long". */
  format?: RelativeTimeStyle;
  /** After this many ms either way, show a short date instead ("Mar 4"). Default 7 days; Infinity never does. */
  absoluteAfter?: number;
  /** Other zones the card lists after the reader's own, as IANA names. Default ["UTC"]. */
  zones?: string[];
  /** A card with the exact time on hover, focus or tap. Default true; false renders a plain <time> with a title. */
  card?: boolean;
  /** Adds a "Copy timestamp" button to the card (ISO 8601). */
  copyable?: boolean;
  /** BCP 47 locale. Default the reader's (the server uses en-US). */
  locale?: string;
  className?: string;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const toMs = (d: Date | string | number) => (d instanceof Date ? d.getTime() : typeof d === "number" ? d : Date.parse(d));

/** The value and unit Intl.RelativeTimeFormat should say for `diff` ms (negative: in the past), or null for a date. */
export function relativeUnit(diff: number, absoluteAfter = 7 * DAY): { value: number; unit: Intl.RelativeTimeFormatUnit } | null {
  const abs = Math.abs(diff);
  if (abs >= absoluteAfter) return null;
  const sign = diff < 0 ? -1 : 1;
  // Round toward zero so "59 minutes" never jumps to "1 hour" early; under 10s it is simply "now".
  if (abs < 10 * SECOND) return { value: 0, unit: "second" };
  if (abs < MINUTE) return { value: sign * Math.floor(abs / SECOND), unit: "second" };
  if (abs < HOUR) return { value: sign * Math.floor(abs / MINUTE), unit: "minute" };
  if (abs < DAY) return { value: sign * Math.floor(abs / HOUR), unit: "hour" };
  return { value: sign * Math.floor(abs / DAY), unit: "day" };
}

/** A short date: "Mar 4", with the year when it is not the year of `now` (or when there is no `now`). */
export function shortDate(date: number, o: { now?: number; locale?: string; timeZone?: string } = {}): string {
  const sameYear = o.now !== undefined && new Date(date).getUTCFullYear() === new Date(o.now).getUTCFullYear();
  return dateText(new Intl.DateTimeFormat(o.locale, { month: "short", day: "numeric", year: sameYear ? undefined : "numeric", timeZone: o.timeZone }), date);
}

/** The label for `date` seen at `now`. */
export function formatRelative(date: number, now: number, o: { format?: RelativeTimeStyle; absoluteAfter?: number; locale?: string; timeZone?: string } = {}): string {
  if (!Number.isFinite(date)) return "Invalid date";
  const unit = relativeUnit(date - now, o.absoluteAfter);
  if (unit) return new Intl.RelativeTimeFormat(o.locale, { numeric: "auto", style: o.format ?? "long" }).format(unit.value, unit.unit);
  return shortDate(date, { now, locale: o.locale, timeZone: o.timeZone });
}

/** "America/New_York" → "New York"; "UTC" stays. */
export function zoneName(zone: string): string {
  const last = zone.split("/").pop() ?? zone;
  return last.replace(/_/g, " ");
}

/* ── One clock for every live timestamp ── */

let clock = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function tick() {
  clock = Date.now();
  for (const l of listeners) l();
}
function startClock() {
  if (timer || document.hidden) return;
  tick();
  timer = setInterval(tick, SECOND);
}
function stopClock() {
  clearInterval(timer);
  timer = undefined;
}
function onVisibility() {
  if (document.hidden) stopClock();
  else startClock();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", onVisibility);
    startClock();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", onVisibility);
      stopClock();
    }
  };
}
const noSubscribe = () => () => {};
const readZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const noZone = () => undefined;

const Copy = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="size-3.5">
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
    <path d="M10.5 3.5v-.3A1.7 1.7 0 0 0 8.8 1.5H4.2A1.7 1.7 0 0 0 2.5 3.2v4.6a1.7 1.7 0 0 0 1.7 1.7h.3" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 text-emerald-600 dark:text-emerald-400">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

function ZoneRow({ date, zone, label, locale }: { date: number; zone?: string; label: string; locale?: string }) {
  const { day, time, offset } = useMemo(() => {
    const at = new Date(date);
    const off = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value;
    return {
      // The year is in the card's heading; a row only says which day it is there.
      day: dateText(new Intl.DateTimeFormat(locale, { timeZone: zone, month: "short", day: "numeric" }), at),
      time: dateText(new Intl.DateTimeFormat(locale, { timeZone: zone, hour: "numeric", minute: "2-digit", second: "2-digit" }), at),
      offset: off === "GMT" ? "UTC" : off?.replace("GMT", "UTC"),
    };
  }, [date, zone, locale]);
  return (
    // On a narrow phone the day and time wrap under the zone instead of cutting its name short.
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
      <span className="flex min-w-0 items-baseline gap-1.5">
        <span className="min-w-0 text-foreground [overflow-wrap:anywhere]">{label}</span>
        {offset && offset !== label && <span className="flex-none text-[11.5px] text-muted-foreground tabular-nums">{offset}</span>}
      </span>
      <span className="ms-auto flex-none text-muted-foreground tabular-nums">
        {day}
        <span aria-hidden="true"> · </span>
        <span className="sr-only">, </span>
        <span className="text-foreground">{time}</span>
      </span>
    </li>
  );
}

/** A relative timestamp that keeps itself current, with the exact time on hover or focus. */
export function RelativeTime({ date, now, format = "long", absoluteAfter = 7 * DAY, zones = ["UTC"], card = true, copyable = false, locale, className }: RelativeTimeProps) {
  const at = toMs(date);
  const pinned = now === undefined ? undefined : toMs(now);
  const valid = Number.isFinite(at);
  const iso = valid ? new Date(at).toISOString() : undefined;

  const label = useSyncExternalStore(
    pinned === undefined ? subscribe : noSubscribe,
    () => formatRelative(at, pinned ?? (clock ||= Date.now()), { format, absoluteAfter, locale }),
    // Server and hydration: with a live clock, the absolute date in UTC, so both sides print the same thing.
    () =>
      !valid ? "Invalid date" : pinned === undefined ? shortDate(at, { locale: locale ?? "en-US", timeZone: "UTC" }) : formatRelative(at, pinned, { format, absoluteAfter, locale: locale ?? "en-US", timeZone: "UTC" }),
  );

  // The reader's zone is only known in the browser: undefined on the server and during hydration.
  const localZone = useSyncExternalStore(noSubscribe, readZone, noZone);
  const others = zones.filter((z) => z !== localZone && !(z === "UTC" && (localZone === "Etc/UTC" || localZone === "UTC")));

  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(t);
  }, [copied]);

  const full = useMemo(
    () => (valid ? dateText(new Intl.DateTimeFormat(locale, { dateStyle: "full" }), at) : undefined),
    [at, valid, locale],
  );

  const time = (
    <time dateTime={iso} suppressHydrationWarning>
      {label}
    </time>
  );

  if (!card || !valid) {
    return (
      <span title={localZone && valid ? new Date(at).toLocaleString(locale) : undefined} className={cn("tabular-nums", className)}>
        {time}
      </span>
    );
  }

  return (
    <HoverCard
      inline
      interactive={copyable}
      label={copyable ? `Time details, ${label}` : undefined}
      width={300}
      trigger={
        <button
          type="button"
          className={cn(
            "cursor-default rounded-[4px] text-inherit tabular-nums decoration-[color-mix(in_srgb,currentColor_40%,transparent)] decoration-dotted underline-offset-[3px] hover:underline",
            focusRing,
            className,
          )}
        >
          {time}
        </button>
      }
    >
      <div className="grid gap-2.5 text-[12.5px] leading-5">
        <p className="font-medium text-foreground">{full ?? label}</p>
        <ul className="grid gap-1.5" aria-label="Time zones">
          <ZoneRow date={at} zone={localZone} label="Your time" locale={locale} />
          {others.map((z) => (
            <ZoneRow key={z} date={at} zone={z} label={zoneName(z)} locale={locale} />
          ))}
        </ul>
        {copyable && (
          <div className="-mx-3 -mb-3 flex items-center justify-between gap-2 border-t px-3 py-1.5">
            <code className="min-w-0 truncate font-mono text-[11.5px] text-muted-foreground">{iso}</code>
            <button
              type="button"
              onClick={async () => {
                if (!iso) return;
                await writeClipboard(iso);
                setCopied(true);
              }}
              className={cn(
                "inline-flex h-6 flex-none cursor-pointer items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground pointer-coarse:h-8",
                focusRing,
              )}
            >
              {copied ? <Check /> : <Copy />}
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        )}
      </div>
    </HoverCard>
  );
}

export default RelativeTime;
