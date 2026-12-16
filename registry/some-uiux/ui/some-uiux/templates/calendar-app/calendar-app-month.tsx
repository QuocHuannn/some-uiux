"use client";
/** @registry part-of="template-calendar-app" */
/**
 * The Month view of CalendarAppTemplate: a grid of days with event chips and "N more", one tab stop that arrow keys
 * move (Page Up / Page Down turn the month, T goes to today), and a docked panel for the picked day: how full it is,
 * its schedule with the open stretches between meetings, which you can hold for focus, and any event's details.
 */
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import type { CalendarSource, CalendarView } from "@/components/ui/some-uiux/event-calendar/event-calendar";
import { addDays, dayKey, dayStart, monthWeeks, sameDay, ymdOf, type Ymd } from "@/components/ui/some-uiux/event-calendar/event-calendar-utils";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { AppEvent, Rsvp } from "./calendar-app-data";
import { EventDetail, ICON, dayWords, glyph, lengthWords, timeOf, whenWords } from "./calendar-app-parts";

const MIN = 60_000;
/** The working day the panel looks for open time in. */
const WORK_FROM = 8;
const WORK_TO = 18;
/** Shortest open stretch worth offering, and the longest focus block one press holds. */
const MIN_GAP = 30;
const MAX_HOLD = 120;

const fmtCache = new Map<string, Intl.DateTimeFormat>();
const fmt = (key: string, tz: string, o: Intl.DateTimeFormatOptions) => {
  let f = fmtCache.get(`${key}|${tz}`);
  if (!f) fmtCache.set(`${key}|${tz}`, (f = new Intl.DateTimeFormat("en-US", { timeZone: tz, ...o })));
  return f;
};
const noon = (tz: string, d: Ymd) => new Date(dayStart(tz, d).getTime() + 12 * 60 * MIN);

export interface MonthViewProps {
  events: AppEvent[];
  calendars: CalendarSource[];
  timeZone: string;
  now: Date;
  date: Date;
  onDateChange: (date: Date) => void;
  onViewChange: (view: CalendarView) => void;
  /** The event open in the day panel, by id. */
  openId: string | null;
  onOpenChange: (id: string | null) => void;
  onAnswer: (event: AppEvent, rsvp: Exclude<Rsvp, "pending">) => void;
  onDelete: (event: AppEvent) => void;
  onHold: (start: Date, end: Date) => string;
  /** Narrow: dots instead of chips, the panel under the month. */
  narrow: boolean;
  /** Id for the open event's heading, so the app can send focus to it. */
  detailId: string;
}

