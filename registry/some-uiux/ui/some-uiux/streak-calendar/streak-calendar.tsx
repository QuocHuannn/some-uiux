"use client";
/** @registry name="streak-calendar" type="ui" title="Streak Calendar" description="A streak shown kindly, as a week of rings, a month grid or a year of small squares: active days fill with your accent, rest days keep a run going with a moon, missed days stay quiet grey (never red), and today reads as still open rather than failed. A summary rolls the current and longest streak; a day logged now pops in; one tab stop and the arrow keys read every day." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/streak-calendar.tsx @bf4d489. */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer } from "@/lib/some-uiux/motion";
import { addDays, localDayKey, monthDays, shiftMonth, streakStats, weekStart, weekday } from "./streak-utils";

export { streakStats, type StreakStats } from "./streak-utils";

export type StreakDayState = "active" | "rest" | "open" | "missed" | "future";

export interface StreakCalendarProps {
  /** Days with activity, as "YYYY-MM-DD". */
  active: readonly string[];
  /** Days a rest day (a freeze) covered: they keep a run going without adding to it. */
  rest?: readonly string[];
  /** "week": the current week as rings; "month": a month grid you can page; "year": the last 53 weeks, or as many as fit at 11px a day. Default "week". */
  view?: "week" | "month" | "year";
  /** Today as "YYYY-MM-DD". Default: the reader's own date (useLocalToday), read after mount and again at their midnight. */
  today?: string;
  /** The month shown in month view, "YYYY-MM" (controlled). Default: today's month. */
  month?: string;
  onMonthChange?: (month: string) => void;
  /** 0 = Sunday, 1 = Monday. Default 1. */
  weekStartsOn?: 0 | 1;
  /** Called when a past or current day is pressed or Enter is pressed on it. */
  onDayClick?: (day: string, state: StreakDayState) => void;
  /** The current and longest streak above the days. Default true. */
  summary?: boolean;
  /** Words for each state, used in cell names and the readout line. */
  labels?: Partial<Record<StreakDayState, string>>;
  /** Names the calendar. Default "Streak calendar". */
  label?: string;
  /** Under the summary: a line of your own, such as an encouragement. */
  children?: ReactNode;
  className?: string;
}

const WORDS: Record<StreakDayState, string> = { active: "active", rest: "rest day, streak kept", open: "nothing logged yet today", missed: "no activity", future: "not yet" };
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fmtLong = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const fmtShort = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const fmtMonth = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const monthAbbr = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="m3.75 8.5 2.75 2.75 5.75-6.5" />
  </svg>
);
const Moon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M10.9 11.6A5.25 5.25 0 0 1 6.4 2.75a5.25 5.25 0 1 0 6.85 6.85 5.24 5.24 0 0 1-2.35 2Z" />
  </svg>
);

/**
 * Today's "YYYY-MM-DD" in the reader's own time zone. Null on the server and the first render, so hydration matches;
 * then read after mount, again at each local midnight, and when the tab comes back (timers sleep with a closed lid).
 */
export function useLocalToday(enabled = true): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      const now = new Date();
      setToday(localDayKey(now));
      clearTimeout(t);
      // The next midnight from the local calendar, so a 23- or 25-hour daylight-saving day still lands on it.
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      t = setTimeout(sync, midnight.getTime() - now.getTime() + 50);
    };
    const onVisible = () => {
      if (!document.hidden) sync();
    };
    sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled]);
  return enabled ? today : null;
}

/**
 * The grid is an ARIA grid with one tab stop. Rows are weeks in week and month view and weekdays in year view (so the
 * columns are weeks, like a contribution graph), and every cell is named with its date and state.
 */
