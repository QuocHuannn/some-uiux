"use client";
/** @registry name="calendar" type="ui" title="Calendar" description="A month grid: single day, range or multiple days, one or two months, min/max and disabled days, controlled paging, a renderDay slot for dots and badges, full keyboard navigation, and a today that can follow another time zone. Intl only, no date library." */

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import {
  addMonths,
  clampDay,
  compareDay,
  dayKey,
  inRange,
  monthGrid,
  moveFocus,
  outOfBounds,
  pickDay,
  sameDay,
  startOfDay,
  startOfMonth,
  toggleDay,
  weekdayNames,
  type DateRange,
} from "./calendar-utils";
import { localZone, todayIn, zonedInstant } from "./calendar-zone";

/** What a day cell tells `renderDay`. */
export interface CalendarDayState {
  selected: boolean;
  disabled: boolean;
  today: boolean;
  /** A day of the neighbouring month (only with showOutsideDays). */
  outside: boolean;
}

interface CalendarBase {
  /** Months side by side. Default 1. */
  months?: 1 | 2;
  min?: Date;
  max?: Date;
  /** Extra days that can't be picked (weekends, holidays…). */
  isDateDisabled?: (d: Date) => boolean;
  /** The day marked as today. Pass it when the app knows the day (a demo date, a server-rendered page). Default: the clock's day in `timeZone`. */
  today?: Date;
  /** IANA zone whose day counts as today, e.g. "Asia/Tokyo" for a shop in Tokyo. Default: the visitor's. Every date stays a plain calendar day; the zone only decides which one is today. */
  timeZone?: string;
  /** 0 Sunday, 1 Monday (default). */
  weekStartsOn?: number;
  locale?: string;
  /** The month shown first, as any day in it, when the calendar keeps its own paging. Default: the month of the selection, else today. */
  defaultMonth?: Date;
  /** Controls the month shown first. Pair it with onMonthChange (it gets the 1st of the month). */
  month?: Date;
  onMonthChange?: (month: Date) => void;
  /** Draw the neighbouring months' days in the first and last week (one month only). Default false. */
  showOutsideDays?: boolean;
  /** Always draw six weeks, so the height does not change from month to month. Default true. */
  fixedWeeks?: boolean;
  /** Content inside each day button, under the number: dots, a count, a badge. It sits at the bottom of the cell and ignores the pointer. */
  renderDay?: (date: Date, state: CalendarDayState) => ReactNode;
  /** Focus the selected day (or today) when mounted, e.g. inside a popover. */
  autoFocus?: boolean;
  className?: string;
}

export type CalendarProps = CalendarBase &
  (
    | {
        /** "range" (default): two clicks. "single": one day, kept in `value.from`. */
        mode?: "range" | "single";
        value?: DateRange | null;
        /** Every click: the start alone, then the full range. */
        onValueChange?: (value: DateRange) => void;
        /** Once a range is complete (or a day picked in single mode). */
        onComplete?: (value: DateRange) => void;
      }
    | {
        /** "multiple": any number of days; a click adds or removes one. */
        mode: "multiple";
        value?: Date[] | null;
        onValueChange?: (value: Date[]) => void;
        onComplete?: never;
      }
  );

const Arrow = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);

const noopSubscribe = () => () => {};

/**
 * `timeZone`, else the reader's own zone. The server cannot know that one: the server and the hydrating render both write
 * UTC, so the HTML matches, then the reader's zone applies.
 */
export function useZone(timeZone?: string): string {
  const own = useSyncExternalStore(noopSubscribe, localZone, () => "UTC");
  return timeZone ?? own;
}

/**
 * Today as a plain calendar day: the day given, else the clock's day in `timeZone`. The clock is unknown to the server, so
 * without a given day this is null until after mount. It moves on at midnight there, and when a sleeping tab comes back.
 * The same Date comes back until the day changes.
 */
export function useToday(today?: Date, timeZone?: string): Date | null {
  const given = today ? startOfDay(today).getTime() : null;
  const known = given !== null;
  const [clock, setClock] = useState<Date | null>(null);
  useEffect(() => {
    if (known) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      const day = todayIn(timeZone);
      setClock((c) => (c && sameDay(c, day) ? c : day));
      const midnight = zonedInstant(timeZone ?? localZone(), day.getFullYear(), day.getMonth() + 1, day.getDate() + 1).getTime();
      clearTimeout(timer);
      timer = setTimeout(read, Math.max(1000, midnight - Date.now() + 50));
    };
    // The clock is read after mount so the server render matches.
    read();
    document.addEventListener("visibilitychange", read);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [known, timeZone]);
  return useMemo(() => (given === null ? clock : new Date(given)), [given, clock]);
}