export function MonthView({ events, calendars, timeZone: tz, now, date, onDateChange, onViewChange, openId, onOpenChange, onAnswer, onDelete, onHold, narrow, detailId }: MonthViewProps) {
  const sel = ymdOf(date, tz);
  const today = ymdOf(now, tz);
  const weeks = monthWeeks(sel, 1);
  const grid = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const helpId = useId();
  /** Where focus goes after the next render: a day button, an event row, the detail heading. */
  const pending = useRef<string | null>(null);
  const [said, setSaid] = useState("");

  const colorOf = (e: AppEvent) => calendars.find((c) => c.id === e.calendarId)?.color ?? "var(--muted-foreground)";
  const dayEvents = (d: Ymd) => {
    const from = dayStart(tz, d).getTime();
    const to = dayStart(tz, addDays(d, 1)).getTime();
    return events.filter((e) => e.start.getTime() < to && e.end.getTime() > from).sort((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.getTime() - b.start.getTime());
  };

  useLayoutEffect(() => {
    const target = pending.current;
    if (!target) return;
    pending.current = null;
    if (target === "detail") return document.getElementById(detailId)?.focus();
    const root = target.startsWith("day:") ? grid.current : panel.current;
    root?.querySelector<HTMLElement>(`[data-focus="${target}"]`)?.focus();
  });

  const go = (d: Ymd, focus: boolean) => {
    if (focus) pending.current = `day:${dayKey(d)}`;
    onOpenChange(null);
    onDateChange(noon(tz, d));
  };

  const monthTitle = fmt("m", tz, { month: "long", year: "numeric" }).format(date);
  const shiftMonth = (n: number, focus = false) => {
    const target = { y: sel.y, m: sel.m + n, d: 1 };
    const norm = ymdOf(noon(tz, target), tz);
    const last = ymdOf(noon(tz, addDays({ y: norm.y, m: norm.m + 1, d: 1 }, -1)), tz);
    go({ ...norm, d: Math.min(sel.d, last.d) }, focus);
  };

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in step) {
      e.preventDefault();
      go(ymdOf(noon(tz, addDays(sel, step[e.key]!)), tz), true);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const wd = (new Date(Date.UTC(sel.y, sel.m - 1, sel.d)).getUTCDay() + 6) % 7;
      go(ymdOf(noon(tz, addDays(sel, e.key === "Home" ? -wd : 6 - wd)), tz), true);
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      shiftMonth(e.key === "PageUp" ? -1 : 1, true);
    } else if (e.key === "t" || e.key === "T") {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      go(today, true);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      // The panel already shows this day: send focus to its first row.
      panel.current?.querySelector<HTMLElement>("[data-focus^='ev:'], [data-focus^='gap:'], [data-focus='plan']")?.focus();
    }
  };

  const openEvent = (ev: AppEvent, d: Ymd, focus: boolean) => {
    if (!sameDay(d, sel)) onDateChange(noon(tz, d));
    if (focus) pending.current = "detail";
    onOpenChange(ev.id);
  };

  const dayList = dayEvents(sel);
  const timed = dayList.filter((e) => !e.allDay);
  const allDay = dayList.filter((e) => e.allDay);
  const open = openId ? events.find((e) => e.id === openId) : undefined;

  // Open stretches inside the working day, between your own timed events, from the next quarter hour on. Hours are
  // read on the app's clock, so a day that changes to or from daylight saving time still works 8 to 6.
  const ds = dayStart(tz, sel).getTime();
  const de = dayStart(tz, addDays(sel, 1)).getTime();
  const hourOf = (h: number) => zonedInstant(tz, sel.y, sel.m, sel.d, h).getTime();
  const soon = Math.ceil(now.getTime() / (15 * MIN)) * 15 * MIN;
  const gaps: { start: number; end: number }[] = [];
  {
    let cursor = hourOf(WORK_FROM);
    const stop = hourOf(WORK_TO);
    const add = (from: number, to: number) => {
      const start = Math.max(from, soon);
      if (to - start >= MIN_GAP * MIN) gaps.push({ start, end: to });
    };
    const busy = timed.filter((e) => !e.owner && e.rsvp !== "no").sort((a, b) => a.start.getTime() - b.start.getTime());
    for (const e of busy) {
      if (cursor < stop) add(cursor, Math.min(e.start.getTime(), stop));
      cursor = Math.max(cursor, e.end.getTime());
    }
    if (cursor < stop) add(cursor, stop);
  }
  // Booked time is the union of your timed events inside the day, so two that overlap count once.
  let booked = 0;
  {
    let reached = -Infinity;
    const spans = timed
      .filter((e) => !e.owner)
      .map((e) => [Math.max(e.start.getTime(), ds), Math.min(e.end.getTime(), de)] as const)
      .filter(([a, b]) => b > a)
      .sort((x, y) => x[0] - y[0]);
    for (const [a, b] of spans) {
      if (b <= reached) continue;
      booked += b - Math.max(a, reached);
      reached = b;
    }
  }

  // Rows of the schedule: events and open stretches in time order.
  const rows: ({ type: "ev"; ev: AppEvent; at: number } | { type: "gap"; start: number; end: number; at: number })[] = [
    ...timed.map((ev) => ({ type: "ev" as const, ev, at: ev.start.getTime() })),
    ...gaps.map((g) => ({ type: "gap" as const, ...g, at: g.start })),
  ].sort((a, b) => a.at - b.at || (a.type === "gap" ? 1 : -1));

  const hold = (g: { start: number; end: number }) => {
    const end = Math.min(g.end, g.start + MAX_HOLD * MIN);
    const id = onHold(new Date(g.start), new Date(end));
    pending.current = `ev:${id}`;
    setSaid(`Held ${timeOf(new Date(g.start), tz)} to ${timeOf(new Date(end), tz)} for focus.`);
  };

  const weekdays = weeks[0]!.map((d) => fmt("w", tz, { weekday: "short" }).format(noon(tz, d)));
  const strip = { from: hourOf(7), to: hourOf(21) };

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", !narrow && "@min-[1040px]:flex-row")}>
      <section aria-label="Month" className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)} className={cn("grid size-8 cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
              {glyph(ICON.back)}
            </button>
            <button type="button" onClick={() => go(today, false)} className={cn("grid h-8 cursor-pointer place-items-center rounded-[8px] px-2.5 text-[13px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
              Today
            </button>
            <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)} className={cn("grid size-8 cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
              <span className="rotate-180">{glyph(ICON.back)}</span>
            </button>
          </div>
          <h2 aria-live="polite" className="min-w-0 flex-1 truncate text-[15px] font-semibold tracking-tight">
            {monthTitle}
          </h2>
          <div role="group" aria-label="View" className="flex rounded-[9px] bg-muted p-0.5">
            {(["day", "week", "month", "agenda"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={v === "month"}
                onClick={() => v !== "month" && onViewChange(v)}
                className={cn(
                  "h-7 cursor-pointer rounded-[7px] px-2.5 text-[12.5px] font-medium capitalize transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                  v === "month" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  focusRing,
                )}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <div ref={grid} role="grid" aria-label={monthTitle} aria-describedby={helpId} onKeyDown={onGridKey}>
            <div role="row" className="grid grid-cols-7 border-b border-border">
              {weekdays.map((w) => (
                <div key={w} role="columnheader" className="py-1.5 text-center text-[11.5px] font-medium text-muted-foreground">
                  {narrow ? w.slice(0, 1) : w}
                </div>
              ))}
            </div>
            {weeks.map((week, wi) => (
              <div key={wi} role="row" className="grid grid-cols-7">
                {week.map((d) => {
                  const evs = dayEvents(d);
                  const inMonth = d.m === sel.m;
                  const isSel = sameDay(d, sel);
                  const isToday = sameDay(d, today);
                  const limit = evs.length > 3 ? 2 : 3;
                  const key = dayKey(d);
                  return (
                    <div key={key} role="gridcell" aria-selected={isSel} className={cn("relative flex min-w-0 flex-col gap-0.5 border-t border-l border-border p-1 first:border-l-0", narrow ? "min-h-[56px]" : "min-h-[104px]", !inMonth && "bg-muted/30", isSel && "bg-primary/[0.06]")}>
                      <button
                        type="button"
                        data-focus={`day:${key}`}
                        tabIndex={isSel ? 0 : -1}
                        aria-label={`${dayWords(noon(tz, d), tz)}${isToday ? ", today" : ""}, ${evs.length === 0 ? "no events" : evs.length === 1 ? "1 event" : `${evs.length} events`}`}
                        onClick={() => go(d, true)}
                        className={cn("absolute inset-0 cursor-pointer rounded-none outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid", isSel && "shadow-[inset_0_0_0_1.5px_var(--primary)]")}
                      />
                      <span aria-hidden="true" className={cn("pointer-events-none relative grid size-6 place-items-center self-start rounded-full text-[12.5px] font-medium tabular-nums", narrow && "self-center", isToday ? "bg-primary text-primary-foreground" : inMonth ? "text-foreground" : "text-muted-foreground")}>
                        {d.d}
                      </span>
                      {narrow ? (
                        <span aria-hidden="true" className="pointer-events-none relative flex flex-wrap justify-center gap-0.5">
                          {evs.slice(0, 4).map((ev) => (
                            <span key={ev.id} className="size-1.5 rounded-full" style={{ background: colorOf(ev) }} />
                          ))}
                        </span>
                      ) : (
                        <>
                          {evs.slice(0, limit).map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              tabIndex={-1}
                              aria-label={`${ev.title}, ${whenWords(ev, tz)}`}
                              onClick={() => openEvent(ev, d, false)}
                              className={cn("relative flex min-w-0 cursor-pointer items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-left text-[11.5px] font-medium", ev.tentative && "border border-dashed", ev.rsvp === "no" && "line-through opacity-60")}
                              style={{ background: `color-mix(in srgb, ${colorOf(ev)} ${ev.tentative ? 6 : 16}%, var(--background))`, borderColor: ev.tentative ? colorOf(ev) : undefined }}
                            >
                              <span className="min-w-0 flex-1 truncate">{ev.title}</span>
                              {!ev.allDay && <span className="flex-none text-[11px] font-normal tabular-nums text-muted-foreground max-[1279px]:hidden">{timeOf(ev.start, tz).replace(":00", "").replace(/\s/g, "").toLowerCase()}</span>}
                            </button>
                          ))}
                          {evs.length > limit && (
                            <button type="button" tabIndex={-1} onClick={() => go(d, false)} className="relative cursor-pointer self-start rounded px-1.5 text-[11.5px] text-muted-foreground hover:text-foreground">
                              {evs.length - limit} more
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <p id={helpId} className="sr-only">
          Arrow keys move between days, Page Up and Page Down change the month, T goes to today. Enter moves into the day&apos;s schedule.
        </p>
      </section>

      <aside
        ref={panel}
        aria-label={dayWords(date, tz)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !open) return;
          e.preventDefault();
          pending.current = `ev:${open.id}`;
          onOpenChange(null);
        }}
        className={cn("flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-4", !narrow && "@min-[1040px]:w-[320px] @min-[1040px]:flex-none @min-[1040px]:self-start")}>
        {open ? (
          <EventDetail
            event={open}
            events={events}
            calendars={calendars}
            timeZone={tz}
            onAnswer={(ev, r) => {
              // Not going takes it off the month: focus goes back to its day.
              if (r === "no") pending.current = `day:${dayKey(sel)}`;
              onAnswer(ev, r);
            }}
            onDelete={(ev) => {
              pending.current = "plan";
              onDelete(ev);
            }}
            headingId={detailId}
            dismiss={{
              label: "Back to the day",
              icon: "back",
              onClick: () => {
                pending.current = `ev:${open.id}`;
                onOpenChange(null);
              },
            }}
          />
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold">{dayWords(date, tz)}</h2>
                {sameDay(sel, today) && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11.5px] font-medium text-primary">Today</span>}
              </div>
              <p className="text-[12.5px] text-muted-foreground tabular-nums">
                {dayList.length === 0 ? "Nothing planned" : `${dayList.length === 1 ? "1 event" : `${dayList.length} events`}${booked > 0 ? `, ${lengthWords(booked)} in meetings and blocks` : ""}`}
              </p>
            </div>
            <div aria-hidden="true" className="flex flex-col gap-1">
              <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                {timed
                  .filter((e) => !e.owner)
                  .map((e) => {
                    const a = Math.max(0, (e.start.getTime() - strip.from) / (strip.to - strip.from));
                    const b = Math.min(1, (e.end.getTime() - strip.from) / (strip.to - strip.from));
                    return b > a ? <span key={e.id} className="absolute inset-y-0" style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%`, background: colorOf(e), opacity: e.tentative ? 0.45 : 1 }} /> : null;
                  })}
              </div>
              <div className="flex justify-between text-[10.5px] text-muted-foreground tabular-nums">
                <span>7 AM</span>
                <span>2 PM</span>
                <span>9 PM</span>
              </div>
            </div>
            {allDay.length > 0 && (
              <ul className="flex flex-col gap-1">
                {allDay.map((ev) => (
                  <li key={ev.id}>
                    <button type="button" data-focus={`ev:${ev.id}`} onClick={() => openEvent(ev, sel, true)} className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] font-medium", focusRing)} style={{ background: `color-mix(in srgb, ${colorOf(ev)} 14%, var(--background))` }}>
                      <span className="min-w-0 flex-1 truncate">{ev.title}</span>
                      <span className="flex-none text-[12px] font-normal text-muted-foreground">All day</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {rows.length > 0 && (
              <ul className="flex flex-col">
                {rows.map((r) =>
                  r.type === "ev" ? (
                    <li key={r.ev.id}>
                      <button type="button" data-focus={`ev:${r.ev.id}`} onClick={() => openEvent(r.ev, sel, true)} className={cn("flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-muted/60", r.ev.end <= now && "opacity-60", focusRing)}>
                        <span aria-hidden="true" className={cn("mt-1 h-8 w-1 flex-none rounded-full", r.ev.tentative && "bg-transparent outline-1 outline-dashed")} style={{ background: r.ev.tentative ? undefined : colorOf(r.ev), outlineColor: colorOf(r.ev) }} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[13px] font-medium">{r.ev.title}</span>
                          <span className="flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted-foreground tabular-nums">
                            {whenWords(r.ev, tz)}
                            {r.ev.owner && <span>· {calendars.find((c) => c.id === r.ev.calendarId)?.name}</span>}
                            {r.ev.rsvp === "pending" && <span>· not answered</span>}
                            {r.ev.call && <span className="flex items-center gap-1">· {glyph(ICON.video, "size-3")} call</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  ) : (
                    <li key={`gap-${r.start}`} className="my-1 flex items-center gap-2 rounded-lg border border-dashed border-border py-1.5 pr-1.5 pl-3">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[12.5px] font-medium tabular-nums">{lengthWords(r.end - r.start)} open</span>
                        <span className="text-[12px] text-muted-foreground tabular-nums">
                          {timeOf(new Date(r.start), tz)} to {timeOf(new Date(r.end), tz)}
                        </span>
                      </span>
                      <Button size="xs" variant="secondary" icon={glyph(ICON.focus, "size-3.5")} data-focus={`gap:${r.start}`} onClick={() => hold(r)} aria-label={`Hold for focus, ${timeOf(new Date(r.start), tz)} to ${timeOf(new Date(Math.min(r.end, r.start + MAX_HOLD * MIN)), tz)}`}>
                        Hold for focus
                      </Button>
                    </li>
                  ),
                )}
              </ul>
            )}
            <div className="flex">
              <Button size="sm" variant="ghost" icon={glyph(ICON.plus, "size-3.5")} data-focus="plan" onClick={() => onViewChange("day")}>
                Plan this day
              </Button>
            </div>
          </>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {said}
        </p>
      </aside>
    </div>
  );
}
