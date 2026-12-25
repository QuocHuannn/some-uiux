"use client";
/** @registry name="opening-hours" type="ui" title="Opening Hours" description="Opening hours for visitors to read: whether the place is open right now and until when, on its own clock, the week with today marked, late hours that run past midnight, lunch breaks, holidays by name and a warning before closing. An optional strip draws each day to scale with a line for now." */

/**
 * OpeningHours: the reading side of WeeklyHours. The status is worked out in the place's time zone, not the visitor's,
 * and it needs a clock, so the server renders the week and the status arrives after mount in a line that already has
 * its height. Each row is the next date with that weekday, so a holiday this week shows on its own row; the ones after
 * that are listed underneath.
 */

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { zoneOffset } from "../calendar/calendar-zone";
import { WEEKDAYS, rangeLength, toMinutes, type TimeRange } from "../weekly-hours/weekly-hours-utils";
import { OPENING_WORDS, addDays, dayIn, dayText, daysBetween, holidayOn, isAllDay, openingStatus, rangeText, rangesOn, statusText, weekdayOf, type OpeningSchedule, type OpeningState, type OpeningStatus, type OpeningWords } from "./opening-hours-utils";

export * from "./opening-hours-utils";

export const OPENING_HOURS_MESSAGES = {
  ...OPENING_WORDS,
  title: "Opening hours",
  today: "today",
  nextDay: "next day",
  closedDay: "Closed",
  allDay: "Open 24 hours",
  show: "Hours",
  upcoming: "Different hours soon",
  /** `{zone}` is the city that names the time zone, which need not be where the place is. Shown to visitors on another clock. */
  zone: "Shown in {zone} time.",
};
export type OpeningHoursMessages = typeof OPENING_HOURS_MESSAGES;

/* ── The clock ── */

let minute: Date | null = null;
const listeners = new Set<() => void>();
let timer: number | undefined;
function tick() {
  window.clearTimeout(timer);
  if (document.hidden) return;
  minute = new Date();
  listeners.forEach((l) => l());
  // Just after the next full minute, so "in 5 min" never lags the clock on the wall.
  timer = window.setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", tick);
    tick();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", tick);
  };
}
/** The time, to the minute; null on the server and in the first render. One timer for the page, stopped while it is hidden. */
export const useMinute = (): Date | null =>
  useSyncExternalStore(
    subscribe,
    () => minute,
    () => null,
  );

/* ── The status line ── */

const TONE: Record<OpeningState, string> = {
  open: "text-emerald-700 dark:text-emerald-400",
  "closing-soon": "text-amber-700 dark:text-amber-400",
  "opening-soon": "text-amber-700 dark:text-amber-400",
  closed: "text-muted-foreground",
};

export interface OpenStatusProps extends OpeningSchedule {
  /** A fixed moment instead of the clock, for a test or a preview. */
  now?: Date;
  /** Minutes before closing or opening that count as soon. Default 60. */
  soon?: number;
  locale?: string;
  hourCycle?: 12 | 24;
  messages?: Partial<OpeningWords>;
  className?: string;
}

/** One line: "Open, closes at 18:00". For a footer, a shop card or a header. */
export function OpenStatus({ hours, timeZone, holidays, now: fixed, soon, locale = "en-US", hourCycle = 24, messages, className }: OpenStatusProps) {
  const clock = useMinute();
  const now = fixed ?? clock;
  if (!now) return <span aria-hidden="true" className={cn("block h-5 w-44 max-w-full rounded-md bg-muted", className)} />;
  const status = openingStatus(now, { hours, timeZone, holidays }, soon);
  return <StatusLine status={status} text={statusText(status, now, { timeZone, locale, hourCycle, words: { ...OPENING_WORDS, ...messages } })} className={className} />;
}

function StatusLine({ status, text, className }: { status: OpeningStatus; text: { label: string; detail: string }; className?: string }) {
  return (
    <span data-state={status.state} className={cn("block text-[13.5px] leading-5", className)}>
      {/* Filled while open, a ring while closed: the state does not rest on colour. */}
      <span aria-hidden="true" className={cn("me-2 inline-block size-2 rounded-full border-[1.5px] border-current", status.isOpen && "bg-current", TONE[status.state])} />
      <span className={cn("font-medium", TONE[status.state], status.state === "closed" && "text-foreground")}>{text.label}</span>
      {text.detail && (
        <span className="text-muted-foreground">
          <span aria-hidden="true"> · </span>
          <span className="sr-only">, </span>
          {text.detail}
        </span>
      )}
    </span>
  );
}