/** Inline month grid(s): single, range or multiple selection and full keyboard support. Used by DatePicker and DateRangePicker; usable alone. */
export function Calendar(props: CalendarProps) {
  const { months = 1, min, max, isDateDisabled, today: todayProp, timeZone, weekStartsOn = 1, locale, defaultMonth, month, onMonthChange, showOutsideDays = false, fixedWeeks = true, renderDay, autoFocus, className } = props;
  const mode = props.mode ?? "range";
  const multiple = props.mode === "multiple";
  // One shape to work with: a range for single and range, a day list for multiple.
  const value: DateRange | null | undefined = multiple ? undefined : props.value;
  const picked: readonly Date[] = multiple ? (props.value ?? []) : [];
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // Unless it is given, today depends on the clock, which the server cannot know, so it is read after mount. Until
  // then nothing that renders from it is drawn: no today mark, and a calendar that only knows its month from today
  // shows an empty grid of the same size.
  const today = useToday(todayProp, timeZone);
  const first = multiple ? picked[0] : value?.from;
  const seed = first ?? defaultMonth ?? today;
  const initial = seed ? clampDay(seed, min, max) : null;
  const [viewState, setViewState] = useState<Date | null>(() => {
    if (defaultMonth && !first) return startOfMonth(defaultMonth);
    // Show the end month too when a range spans into the next month.
    const end = value?.to ?? value?.from;
    if (months === 2 && end && value && compareDay(startOfMonth(end), startOfMonth(value.from)) > 0) return startOfMonth(addMonths(end, -1));
    return initial ? startOfMonth(initial) : null;
  });
  const view = month ? startOfMonth(month) : (viewState ?? (initial ? startOfMonth(initial) : null));
  // Only a calendar that knows its month from today alone waits for the clock.
  const pending = view === null;
  const setView = (v: Date) => {
    setViewState(v);
    if (!month || !view || compareDay(v, view) !== 0) onMonthChange?.(v);
  };
  const [focus, setFocus] = useState<Date | null>(initial);
  // The day that takes Tab: the selection, else today once known, else the first of the shown month.
  const focusAt = focus ?? initial ?? view;
  const [hover, setHover] = useState<Date | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const id = useId();

  // A real month change nudges the new months 8px from the side you went to. Nothing plays on first render.
  const shownKey = view ? dayKey(view) : "";
  const lastView = useRef(view);
  useEffect(() => {
    const prev = lastView.current;
    lastView.current = view;
    if (!prev || !view || compareDay(prev, view) === 0) return;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const dir = compareDay(view, prev) > 0 ? 1 : -1;
    for (const el of root.current?.querySelectorAll<HTMLElement>("[data-cal-nudge]") ?? []) el.animate?.([{ opacity: 0, transform: `translateX(${dir * 8}px)` }, { opacity: 1, transform: "none" }], { duration: MOTION.base, easing: EASE.out });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey]);

  const blocked = (d: Date) => outOfBounds(d, min, max) || !!isDateDisabled?.(d);
  const shown = view ? Array.from({ length: months }, (_, i) => addMonths(view, i)) : [];
  const lastShown = shown[shown.length - 1] ?? view;

  const focusDay = (d: Date) => root.current?.querySelector<HTMLButtonElement>(`[data-day="${dayKey(d)}"]`)?.focus();

  // Move DOM focus after a keyboard move (the target may only exist after the view shifts).
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (focusAt) focusDay(focusAt);
  });

  // Inside a popover the panel is hidden until it is placed: wait for it, then focus the day.
  useEffect(() => {
    if (!autoFocus || !focusAt) return;
    let frames = 0;
    let raf = 0;
    const tryFocus = () => {
      const btn = root.current?.querySelector<HTMLButtonElement>(`[data-day="${dayKey(focusAt)}"]`);
      if (btn && getComputedStyle(btn).visibility !== "hidden") btn.focus({ preventScroll: true });
      else if (frames++ < 30) raf = requestAnimationFrame(tryFocus);
    };
    raf = requestAnimationFrame(tryFocus);
    return () => cancelAnimationFrame(raf);
    // Once, as soon as there is a day to focus (a calendar that waits for today has none on the first render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  const select = (d: Date) => {
    if (blocked(d) || !view) return;
    if (props.mode === "multiple") {
      props.onValueChange?.(toggleDay(picked, d));
    } else {
      const next = pickDay(value, d, mode as "range" | "single");
      props.onValueChange?.(next);
      if (mode === "single" || next.to) props.onComplete?.(next);
    }
    // A day of a neighbouring month (showOutsideDays) pages to its month.
    if (months === 1 && compareDay(startOfMonth(d), view) !== 0) setView(startOfMonth(d));
    setFocus(d);
    setHover(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Only the day grid is keyboard-driven; the month buttons keep their own Enter / Space.
    if (!(e.target as HTMLElement).dataset.day || !focusAt || !view || !lastShown) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      select(focusAt);
      return;
    }
    const raw = moveFocus(focusAt, e.key, { weekStartsOn, shift: e.shiftKey });
    if (!raw) return;
    e.preventDefault();
    const next = clampDay(raw, min, max);
    if (compareDay(startOfMonth(next), view) < 0) setView(startOfMonth(next));
    else if (compareDay(startOfMonth(next), startOfMonth(lastShown)) > 0) setView(startOfMonth(addMonths(next, -(months - 1))));
    setFocus(next);
    if (value && !value.to && mode === "range") setHover(next);
    moved.current = true;
  };

  const page = (n: number) => {
    if (!view) return;
    const v = addMonths(view, n);
    setView(v);
    // Keep the roving focus inside what is shown.
    if (!focusAt || compareDay(focusAt, v) < 0 || compareDay(focusAt, addMonths(v, months)) >= 0) setFocus(clampDay(v, min, max));
  };
  const canPrev = !!view && (!min || compareDay(view, startOfMonth(min)) > 0);
  const canNext = !!lastShown && (!max || compareDay(startOfMonth(lastShown), startOfMonth(max)) < 0);

  // Without a locale the names follow the browser, which the server cannot know: the server and the hydrating render
  // both use en-US, so the HTML matches, then the browser's locale applies.
  const loc = locale ?? (hydrated ? undefined : "en-US");
  const names = weekdayNames(loc, weekStartsOn);
  const monthFmt = new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" });
  const dayFmt = new Intl.DateTimeFormat(loc, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const previewEnd = value && !value.to && mode === "range" ? hover : null;

  const navBtn = cn(
    "grid size-7 cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-[color,background-color,transform] ease-(--su-ease-out) duration-(--su-dur-fast) active:scale-[.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground disabled:pointer-events-none disabled:opacity-35 motion-reduce:transform-none",
    focusRing,
  );

  return (
    <div ref={root} className={cn("flex flex-col gap-3 sm:flex-row sm:gap-6", className)} onKeyDown={onKeyDown} onMouseLeave={() => setHover(null)}>
      {Array.from({ length: months }, (_, mi) => shown[mi] ?? null).map((m, mi) => {
        const headingId = `${id}-m${mi}`;
        // Before today is known there is no month yet: the same six rows a fixed-weeks month takes, all empty.
        const days = m ? monthGrid(m.getFullYear(), m.getMonth(), weekStartsOn, { outside: showOutsideDays && months === 1, fixed: fixedWeeks }) : Array.from<null>({ length: 42 }).fill(null);
        return (
          <div key={m ? dayKey(m) : `pending-${mi}`} className="flex w-[17.5rem] max-w-full flex-col gap-2">
            <div className="flex h-7 items-center justify-between">
              {mi === 0 ? (
                <button type="button" className={navBtn} onClick={() => page(-1)} disabled={pending || !canPrev} aria-label="Previous month">
                  <Arrow dir="left" />
                </button>
              ) : (
                <span className="size-7" />
              )}
              <div id={headingId} aria-live="polite" data-cal-nudge="" className="text-[13.5px] font-semibold tracking-tight">
                {m ? monthFmt.format(m) : "\u00a0"}
              </div>
              {mi === months - 1 ? (
                <button type="button" className={navBtn} onClick={() => page(1)} disabled={pending || !canNext} aria-label="Next month">
                  <Arrow dir="right" />
                </button>
              ) : (
                <span className="size-7" />
              )}
            </div>
            <table role="grid" data-cal-nudge="" aria-labelledby={headingId} aria-multiselectable={mode === "range" || multiple || undefined} className="w-full border-collapse">
              <thead>
                <tr>
                  {names.map((n) => (
                    <th key={n.long} scope="col" abbr={n.long} className="h-7 text-center text-[11.5px] font-medium text-muted-foreground">
                      {n.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody aria-busy={pending || undefined}>
                {pending && Array.from({ length: days.length / 7 }, (_, w) => (
                  <tr key={w}>
                    {Array.from({ length: 7 }, (_, di) => (
                      <td key={di} className="p-0">
                        <span className="mx-auto block size-9 pointer-coarse:size-10" />
                      </td>
                    ))}
                  </tr>
                ))}
                {m && Array.from({ length: days.length / 7 }, (_, w) => (
                  <tr key={w}>
                    {days.slice(w * 7, w * 7 + 7).map((d, di) => {
                      if (!d) return <td key={di} className="h-9 pointer-coarse:h-10" />;
                      const outside = d.getMonth() !== m.getMonth();
                      const from = value?.from;
                      const to = value?.to ?? previewEnd ?? undefined;
                      const isStart = sameDay(d, from) || (!!previewEnd && !value?.to && sameDay(d, previewEnd) && compareDay(previewEnd, from!) < 0);
                      const isEnd = (!!value?.to && sameDay(d, value.to)) || (!!previewEnd && sameDay(d, previewEnd) && compareDay(previewEnd, from!) >= 0);
                      const lo = from && to ? (compareDay(from, to) <= 0 ? from : to) : from;
                      const hi = from && to ? (compareDay(from, to) <= 0 ? to : from) : from;
                      const edgeStart = !!lo && sameDay(d, lo);
                      const edgeEnd = !!hi && sameDay(d, hi);
                      const inside = inRange(d, from, to);
                      const band = (inside || ((edgeStart || edgeEnd) && !!to && !sameDay(lo, hi))) && mode === "range";
                      const inPicked = multiple && picked.some((p) => sameDay(p, d));
                      const selected = inPicked || sameDay(d, value?.from) || sameDay(d, value?.to) || (!!value?.to && inRange(d, value.from, value.to));
                      const disabled = blocked(d);
                      const isToday = !!today && sameDay(d, today);
                      const extra = renderDay?.(d, { selected, disabled, today: isToday, outside });
                      return (
                        <td key={di} role="gridcell" aria-selected={selected || undefined} className="relative p-0 text-center">
                          {band && (
                            <span
                              aria-hidden="true"
                              className={cn(
                                "absolute inset-y-0.5 bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]",
                                edgeStart ? "left-1/2 right-0" : edgeEnd ? "left-0 right-1/2" : "inset-x-0",
                                !value?.to && "bg-[color-mix(in_srgb,var(--foreground)_4.5%,transparent)]",
                              )}
                            />
                          )}
                          <button
                            type="button"
                            data-day={dayKey(d)}
                            data-outside={outside || undefined}
                            tabIndex={sameDay(d, focusAt) ? 0 : -1}
                            aria-label={`${dayFmt.format(d)}${isToday ? ", today" : ""}`}
                            aria-disabled={disabled || undefined}
                            onClick={() => select(d)}
                            onMouseEnter={() => mode === "range" && value && !value.to && !disabled && setHover(d)}
                            onFocus={() => setFocus(d)}
                            className={cn(
                              "relative mx-auto grid size-9 cursor-pointer place-items-center rounded-[9px] text-[13px] tabular-nums outline-none transition-[background-color,color,box-shadow,transform] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:size-10 motion-reduce:transform-none",
                              "focus-visible:shadow-[0_0_0_2px_var(--background),0_0_0_3.5px_var(--ring)]",
                              !disabled && "active:scale-[.94]",
                              isStart || isEnd || (mode === "single" && sameDay(d, value?.from)) || inPicked
                                ? "bg-primary font-medium text-primary-foreground"
                                : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]",
                              // Outside days stay selectable, so they keep readable contrast; muted is enough to set them apart.
                              outside && !selected && "text-muted-foreground",
                              disabled && "cursor-not-allowed text-muted-foreground/45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-transparent",
                              // Inside a range band a blocked day keeps the band whole: muted number, no strike.
                              disabled && !band && "line-through decoration-muted-foreground/30",
                            )}
                          >
                            {d.getDate()}
                            {isToday && <span aria-hidden="true" className={cn("absolute left-1/2 size-1 -translate-x-1/2 rounded-full bg-current opacity-70", extra ? "top-1" : "bottom-1")} />}
                            {extra && <span className="pointer-events-none absolute inset-x-0 bottom-0.5 flex justify-center gap-0.5">{extra}</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

export default Calendar;