export function StreakCalendar({ active, rest = [], view = "week", today: todayProp, month: monthProp, onMonthChange, weekStartsOn = 1, onDayClick, summary = true, labels, label = "Streak calendar", children, className }: StreakCalendarProps) {
  const uid = useId();
  const ownToday = useLocalToday(!todayProp);
  const today = todayProp ?? ownToday;

  const words = { ...WORDS, ...labels };
  const activeSet = useMemo(() => new Set(active), [active]);
  const restSet = useMemo(() => new Set(rest), [rest]);
  const stats = useMemo(() => (today ? streakStats(activeSet, restSet, today) : null), [activeSet, restSet, today]);

  // Days that turn active after the first render pop in once.
  const signature = active.join(",");
  const [seen, setSeen] = useState({ signature, days: activeSet, fresh: new Set<string>() });
  if (seen.signature !== signature) setSeen({ signature, days: activeSet, fresh: new Set(active.filter((d) => !seen.days.has(d))) });

  const [ownMonth, setOwnMonth] = useState<string | null>(null);
  const month = monthProp ?? ownMonth ?? today?.slice(0, 7) ?? null;
  const setMonth = (m: string) => {
    if (monthProp === undefined) setOwnMonth(m);
    onMonthChange?.(m);
  };

  const stateOf = (day: string): StreakDayState => (!today || day > today ? "future" : activeSet.has(day) ? "active" : restSet.has(day) ? "rest" : day === today ? "open" : "missed");

  // The year view shows as many weeks as fit at 11px a day (53 at most), so a phone gets the last few months instead
  // of specks or a sideways scroll. Measured after mount; the server renders all 53.
  const box = useRef<HTMLDivElement>(null);
  const [weeks, setWeeks] = useState(53);
  const hasDays = !!today;
  useEffect(() => {
    const el = box.current;
    if (view !== "year" || !el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setWeeks(Math.max(8, Math.min(53, Math.floor((el.clientWidth - 27) / 14)))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [view, hasDays]);
  const yearColumns = `24px repeat(${weeks}, minmax(0, 1fr))`;

  // Rows of day keys (null = a blank cell before the 1st of the month).
  const rows = useMemo<(string | null)[][]>(() => {
    if (!today) return [];
    if (view === "week") {
      const start = weekStart(today, weekStartsOn);
      return [Array.from({ length: 7 }, (_, i) => addDays(start, i))];
    }
    if (view === "year") {
      const first = addDays(weekStart(today, weekStartsOn), -(weeks - 1) * 7);
      return Array.from({ length: 7 }, (_, r) => Array.from({ length: weeks }, (_, c) => addDays(first, c * 7 + r)));
    }
    const days = monthDays(month!);
    const lead = (weekday(days[0]!) - weekStartsOn + 7) % 7;
    const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...days];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, r) => cells.slice(r * 7, r * 7 + 7));
  }, [today, view, weekStartsOn, month, weeks]);
  const days = useMemo(() => rows.flat().filter((d): d is string => d !== null), [rows]);

  // Roving focus: one cell is tabbable. It stays on its day as the view changes, or falls back to today.
  const [focusDay, setFocusDay] = useState<string | null>(null);
  const focused = focusDay && days.includes(focusDay) ? focusDay : today && days.includes(today) ? today : (days[days.length - 1] ?? null);
  const [hover, setHover] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const wantFocus = useRef(false);
  useEffect(() => {
    if (!wantFocus.current || !focused) return;
    wantFocus.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${focused}"]`)?.focus();
  }, [focused, month]);

  const move = (to: string) => {
    if (view === "month" && month && to.slice(0, 7) !== month) setMonth(to.slice(0, 7));
    else if (!days.includes(to)) return;
    wantFocus.current = true;
    setFocusDay(to);
  };
  const onKey = (e: KeyboardEvent<HTMLElement>, day: string) => {
    const across = view === "year" ? 7 : 1;
    const down = view === "year" ? 1 : 7;
    const steps: Record<string, number | undefined> = { ArrowRight: across, ArrowLeft: -across, ArrowDown: down, ArrowUp: -down };
    let to: string | null = null;
    if (steps[e.key] !== undefined) to = addDays(day, steps[e.key]!);
    else if (e.key === "Home") to = view === "year" ? days[0]! : weekStart(day, weekStartsOn);
    else if (e.key === "End") to = view === "year" ? days[days.length - 1]! : addDays(weekStart(day, weekStartsOn), 6);
    else if ((e.key === "PageUp" || e.key === "PageDown") && view === "month") {
      const m = shiftMonth(day.slice(0, 7), e.key === "PageUp" ? -1 : 1);
      to = `${m}-${String(Math.min(Number(day.slice(8)), monthDays(m).length)).padStart(2, "0")}`;
    } else if ((e.key === "Enter" || e.key === " ") && onDayClick) {
      e.preventDefault();
      const s = stateOf(day);
      if (s !== "future") onDayClick(day, s);
      return;
    }
    if (!to) return;
    e.preventDefault();
    move(to);
  };

  const readout = hover ?? focused;
  const nameOf = (day: string) => `${fmtLong(day)}${day === today ? ", today" : ""}: ${words[stateOf(day)]}`;

  const cell = (day: string | null, i: number) => {
    if (!day) return <div key={`b${i}`} role="gridcell" aria-hidden="true" className={view === "month" ? "aspect-square" : undefined} />;
    const s = stateOf(day);
    const isToday = day === today;
    const fresh = seen.fresh.has(day);
    const look =
      s === "active"
        ? "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]"
        : s === "rest"
          ? "bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300"
          : s === "open"
            ? "border border-dashed border-foreground/40 text-foreground"
            : s === "missed"
              ? "bg-muted text-muted-foreground"
              : "border border-border/70 text-muted-foreground/70";
    return (
      <div
        key={day}
        role="gridcell"
        data-day={day}
        tabIndex={day === focused ? 0 : -1}
        aria-label={nameOf(day)}
        aria-current={isToday ? "date" : undefined}
        aria-disabled={s === "future" || undefined}
        onKeyDown={(e) => onKey(e, day)}
        onFocus={() => setFocusDay(day)}
        onPointerEnter={() => setHover(day)}
        onPointerLeave={() => setHover((h) => (h === day ? null : h))}
        onClick={() => {
          setFocusDay(day);
          if (onDayClick && s !== "future") onDayClick(day, s);
        }}
        className={cn(
          "relative grid select-none place-items-center outline-none transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:z-10 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
          onDayClick && s !== "future" && "cursor-pointer",
          view === "week" && "size-10 rounded-full sm:size-11",
          view === "month" && "aspect-square rounded-lg text-[12.5px] tabular-nums",
          view === "year" && "aspect-square rounded-[3px] focus-visible:outline-offset-1",
          look,
          isToday && view !== "year" && s !== "open" && "ring-2 ring-foreground/25 ring-offset-2 ring-offset-background",
          isToday && view === "year" && "ring-1 ring-foreground/60",
        )}
      >
        <span key={s} data-su-m={fresh && s === "active" ? "pop" : undefined} className="grid place-items-center">
          {view === "month" ? (
            Number(day.slice(8))
          ) : view === "week" ? (
            s === "active" ? <Check className="size-[18px]" /> : s === "rest" ? <Moon className="size-4" /> : null
          ) : null}
        </span>
      </div>
    );
  };

  const legend: [StreakDayState, string][] = [
    ["active", "bg-[color:var(--su-accent,var(--primary))]"],
    ["rest", "bg-sky-500/30 dark:bg-sky-400/30"],
    ["missed", "bg-muted ring-1 ring-inset ring-border"],
  ];

  return (
    <div className={cn("w-full min-w-0", className)}>
      <MotionStyle />
      {summary && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <p className="flex items-baseline gap-1.5">
            <span className="text-[28px] font-semibold leading-none tracking-tight tabular-nums">{stats ? <Odometer value={stats.current} /> : "–"}</span>
            {/* A run of 0 is a fresh start, not a loss: no "streak lost" anywhere. */}
            <span className="text-[13px] text-muted-foreground">{stats?.current === 0 ? "days so far · a new run starts with your next day" : "day streak"}</span>
          </p>
          <p className="text-[12.5px] tabular-nums text-muted-foreground">
            Longest <span className="font-medium text-foreground">{stats ? stats.longest : "–"}</span> {stats?.longest === 1 ? "day" : "days"}
          </p>
          {children && <div className="basis-full text-[12.5px] leading-relaxed text-muted-foreground">{children}</div>}
        </div>
      )}
      {view === "month" && month && (
        <div className="mb-2 flex items-center justify-between">
          <p id={`${uid}-month`} className="text-[13px] font-medium" aria-live="polite">
            {fmtMonth(month)}
          </p>
          <div className="flex gap-1">
            {[-1, 1].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n < 0 ? "Previous month" : "Next month"}
                onClick={() => setMonth(shiftMonth(month, n))}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                  <path d={n < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
      {!today ? (
        <div aria-hidden="true" className={view === "week" ? "h-[68px]" : view === "month" ? "mx-auto aspect-[7/6] max-w-[360px]" : "h-[120px]"} />
      ) : (
        <div ref={box} className={cn(view === "month" && "mx-auto max-w-[360px]")}>
          {view !== "week" && (
            <div aria-hidden="true" className={cn("mb-1 grid text-muted-foreground", view === "year" ? "h-3 gap-[3px] text-[10px] leading-none" : "grid-cols-7 gap-1 text-center text-[11px]")} style={view === "year" ? { gridTemplateColumns: yearColumns } : undefined}>
              {view === "year"
                ? [<span key="corner" />].concat(
                    rows[0]!.map((d, c) => {
                      const first = rows.find((r) => r[c]?.endsWith("-01"))?.[c];
                      return (
                        <span key={c} className="relative">
                          {first && c < rows[0]!.length - 2 && <span className="absolute left-0 top-0 whitespace-nowrap">{monthAbbr(first)}</span>}
                        </span>
                      );
                    }),
                  )
                : rows[0]!.map((_, c) => <span key={c}>{WEEKDAY_SHORT[(c + weekStartsOn) % 7]}</span>)}
            </div>
          )}
          <div ref={grid} role="grid" aria-label={view === "month" && month ? `${label}, ${fmtMonth(month)}` : view === "year" ? `${label}, the last ${weeks} weeks` : `${label}, this week`} className={cn("grid", view === "year" ? "gap-[3px]" : view === "month" ? "gap-1" : "")}>
            {rows.map((r, ri) => (
              <div key={ri} role="row" className={cn("grid", view === "week" ? "grid-cols-7 justify-items-center" : view === "year" ? "items-center gap-[3px]" : "grid-cols-7 gap-1")} style={view === "year" ? { gridTemplateColumns: yearColumns } : undefined}>
                {view === "year" && (
                  <span role="rowheader" aria-hidden="true" className="text-[10px] leading-none text-muted-foreground">
                    {ri % 2 === 0 && ri < 6 ? WEEKDAY_SHORT[weekday(r[0]!)] : ""}
                  </span>
                )}
                {r.map((d, ci) => cell(d, ri * 100 + ci))}
              </div>
            ))}
          </div>
          {view === "week" && (
            <div aria-hidden="true" className="mt-2 grid grid-cols-7 justify-items-center text-[11.5px] text-muted-foreground">
              {rows[0]!.map((d) => (
                <span key={d} className={cn(d === today && "font-medium text-foreground")}>
                  {WEEKDAY_SHORT[weekday(d!)]}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      <div aria-hidden="true" className="mt-3 flex min-h-[18px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11.5px] text-muted-foreground">
        <span className="tabular-nums">{readout && today ? `${fmtShort(readout)} · ${words[stateOf(readout)]}` : ""}</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {legend.map(([s, swatch]) => (
            <span key={s} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-[3px]", swatch)} />
              {s === "active" ? "Active" : s === "rest" ? "Rest day" : "No activity"}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

export default StreakCalendar;