/* ── The week ── */

export interface OpeningHoursProps extends OpenStatusProps {
  /** Draws each day's hours on one scale, with a line for now. Default false. */
  strip?: boolean;
  /** Shows the status only, with a button for the week. Default false. */
  collapsible?: boolean;
  defaultOpen?: boolean;
  /** The line that says open or closed. Turn it off where OpenStatus already stands nearby. Default true. */
  showStatus?: boolean;
  /** How far ahead holidays after this week are listed, in days. 0 hides them. Default 30. */
  ahead?: number;
  /** "auto" says whose clock it is to visitors whose own clock differs. Default "auto". */
  zoneNote?: "auto" | "always" | "never";
  messages?: Partial<OpeningHoursMessages>;
}

/** Both ends of the strip in minutes, on whole hours: the earliest opening to the latest closing of the days shown. */
function stripScale(days: readonly (readonly TimeRange[])[]): [number, number] {
  let from = 1440;
  let to = 0;
  for (const r of days.flat()) {
    const start = toMinutes(r.start) ?? 0;
    from = Math.min(from, start);
    to = Math.max(to, start + (rangeLength(r) ?? 0));
  }
  return to > from ? [Math.floor(from / 60) * 60, Math.ceil(to / 60) * 60] : [0, 1440];
}

