"use client";
/** @registry name="week-rail" type="ui" title="Week Rail" description="One week at a time as a row of days, each with a ring for how much of it is done: swipe or page to other weeks, pick a day, jump back to today. The rail follows the finger and settles with its speed, the chosen day's plate glides along, and rings fill as progress comes in." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/week-rail at dae24ee. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, createSpring, decideRelease, releaseVelocity, rubberBand, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { dayKey, dayNumber, daysOf, localToday, monthLabel, untilMidnight, weekOf, type Weekday } from "./week-rail-utils";

export interface WeekRailProps {
  /** How much of each day is done, 0 to 1, by "YYYY-MM-DD". A day left out has an empty ring. */
  progress: Readonly<Record<string, number>>;
  /** The chosen day. */
  value?: string;
  /** Default: today. */
  defaultValue?: string;
  onValueChange?: (day: string) => void;
  /** First day that can be chosen. Default: none. */
  min?: string;
  /** Last day that can be chosen. Default: today; set a later day to plan ahead. */
  max?: string;
  /** Default: the reader's own date, read after mount. */
  today?: string;
  /** 0 = Sunday, 1 = Monday, 6 = Saturday. Default 1. */
  weekStartsOn?: Weekday;
  /** Names of days and months. Fixed by default, so server and client print the same. Default "en-US". */
  locale?: string;
  /** Names the row of days. Default "Day". */
  label?: string;
  /** What a day's name says after the date. Default "60% done". */
  describe?: (share: number, day: string) => string;
  /** The word on the button that goes back. Default "Today". */
  todayLabel?: string;
  /** Names of the two arrows. Default "Previous week" and "Next week". */
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
}

const share = (n: number | undefined) => (n !== undefined && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const RING = 2 * Math.PI * 16;

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100">
    <path d={back ? "m9.75 4.5-3.5 3.5 3.5 3.5" : "m6.25 4.5 3.5 3.5-3.5 3.5"} />
  </svg>
);

/**
 * WeekRail: a radio group of days on a track of weeks. Browsing to another week does not change the chosen day; arrow
 * keys do, and carry the rail with them across the week's edge.
 */
