"use client";
/** @registry name="weekly-hours" type="ui" title="Weekly Hours" description="Opening or working hours for each day of the week: open or closed per day, one or more time ranges with split shifts, ranges that run past midnight (18:00–02:00, marked next day), overlap and zero-length checks, copy a day's hours to every other open day with Undo, and the week read back in one line with the weekly total (\"Mon–Fri 09:00–17:00 · Sat 10:00–14:00 · Sun closed · 49 h\")." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/weekly-hours.tsx @e12e427. */

/**
 * WeeklyHours: one row per day. The switch opens or closes the day (with your default hours), each range is two kit time
 * fields, + adds a split shift after the latest one, and the copy button puts this day's hours on every other open day.
 * Problems show under the range they are about: a missing time, a range of no length, two ranges that overlap, or a late
 * range that runs into the next day's first hours.
 *
 * Changes from the source: the kit Switch, TimePicker and buttons; overnight ranges instead of "end must be after start";
 * the spill check across midnight (Sunday into Monday too); the one-line readback and weekly total; Undo for a copy;
 * focus hand-offs when a range is removed (to the range before it, or the day's add button) and to the new range's start
 * field when one is added; + stays focusable (aria-disabled) when nothing more fits; FormField wiring on the group.
 */

import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Switch } from "../switch";
import { TimePicker } from "../time-picker/time-picker";
import { addRange, copyDay, dayRanges, nextRange, overnight, rangeProblems, removeRange, setDayOpen, summarize, updateRange, weeklyMinutes, WEEKDAY_NAMES, WEEKDAYS, type RangeProblem, type TimeRange, type Weekday, type WeeklyHoursRange } from "./weekly-hours-utils";

export { addRange, clockLabel, copyDay, dayRanges, fromMinutes, nextRange, overnight, rangeLength, rangeProblems, removeRange, setDayOpen, summarize, toMinutes, updateRange, weeklyMinutes, WEEKDAY_NAMES, WEEKDAY_SHORT, WEEKDAYS, type RangeProblem, type TimeRange, type Weekday, type WeeklyHoursRange } from "./weekly-hours-utils";

/** Every visible and spoken string. `{day}`, `{n}`, `{count}`, `{hours}` are filled in. */
export const WEEKLY_HOURS_MESSAGES = {
  groupLabel: "Weekly hours",
  closed: "Closed",
  start: "{day} opens",
  end: "{day} closes",
  startN: "{day} range {n} opens",
  endN: "{day} range {n} closes",
  remove: "Remove {day} range {n}",
  add: "Add hours on {day}",
  noRoom: "No room for more hours on {day}",
  copy: "Copy {day}'s hours to every other open day",
  copied: "Copied {day}'s hours to {count}.",
  undo: "Undo",
  nextDay: "next day",
  total: "{hours} a week",
  closedWord: "closed",
  incomplete: "Enter both times.",
  empty: "Opening and closing at the same time leaves no hours.",
  overlap: "Overlaps another range on this day.",
  spill: "Runs past midnight into the next day's first hours.",
};
export type WeeklyHoursMessages = typeof WEEKLY_HOURS_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const EMPTY: WeeklyHoursRange[] = [];
const NINE_TO_FIVE: TimeRange = { start: "09:00", end: "17:00" };