export function OpeningHours({ hours, timeZone, holidays, now: fixed, soon, locale = "en-US", hourCycle = 24, strip = false, collapsible = false, defaultOpen = false, showStatus = true, ahead = 30, zoneNote = "auto", messages, className }: OpeningHoursProps) {
  const t = { ...OPENING_HOURS_MESSAGES, ...messages };
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const clock = useMinute();
  const now = fixed ?? clock;
  // The visitor's own offset is only known in the browser.
  const [away, setAway] = useState(false);
  const at = now?.getTime();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the browser's zone after mount
    if (at !== undefined) setAway(zoneOffset(at, timeZone) !== -new Date(at).getTimezoneOffset());
  }, [at, timeZone]);

  const schedule = { hours, timeZone, holidays };
  const status = now ? openingStatus(now, schedule, soon) : null;
  // Before the clock is known: any week without holidays, 5 January 2026 being a Monday.
  const first = status?.day ?? "2026-01-05";
  const rows = WEEKDAYS.map((weekday, i) => {
    const day = addDays(first, (i - WEEKDAYS.indexOf(weekdayOf(first)) + 7) % 7);
    return { weekday, day, holiday: status ? holidayOn(day, holidays) : null, ranges: rangesOn(day, { hours, holidays: status ? holidays : undefined }) };
  });
  // Also one that starts this week and runs on after it: the rows cannot say how long it lasts.
  const later = status ? (holidays ?? []).filter((h) => h.from > first && (h.to ?? h.from) > addDays(first, 6) && daysBetween(first, h.from) <= ahead).sort((a, b) => a.from.localeCompare(b.from)) : [];
  const [from, to] = stripScale(rows.map((r) => r.ranges));
  const place = (m: number) => ((m - from) / (to - from)) * 100;
  // Minutes since the start of the row's day by the clock on the wall, so late hours read past 24:00.
  const nowAt = status && now ? daysBetween(status.day, dayIn(timeZone, now)) * 1440 + (toMinutes(timeText24(now, timeZone)) ?? 0) : null;
  const zone = zoneNote === "always" || (zoneNote === "auto" && away);
  const shown = !collapsible || open;

  const rangeList = (ranges: readonly TimeRange[], muted?: boolean) =>
    !ranges.length ? (
      <span className="text-muted-foreground">{t.closedDay}</span>
    ) : isAllDay(ranges) ? (
      t.allDay
    ) : (
      ranges.map((r, i) => (
        <span key={i} className={cn("block whitespace-nowrap", muted && "text-muted-foreground")}>
          {rangeText(r, locale, hourCycle)}
          {(toMinutes(r.end) ?? 0) <= (toMinutes(r.start) ?? 0) && r.end !== "00:00" && <span className="sr-only"> ({t.nextDay})</span>}
        </span>
      ))
    );

  return (
    <div data-slot="opening-hours" className={cn("@container w-full min-w-0 text-[13.5px]", className)}>
      <div className={cn("flex flex-wrap items-start justify-between gap-x-3 gap-y-1", !showStatus && !collapsible && "hidden")}>
        {showStatus && <div className="min-w-0 flex-1">{status && now ? <StatusLine status={status} text={statusText(status, now, { timeZone, locale, hourCycle, words: t })} /> : <span aria-hidden="true" className="block h-5 w-44 max-w-full rounded-md bg-muted" />}</div>}
        {collapsible && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-week`}
            onClick={() => setOpen((o) => !o)}
            className={cn(!showStatus && "-ms-1", "relative -my-0.5 inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1 text-[13px] text-muted-foreground transition-colors hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-2", focusRing)}
          >
            {t.show}
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5 transition-[rotate] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-180")}>
              <path d="M4.5 6.5 8 10l3.5-3.5" />
            </svg>
          </button>
        )}
      </div>
      <div id={`${id}-week`} hidden={!shown} className={cn((showStatus || collapsible) && "pt-3")}>
        <table className="-mx-2.5 w-[calc(100%+1.25rem)] border-separate border-spacing-0">
          <caption className="sr-only">{t.title}</caption>
          <tbody>
            {rows.map(({ weekday, day, holiday, ranges }) => {
              const isToday = status?.day === day;
              return (
                <tr key={weekday} aria-current={isToday ? "date" : undefined} className={cn("align-baseline", isToday && "font-medium")}>
                  <th scope="row" className={cn("rounded-s-[min(7px,calc(var(--radius,1rem)*99))] py-1.5 ps-2.5 pe-3 text-start @sm:min-w-30", isToday ? "bg-muted font-medium" : "font-normal")}>
                    {dayText(day, locale, { weekday: "long" })}
                    {isToday && <span className="sr-only"> ({t.today})</span>}
                    {holiday && <span className="block text-[12.5px] font-normal text-muted-foreground">{holiday.name}</span>}
                  </th>
                  {strip && (
                    <td aria-hidden="true" className={cn("hidden w-full pt-3 pe-4 align-top @sm:table-cell", isToday && "bg-muted")}>
                      <span className="relative block h-2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]" dir="ltr">
                        {ranges.map((r, i) => {
                          const start = toMinutes(r.start) ?? 0;
                          return <span key={i} className={cn("absolute inset-y-0 rounded-full", isToday ? "bg-foreground" : "bg-[color-mix(in_srgb,var(--foreground)_32%,transparent)]")} style={{ left: `${place(start)}%`, width: `${((rangeLength(r) ?? 0) / (to - from)) * 100}%` }} />;
                        })}
                        {isToday && nowAt !== null && nowAt >= from && nowAt <= to && <span className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-red-600 shadow-[0_0_0_1.5px_var(--muted)] dark:bg-red-400" style={{ left: `${place(nowAt)}%` }} />}
                      </span>
                    </td>
                  )}
                  <td className={cn("rounded-e-[min(7px,calc(var(--radius,1rem)*99))] py-1.5 pe-2.5 text-end tabular-nums", isToday && "bg-muted")}>{rangeList(ranges)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {later.length > 0 && (
          <div className="mt-3 border-t border-border pt-3">
            <p className="text-[12.5px] font-medium">{t.upcoming}</p>
            <ul className="mt-1.5 grid gap-1.5">
              {later.map((h) => (
                <li key={h.from + h.name} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    {[h.from, ...(h.to && h.to !== h.from ? [h.to] : [])].map((d) => dayText(d, locale, { day: "numeric", month: "short" })).join(" – ")}
                    <span className="text-muted-foreground"> {h.name}</span>
                  </span>
                  <span className="flex-none text-end tabular-nums">{rangeList(h.hours ?? [])}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {zone && <p className="mt-3 text-[12.5px] text-muted-foreground">{t.zone.replace("{zone}", timeZone.split("/").pop()?.replace(/_/g, " ") ?? timeZone)}</p>}
      </div>
    </div>
  );
}

/** The wall clock as "HH:mm", whatever the locale of the page. */
const timeText24 = (at: Date, timeZone: string) => new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);

export default OpeningHours;