export function WeekRail({ progress, value, defaultValue, onValueChange, min, max, today: todayProp, weekStartsOn = 1, locale = "en-US", label = "Day", describe, todayLabel = "Today", previousLabel = "Previous week", nextLabel = "Next week", className }: WeekRailProps) {
  const uid = useId();
  const [ownToday, setOwnToday] = useState<string | null>(null);
  useEffect(() => {
    if (todayProp) return;
    let midnight: ReturnType<typeof setTimeout>;
    const read = () => {
      setOwnToday(localToday());
      clearTimeout(midnight);
      midnight = setTimeout(read, untilMidnight() + 500);
    };
    read();
    // Timers stop while a laptop sleeps: read again when the reader comes back.
    document.addEventListener("visibilitychange", read);
    return () => {
      clearTimeout(midnight);
      document.removeEventListener("visibilitychange", read);
    };
  }, [todayProp]);
  const today = todayProp ?? ownToday;

  const [own, setOwn] = useState(defaultValue ?? null);
  const chosen = value ?? own ?? today;
  const last = max ?? today;
  const open = (day: string) => (!min || day >= min) && (!last || day <= last);

  // The week in view. It follows the chosen day whenever that changes, and otherwise wherever the reader browses to.
  const [view, setView] = useState<{ week: number | null; chosen: string | null; start: Weekday }>({ week: null, chosen: null, start: weekStartsOn });
  let week = view.week;
  if (chosen !== view.chosen || weekStartsOn !== view.start) {
    week = chosen ? weekOf(chosen, weekStartsOn) : null;
    setView({ week, chosen, start: weekStartsOn });
  }
  const firstWeek = min ? weekOf(min, weekStartsOn) : -Infinity;
  const lastWeek = last ? weekOf(last, weekStartsOn) : Infinity;
  const ready = week !== null;

  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  // Panes are placed from the first week shown, so their offsets stay small.
  const [origin, setOrigin] = useState<number | null>(null);
  if (origin === null && week !== null) setOrigin(week);
  const base = origin ?? week ?? 0;

  useLayoutEffect(() => {
    if (week === null) return;
    const paint = (at: number) => {
      const el = track.current;
      if (!el) return;
      const side = getComputedStyle(el).direction === "rtl" ? 1 : -1;
      el.style.transform = `translate3d(${side * (at - base) * 100}%, 0, 0)`;
    };
    const s = (spring.current ??= createSpring(week, { config: { stiffness: 300, damping: 33, rest: 0.0005 }, onUpdate: paint }));
    // A far jump (Today from months ago) slides in from the week next door instead of racing through all of them.
    if (Math.abs(week - s.value) > 1.6) s.jump(week - Math.sign(week - s.value));
    if (s.value !== week || s.running) s.set(week);
    else paint(week);
  }, [week, base]);
  useEffect(
    () => () => {
      spring.current?.stop();
      spring.current = null;
    },
    [],
  );

  const goWeek = (to: number) => {
    const next = Math.min(lastWeek, Math.max(firstWeek, to));
    if (week === null || next === week) return false;
    setView({ week: next, chosen, start: weekStartsOn });
    return true;
  };
  const choose = (day: string) => {
    if (!open(day)) return;
    if (value === undefined) setOwn(day);
    if (day !== chosen) onValueChange?.(day);
    const w = weekOf(day, weekStartsOn);
    if (w !== week) setView({ week: w, chosen: value === undefined ? day : chosen, start: weekStartsOn });
  };

  /* ── Keyboard ── */
  const wantFocus = useRef<string | null>(null);
  useEffect(() => {
    if (!wantFocus.current) return;
    const el = track.current?.querySelector<HTMLElement>(`[data-day="${wantFocus.current}"]`);
    wantFocus.current = null;
    el?.focus({ preventScroll: true });
  });
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const day = (e.target as HTMLElement).dataset.day;
    if (!day || e.altKey || e.ctrlKey || e.metaKey) return;
    const side = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const days = daysOf(weekOf(day, weekStartsOn), weekStartsOn);
    const n = dayNumber(day);
    const to: Record<string, string | undefined> = {
      ArrowRight: dayKey(n + side),
      ArrowLeft: dayKey(n - side),
      ArrowDown: dayKey(n + 1),
      ArrowUp: dayKey(n - 1),
      PageDown: dayKey(n + 7),
      PageUp: dayKey(n - 7),
      Home: days[0],
      End: days[6],
    };
    let next = to[e.key];
    if (!next) return;
    e.preventDefault();
    if (min && next < min) next = min;
    if (last && next > last) next = last;
    if (next === day) return;
    wantFocus.current = next;
    choose(next);
  };

  /* ── Swipe ── */
  const drag = useRef<{ id: number; x: number; from: number; side: 1 | -1; width: number; moving: boolean; samples: { x: number; t: number }[] } | null>(null);
  const swiped = useRef(false);
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swiped.current = false;
    if (e.button !== 0 || !e.isPrimary || week === null || !box.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, from: week, side: getComputedStyle(box.current).direction === "rtl" ? -1 : 1, width: box.current.getBoundingClientRect().width || 1, moving: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moving) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moving = true;
      // Start from where the rail is drawn, so a swipe that catches it mid-glide does not jump.
      d.from = spring.current?.value ?? d.from;
      d.x = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
    const raw = d.from - (d.side * (e.clientX - d.x)) / d.width;
    const held = Math.min(lastWeek, Math.max(firstWeek, raw));
    spring.current?.jump(held + (raw === held ? 0 : rubberBand((raw - held) * d.width, 56) / d.width));
  };
  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moving || week === null || !spring.current) return;
    // Swallows the click that ends the swipe, and only that one.
    swiped.current = true;
    setTimeout(() => (swiped.current = false), 0);
    const v = releaseVelocity(d.samples, e.timeStamp);
    const offset = -(spring.current.value - week) * d.width;
    const dir = e.type === "pointercancel" ? 0 : decideRelease({ offset, velocity: d.side * v, size: d.width, threshold: 0.3 });
    const to = Math.min(lastWeek, Math.max(firstWeek, week - dir));
    spring.current.set(to, { velocity: (-d.side * v * 1000) / d.width });
    goWeek(to);
  };

  const shown = week === null ? [] : daysOf(week, weekStartsOn);
  const tabStop = chosen && shown.includes(chosen) ? chosen : (shown.find((d) => open(d) && (!today || d >= today)) ?? [...shown].reverse().find(open) ?? null);
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", calendar: "gregory", timeZone: "UTC" });
  const figure = new Intl.NumberFormat(locale, { useGrouping: false });
  const narrow = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const short = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const date = (day: string) => new Date(`${day}T00:00:00Z`);
  const atToday = !today || !open(today) || (chosen === today && week === weekOf(today, weekStartsOn));
  const quiet = "aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground aria-disabled:active:scale-100";

  return (
    <div className={cn("@container w-full", className)}>
      <MotionStyle />
      <div className="flex items-center gap-1 ps-2">
        <p id={`${uid}-month`} aria-live="polite" className="me-auto min-w-0 truncate text-[13.5px] font-medium">
          {ready ? <SwapText value={week}>{monthLabel(shown, locale)}</SwapText> : "\u00a0"}
        </p>
        <Button variant="ghost" size="sm" aria-disabled={atToday || undefined} className={quiet} onClick={() => today && choose(today)}>
          {todayLabel}
        </Button>
        <Button variant="ghost" size="sm" icon={<Arrow back />} aria-label={previousLabel} aria-disabled={!ready || week! <= firstWeek || undefined} className={quiet} onClick={() => week !== null && goWeek(week - 1)} />
        <Button variant="ghost" size="sm" icon={<Arrow />} aria-label={nextLabel} aria-disabled={!ready || week! >= lastWeek || undefined} className={quiet} onClick={() => week !== null && goWeek(week + 1)} />
      </div>
      <div
        ref={box}
        role="radiogroup"
        aria-label={label}
        aria-describedby={`${uid}-month`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={(e) => {
          if (!swiped.current) return;
          swiped.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="mt-1 h-[92px] touch-pan-y overflow-clip select-none"
      >
        <div ref={track} className="relative h-full will-change-transform">
          {week === null
            ? null
            : [-2, -1, 0, 1, 2].map((d) => {
                const w = week + d;
                const days = daysOf(w, weekStartsOn);
                const at = days.indexOf(chosen ?? "");
                return (
                  <div key={w} inert={d !== 0 || undefined} aria-hidden={d !== 0 || undefined} className="absolute inset-y-0 grid w-full grid-cols-7 py-1" style={{ insetInlineStart: `${(w - base) * 100}%` }}>
                    {at >= 0 ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1 start-0 w-[calc(100%/7)] translate-x-[calc(var(--su-at)*100%)] px-0.5 transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none rtl:translate-x-[calc(var(--su-at)*-100%)]"
                        style={{ "--su-at": at } as CSSProperties}
                      >
                        <span className="block size-full rounded-xl bg-muted" />
                      </span>
                    ) : null}
                    {days.map((day) => {
                      const s = share(progress[day]);
                      const can = open(day);
                      const isToday = day === today;
                      return (
                        <button
                          key={day}
                          type="button"
                          role="radio"
                          data-day={day}
                          aria-checked={day === chosen}
                          aria-current={isToday ? "date" : undefined}
                          aria-disabled={!can || undefined}
                          aria-label={`${long.format(date(day))}, ${describe ? describe(s, day) : `${Math.round(s * 100)}% done`}`}
                          tabIndex={d === 0 && day === tabStop ? 0 : -1}
                          onClick={() => choose(day)}
                          className={cn("relative mx-0.5 flex cursor-pointer flex-col items-center gap-1.5 rounded-xl pt-2 focus-visible:-outline-offset-2!", focusRing, !can && "cursor-default")}
                        >
                          <span aria-hidden="true" className={cn("text-[11.5px] leading-4", isToday ? "font-semibold text-foreground" : "text-muted-foreground")}>
                            <span className="@sm:hidden">{narrow.format(date(day))}</span>
                            <span className="hidden @sm:inline">{short.format(date(day))}</span>
                          </span>
                          <span aria-hidden="true" className="relative grid size-9 place-items-center">
                            <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" fill="none" strokeWidth="2.5">
                              <circle cx="18" cy="18" r="16" stroke="currentColor" className={can ? "text-foreground/12" : "text-foreground/8"} strokeDasharray={can ? undefined : "1.5 3"} />
                              <circle
                                cx="18"
                                cy="18"
                                r="16"
                                stroke="var(--su-accent, var(--primary))"
                                strokeLinecap="round"
                                strokeDasharray={RING}
                                strokeDashoffset={RING * (1 - s)}
                                className={cn("transition-[stroke-dashoffset,opacity] duration-(--su-dur-celebrate) ease-(--su-ease-out) motion-reduce:transition-none", s === 0 && "opacity-0")}
                              />
                            </svg>
                            <span className={cn("absolute inset-[5px] rounded-full bg-[color:var(--su-accent,var(--primary))] transition-opacity duration-(--su-dur-slow) motion-reduce:transition-none", s >= 1 ? "opacity-15" : "opacity-0")} />
                            <span className={cn("relative text-[13px] tabular-nums", can ? "font-medium text-foreground" : "text-muted-foreground")}>{figure.format(Number(day.slice(8)))}</span>
                          </span>
                          {isToday ? <span aria-hidden="true" className="absolute bottom-1 size-1 rounded-full bg-[color:var(--su-accent,var(--primary))]" /> : null}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
}

export default WeekRail;