export interface WeeklyHoursProps {
  value?: WeeklyHoursRange[];
  defaultValue?: WeeklyHoursRange[];
  onValueChange?: (value: WeeklyHoursRange[]) => void;
  /** Days shown, in order. Default Monday to Sunday. */
  weekdays?: readonly Weekday[];
  /** Hours a day gets when it is opened. Default 09:00–17:00. */
  defaultRange?: TimeRange;
  hourCycle?: 12 | 24;
  /** Minutes the time fields step by. Default 15. */
  minuteStep?: number;
  /** The one-line readback with the weekly total. Default true. */
  summary?: boolean;
  disabled?: boolean;
  /** Id of the group, for FormField; its label is joined through aria-labelledby. */
  id?: string;
  className?: string;
  messages?: Partial<WeeklyHoursMessages>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

export function WeeklyHours({ value, defaultValue = EMPTY, onValueChange, weekdays = WEEKDAYS, defaultRange = NINE_TO_FIVE, hourCycle = 24, minuteStep = 15, summary = true, disabled = false, id, className, messages, "aria-label": ariaLabel, "aria-labelledby": labelledByProp, "aria-describedby": describedBy, "aria-invalid": ariaInvalid }: WeeklyHoursProps) {
  const t = { ...WEEKLY_HOURS_MESSAGES, ...messages };
  const [inner, setInner] = useState(defaultValue);
  const [undo, setUndo] = useState<{ before: WeeklyHoursRange[]; after: WeeklyHoursRange[]; text: string; day: Weekday } | null>(null);
  const [spoken, setSpoken] = useState("");
  const ranges = value ?? inner;
  const auto = useId();
  const base = id ?? auto;
  const problems = rangeProblems(ranges, weekdays);
  // FormField names the group through its label's id, when that label exists.
  const [labelledBy, setLabelledBy] = useState<string | undefined>(labelledByProp);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the label is found in the DOM after mount
    setLabelledBy(labelledByProp ?? (id && document.getElementById(`${id}-label`) ? `${id}-label` : undefined));
  }, [labelledByProp, id]);
  const totalHours = weeklyMinutes(ranges, weekdays) / 60;

  const set = (next: WeeklyHoursRange[]) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  /** Focus a control after React has rendered the change. */
  const focusSoon = (selector: string) => window.requestAnimationFrame(() => document.querySelector<HTMLElement>(selector)?.focus());
  const sel = (key: string) => `[data-wh="${base}:${key}"]`;
  const problemText: Record<RangeProblem, string> = { incomplete: t.incomplete, empty: t.empty, overlap: t.overlap, spill: t.spill };
  const hours = Number.isInteger(totalHours) ? `${totalHours} h` : `${totalHours.toFixed(1).replace(/\.0$/, "")} h`;

  return (
    <div className={cn("grid w-full max-w-2xl min-w-0 gap-3 text-[13.5px]", className)}>
      <div
        id={id}
        role="group"
        data-slot="weekly-hours"
        aria-label={labelledBy ? undefined : (ariaLabel ?? t.groupLabel)}
        aria-labelledby={labelledBy}
        aria-describedby={cn(summary && `${base}-summary`, describedBy) || undefined}
        aria-invalid={ariaInvalid === true || ariaInvalid === "true" || undefined}
        className="grid divide-y divide-border rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
      >
        {weekdays.map((day) => {
          const name = WEEKDAY_NAMES[day];
          const list = dayRanges(ranges, day);
          const open = list.length > 0;
          const room = nextRange(list, defaultRange) !== null;
          const others = weekdays.filter((d) => d !== day && dayRanges(ranges, d).length > 0);
          return (
            <div key={day} data-open={open || undefined} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]">
              <Switch
                checked={open}
                disabled={disabled}
                onCheckedChange={(on: boolean) => {
                  setUndo(null);
                  set(setDayOpen(ranges, day, on, defaultRange));
                }}
                label={<span className="font-medium">{name}</span>}
                className="h-8 pointer-coarse:h-10"
              />
              <div className="col-span-2 row-start-2 grid min-w-0 gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                {open ? (
                  list.map((r, i) => {
                    const problem = problems.get(`${day}:${i}`);
                    const errId = `${base}-${day}-${i}-err`;
                    const many = list.length > 1;
                    return (
                      <div key={i} className="grid gap-1">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          {/* Clock times read left to right in every script; without this an RTL page shows 14:30 as 30:14. */}
                          <span data-wh={`${base}:${day}:${i}:start`} dir="ltr" className="contents">
                            <TimePicker
                              value={r.start}
                              onValueChange={(start) => set(updateRange(ranges, day, i, { start }))}
                              hourCycle={hourCycle}
                              minuteStep={minuteStep}
                              footer={false}
                              size="sm"
                              className={hourCycle === 12 ? "w-34 flex-none" : "w-26 flex-none"}
                              disabled={disabled}
                              invalid={!!problem}
                              aria-label={fill(many ? t.startN : t.start, { day: name, n: i + 1 })}
                              aria-describedby={problem ? errId : undefined}
                            />
                          </span>
                          <span aria-hidden="true" className="text-muted-foreground">
                            –
                          </span>
                          <span dir="ltr" className="contents">
                            <TimePicker
                              value={r.end}
                              onValueChange={(end) => set(updateRange(ranges, day, i, { end }))}
                              hourCycle={hourCycle}
                              minuteStep={minuteStep}
                              footer={false}
                              size="sm"
                              className={hourCycle === 12 ? "w-34 flex-none" : "w-26 flex-none"}
                              disabled={disabled}
                              invalid={!!problem}
                              aria-label={fill(many ? t.endN : t.end, { day: name, n: i + 1 })}
                              aria-describedby={problem ? errId : undefined}
                            />
                          </span>
                          {overnight(r) && <span className="rounded-[6px] bg-muted px-1.5 py-0.5 text-[11.5px] text-muted-foreground">{t.nextDay}</span>}
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={disabled}
                            aria-label={fill(t.remove, { day: name, n: i + 1 })}
                            icon={
                              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                              </svg>
                            }
                            onClick={() => {
                              setUndo(null);
                              set(removeRange(ranges, day, i));
                              // The button goes with its range: focus the range before it, or the day's add button.
                              focusSoon(i > 0 ? `${sel(`${day}:${i - 1}:start`)} [role=spinbutton], ${sel(`${day}:${i - 1}:start`)} input` : sel(`${day}:add`));
                            }}
                          />
                        </div>
                        {problem && (
                          <p id={errId} className="text-[12px] text-red-700 dark:text-red-300">
                            {problemText[problem]}
                          </p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="flex h-8 items-center text-muted-foreground pointer-coarse:h-10">{t.closed}</p>
                )}
              </div>
              <div className="col-start-2 row-start-1 flex justify-end gap-0.5 sm:col-start-3">
                <Button
                  data-wh={`${base}:${day}:add`}
                  variant="ghost"
                  size="sm"
                  aria-label={room ? fill(t.add, { day: name }) : fill(t.noRoom, { day: name })}
                  title={room ? fill(t.add, { day: name }) : fill(t.noRoom, { day: name })}
                  aria-disabled={disabled || !room || undefined}
                  disabled={disabled}
                  className={cn(!room && "opacity-45")}
                  icon={
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="M8 3.5v9M3.5 8h9" />
                    </svg>
                  }
                  onClick={() => {
                    if (!room) return;
                    setUndo(null);
                    const index = list.length;
                    set(addRange(ranges, day, defaultRange));
                    focusSoon(`${sel(`${day}:${index}:start`)} [role=spinbutton], ${sel(`${day}:${index}:start`)} input`);
                  }}
                />
                <Button
                  data-wh={`${base}:${day}:copy`}
                  variant="ghost"
                  size="sm"
                  aria-label={fill(t.copy, { day: name })}
                  title={fill(t.copy, { day: name })}
                  aria-disabled={disabled || !open || !others.length || undefined}
                  disabled={disabled}
                  className={cn((!open || !others.length) && "opacity-45")}
                  icon={
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                      <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.75" />
                      <path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
                    </svg>
                  }
                  onClick={() => {
                    if (!open || !others.length) return;
                    const after = copyDay(ranges, day, others);
                    const text = fill(t.copied, { day: name, count: `${others.length} ${others.length === 1 ? "day" : "days"}` });
                    setUndo({ before: ranges, after, text, day });
                    setSpoken(text);
                    set(after);
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {(summary || undo) && (
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1 text-[12.5px]">
          {summary && (
            <p id={`${base}-summary`} className="min-w-0 flex-1 text-muted-foreground">
              {summarize(ranges, weekdays, hourCycle, { closed: t.closedWord, nextDay: t.nextDay })}
              <span className="text-foreground"> · {fill(t.total, { hours })}</span>
            </p>
          )}
          {undo && undo.after === ranges && (
            <span className="flex items-baseline gap-2">
              <span className="text-foreground">{undo.text}</span>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => {
                  set(undo.before);
                  setUndo(null);
                  setSpoken("");
                  // Undo goes away: focus returns to the copy button it came from.
                  focusSoon(sel(`${undo.day}:copy`));
                }}
              >
                {t.undo}
              </Button>
            </span>
          )}
        </div>
      )}
      <span role="status" className="sr-only">
        {spoken}
      </span>
    </div>
  );
}
