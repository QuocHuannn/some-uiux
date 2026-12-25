"use client";
/** @registry name="recurrence-editor" type="ui" title="Recurrence Editor" description="Edit how an event repeats with controls (every N days, weeks, months or years; weekdays; the 3rd Monday, the last weekday or the last day; ends never, on a date or after N times) and read it back as a sentence, an RRULE and the next dates in the event's time zone, with daylight-saving moves, skipped months and skipped dates shown. Paste an RRULE to edit it; mistakes are explained in plain words." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/recurrence-editor.tsx @e12e427: interval and frequency row, weekday toggles, monthly choices from the start date, end modes, summary and preview. Rebuilt on kit fields with a start and zone, text editing of the rule, skip and restore per date, DST and calendar notes, announcements. */

/**
 * RecurrenceEditor: the value is an RRULE ("FREQ=WEEKLY;BYDAY=MO,WE"), the start is a wall time ("2027-01-04T09:00")
 * read in `timeZone`. Occurrences keep that wall time across daylight saving. A time skipped by a spring-forward
 * moves forward by the gap; a repeated time takes its first pass (RFC 5545). Skipped dates (EXDATE) are kept apart as
 * "YYYY-MM-DD" so the rule stays a plain RRULE. A rule the controls cannot show (BYSETPOS on Fridays, several month
 * days) is kept as written, offered as the current choice, and still previewed exactly.
 */

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { DatePicker } from "../date-picker";
import { NumberField } from "../number-field/number-field";
import { SegmentedControl } from "../segmented-control";
import { Select } from "../select";
import { TimePicker } from "../time-picker/time-picker";
import { TimezonePicker, useMinute, usesTwelveHours } from "../timezone-picker/timezone-picker";
import { addDays, dateKey, daysInMonth, deviceTimeZone, isValidTimeZone, parseWall, wallAt, weekdayOf, zonedFormat, type Wall } from "../timezone-picker/zoned-time";
import {
  WEEKDAY_CODES,
  WEEKDAY_LABELS,
  calendarNotes,
  describeRRule,
  expandRRule,
  formatRRule,
  parseRRule,
  positionWord,
  untilForDate,
  untilInstant,
  weekdayCode,
  type ByDay,
  type Frequency,
  type Occurrence,
  type RRule,
} from "./recurrence-utils";

export { calendarNotes, describeRRule, expandRRule, formatRRule, parseRRule, untilForDate } from "./recurrence-utils";
export type { ByDay, Frequency, Occurrence, OccurrenceResult, RRule, RRuleParse, WeekdayCode } from "./recurrence-utils";

export interface RecurrenceChange {
  valid: boolean;
  rule?: RRule;
  /** The sentence, when valid. */
  description?: string;
  /** Why the text is not a usable rule. */
  problem?: string;
}

export interface RecurrenceEditorProps {
  /** RRULE text, with or without "RRULE:". Default "FREQ=WEEKLY". */
  value?: string;
  defaultValue?: string;
  onValueChange?: (rule: string, change: RecurrenceChange) => void;
  /** The first occurrence as a wall time in `timeZone`: "YYYY-MM-DDTHH:mm". Default: the next whole hour today. */
  start?: string;
  defaultStart?: string;
  onStartChange?: (start: string) => void;
  /** Show the start date and time fields. Default true. */
  editStart?: boolean;
  timeZone?: string;
  defaultTimeZone?: string;
  onTimeZoneChange?: (zone: string) => void;
  /** A zone picker beside the start. Default true. */
  zonePicker?: boolean;
  /** Skipped dates, "YYYY-MM-DD". */
  exdates?: string[];
  defaultExdates?: string[];
  onExdatesChange?: (dates: string[]) => void;
  /** How many dates to preview; 0 hides the list. Default 5. */
  preview?: number;
  /** The rule as text, with Edit to type or paste one. Default true. */
  showRule?: boolean;
  hourCycle?: 12 | 24;
  locale?: string;
  /** Announce the summary politely after a change. Default true. */
  announce?: boolean;
  disabled?: boolean;
  /** Id of the group, so FormField's label names it. */
  id?: string;
  /** Submits the rule with a form. */
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const UNIT: Record<Frequency, [string, string]> = { DAILY: ["day", "days"], WEEKLY: ["week", "weeks"], MONTHLY: ["month", "months"], YEARLY: ["year", "years"] };
const pad = (n: number) => String(n).padStart(2, "0");
const toStart = (w: Wall) => `${dateKey(w)}T${pad(w.hour)}:${pad(w.minute)}`;
/** Whether the rule already has the parts a choice would set (only the parts the choice names). */
const sameDays = (patch: DayChoice["patch"], rule: RRule) => (Object.keys(patch) as (keyof DayChoice["patch"])[]).every((k) => JSON.stringify(patch[k]) === JSON.stringify(rule[k]));
const WORKWEEK: ByDay[] = ["MO", "TU", "WE", "TH", "FR"].map((day) => ({ day }) as ByDay);

interface DayChoice {
  key: string;
  label: string;
  /** Monthly choices leave BYMONTH alone, so "only in summer" survives a change of day. */
  patch: Partial<Pick<RRule, "byDay" | "byMonthDay" | "bySetPos" | "byMonth">>;
}

/** Day choices for monthly and yearly rules, from the start date. */
function dayChoices(freq: Frequency, start: Wall): DayChoice[] {
  const code = weekdayCode(weekdayOf(start.year, start.month, start.day));
  const name = WEEKDAY_LABELS[code];
  const nth = Math.ceil(start.day / 7);
  const last = start.day + 7 > daysInMonth(start.year, start.month);
  const month = freq === "YEARLY" ? { byMonth: [start.month] } : {};
  const of = freq === "YEARLY" ? ` of ${dateText(zonedFormat("UTC", { month: "long" }, "en-GB"), Date.UTC(2000, start.month - 1, 1))}` : "";
  const list: DayChoice[] = [];
  if (freq === "MONTHLY") list.push({ key: "day", label: `On day ${start.day}`, patch: { byDay: [], byMonthDay: [start.day], bySetPos: [] } });
  else list.push({ key: "date", label: `On ${start.day}${of.replace(" of", "")}`, patch: { byDay: [], byMonthDay: [], bySetPos: [], byMonth: [] } });
  if (nth <= 4) list.push({ key: "nth", label: `On the ${positionWord(nth)} ${name}${of}`, patch: { byDay: [{ day: code, n: nth }], byMonthDay: [], bySetPos: [], ...month } });
  if (last) list.push({ key: "last", label: `On the last ${name}${of}`, patch: { byDay: [{ day: code, n: -1 }], byMonthDay: [], bySetPos: [], ...month } });
  if (freq === "MONTHLY") {
    list.push({ key: "lastday", label: "On the last day", patch: { byDay: [], byMonthDay: [-1], bySetPos: [] } });
    list.push({ key: "lastweekday", label: "On the last weekday", patch: { byDay: WORKWEEK, byMonthDay: [], bySetPos: [-1] } });
  }
  return list;
}

const I = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const RepeatIcon = () => (
  <svg {...I} className="mt-0.5 size-4 flex-none">
    <path d="M2.75 7.25V6a2.5 2.5 0 0 1 2.5-2.5h7.5M10.75 1.5l2 2-2 2M13.25 8.75V10a2.5 2.5 0 0 1-2.5 2.5h-7.5M5.25 14.5l-2-2 2-2" />
  </svg>
);
const AlertIcon = () => (
  <svg {...I} className="mt-px size-3.5 flex-none">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.75V8.5M8 11v.01" />
  </svg>
);
const InfoIcon = () => (
  <svg {...I} className="mt-px size-3.5 flex-none">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 7.25V11M8 5v.01" />
  </svg>
);
const XIcon = () => (
  <svg {...I} className="size-3">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

const label = "text-[12px] font-medium text-muted-foreground";

export function RecurrenceEditor({
  value: valueProp,
  defaultValue = "FREQ=WEEKLY",
  onValueChange,
  start: startProp,
  defaultStart,
  onStartChange,
  editStart = true,
  timeZone: zoneProp,
  defaultTimeZone,
  onTimeZoneChange,
  zonePicker = true,
  exdates: exProp,
  defaultExdates = [],
  onExdatesChange,
  preview = 5,
  showRule = true,
  hourCycle,
  locale,
  announce = true,
  disabled = false,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledByProp,
  "aria-describedby": describedBy,
}: RecurrenceEditorProps) {
  const base = useId();
  const groupId = id ?? `${base}-group`;
  const now = useMinute();

  /* Rule text */
  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = valueProp ?? ownValue;
  const parsed = useMemo(() => parseRRule(value), [value]);
  const rule = parsed.ok ? parsed.rule : null;

  /* Zone and start (both need the browser: the device zone and today's date) */
  const [ownZone, setOwnZone] = useState<string | null>(defaultTimeZone ?? null);
  const [ownStart, setOwnStart] = useState<string | null>(defaultStart ?? null);
  useEffect(() => {
    // The device zone is only known in the browser.
    const adopt = () => ownZone === null && setOwnZone(deviceTimeZone());
    adopt();
  }, [ownZone]);
  const zoneWanted = zoneProp ?? ownZone ?? "UTC";
  const zone = isValidTimeZone(zoneWanted) ? zoneWanted : "UTC";
  useEffect(() => {
    if (ownStart !== null || startProp !== undefined || now === null || ownZone === null) return;
    // The next whole hour in the event's zone.
    const w = wallAt(now + 3_600_000, zone);
    const adopt = () => setOwnStart(`${dateKey(w)}T${pad(w.hour)}:00`);
    adopt();
  }, [ownStart, startProp, now, ownZone, zone]);
  const startText = startProp ?? ownStart;
  const start = useMemo(() => (startText ? parseWall(startText) : null), [startText]);

  const [ownEx, setOwnEx] = useState<string[]>(defaultExdates);
  const exdates = exProp ?? ownEx;

  const twelve = now === null ? hourCycle === 12 : usesTwelveHours(locale, hourCycle);
  const cycle: 12 | 24 = twelve ? 12 : 24;
  const description = rule && start ? describeRRule(rule, { start, timeZone: zone, hourCycle: cycle }) : "";

  const result = useMemo(() => (rule && start && now !== null && preview > 0 ? expandRRule(rule, { start, timeZone: zone, limit: preview, exdates, after: now }) : null), [rule, start, zone, preview, exdates, now]);
  const mounted = now !== null;
  const firstRun = useMemo(() => (rule && start && mounted ? expandRRule(rule, { start, timeZone: zone, limit: 1 }) : null), [rule, start, zone, mounted]);

  /* Announcements: user changes only, after a short pause. */
  const [spoken, setSpoken] = useState("");
  const touched = useRef(false);
  const sayTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!announce || !touched.current) return;
    sayTimer.current = setTimeout(() => setSpoken(parsed.ok ? description : parsed.message), 600);
    return () => clearTimeout(sayTimer.current);
  }, [announce, description, parsed]);
  /** A message about the action just taken wins over a summary still waiting to be read. */
  const sayNow = (text: string) => {
    clearTimeout(sayTimer.current);
    setSpoken(text);
  };

  const emitRule = (next: RRule | string) => {
    touched.current = true;
    const text = typeof next === "string" ? next : formatRRule(next, { prefix: /^RRULE:/i.test(value.trim()) });
    if (valueProp === undefined) setOwnValue(text);
    const p = parseRRule(text);
    onValueChange?.(text, p.ok ? { valid: true, rule: p.rule, description: start ? describeRRule(p.rule, { start, timeZone: zone, hourCycle: cycle }) : undefined } : { valid: false, problem: p.message });
  };
  const update = (patch: Partial<RRule>) => rule && emitRule({ ...rule, ...patch });
  const setStart = (next: string) => {
    touched.current = true;
    if (startProp === undefined) setOwnStart(next);
    onStartChange?.(next);
  };
  const setZone = (z: string) => {
    touched.current = true;
    if (zoneProp === undefined) setOwnZone(z);
    onTimeZoneChange?.(z);
  };
  const setEx = (next: string[]) => {
    touched.current = true;
    if (exProp === undefined) setOwnEx(next);
    onExdatesChange?.(next);
  };

  /* FormField names the group through its label's id, when that label exists. */
  const [labelledBy, setLabelledBy] = useState<string | undefined>(labelledByProp);
  useEffect(() => {
    const read = () => setLabelledBy(labelledByProp ?? (id && document.getElementById(`${id}-label`) ? `${id}-label` : undefined));
    read();
  }, [labelledByProp, id]);

  /* Text editing of the rule */
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const draftParse = editing ? parseRRule(draft) : null;
  const editButton = useRef<HTMLButtonElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (editing) textarea.current?.focus();
  }, [editing]);
  const closeEditor = (apply: boolean) => {
    if (apply && draftParse?.ok && draft.trim() !== value.trim()) emitRule(draft.trim());
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  };

  const freq = rule?.freq ?? "WEEKLY";
  const interval = rule?.interval ?? 1;
  const startCode = start ? weekdayCode(weekdayOf(start.year, start.month, start.day)) : "MO";
  const weekdays = rule?.byDay.length ? rule.byDay.filter((d) => d.n === undefined).map((d) => d.day) : [startCode];
  const choices = start && (freq === "MONTHLY" || freq === "YEARLY") ? dayChoices(freq, start) : [];
  // A monthly rule with no day parts repeats on the start's day (RFC 5545): the same as "On day N".
  const effective = rule && start && freq === "MONTHLY" && !rule.byDay.length && !rule.byMonthDay.length ? { ...rule, byMonthDay: [start.day] } : rule;
  const current = effective ? choices.find((c) => sameDays(c.patch, effective)) : undefined;
  const custom = rule && choices.length > 0 && !current;
  const endMode = rule?.count ? "count" : rule?.until ? "until" : "never";
  const untilWall = rule?.until ? wallAt(untilInstant(rule.until, zone), zone) : null;
  const controlsOff = disabled || !rule;

  const changeFreq = (next: Frequency) => {
    if (!rule || !start) return;
    const reset: Partial<RRule> = { freq: next, byDay: [], byMonthDay: [], byMonth: [], bySetPos: [] };
    if (next === "WEEKLY") reset.byDay = [{ day: startCode }];
    if (next === "MONTHLY") reset.byMonthDay = [start.day];
    update(reset);
  };
  const toggleDay = (code: (typeof WEEKDAY_CODES)[number]) => {
    const on = weekdays.includes(code);
    if (on && weekdays.length === 1) {
      sayNow("Keep at least one day.");
      return;
    }
    const next = on ? weekdays.filter((d) => d !== code) : [...weekdays, code];
    update({ byDay: WEEKDAY_CODES.filter((c) => next.includes(c)).map((day) => ({ day })), bySetPos: [] });
  };
  const changeEnd = (mode: string) => {
    if (!rule || !start) return;
    if (mode === "never") update({ count: undefined, until: undefined });
    else if (mode === "count") update({ count: rule.count ?? 10, until: undefined });
    else {
      const d = addDays(start, 90);
      update({ count: undefined, until: rule.until ?? untilForDate(d, zone) });
    }
  };

  const fmtDate = (w: Wall, withYear: boolean) => dateText(zonedFormat("UTC", { weekday: "short", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }, locale), Date.UTC(w.year, w.month - 1, w.day, 12));
  const fmtTime = (w: Wall) => (cycle === 24 ? `${pad(w.hour)}:${pad(w.minute)}` : `${w.hour % 12 || 12}:${pad(w.minute)} ${w.hour < 12 ? "AM" : "PM"}`);
  const thisYear = now === null ? null : wallAt(now, zone).year;
  const dstNote = (o: Occurrence): ReactNode =>
    o.dst === "shifted" ? `Clocks spring forward: ${fmtTime(o.planned)} doesn't exist this day, so it moves to ${fmtTime(o.wall)}` : o.dst === "first" ? `Clocks fall back: ${fmtTime(o.planned)} happens twice; this is the first` : null;

  const notes: string[] = [];
  if (parsed.ok) notes.push(...parsed.notes);
  if (rule && start) notes.push(...calendarNotes(rule, start));
  if (rule && start && firstRun && !firstRun.startFits && !firstRun.never) {
    const first = firstRun.items[0];
    notes.push(`The start, ${fmtDate(start, false)}, doesn't fit this rule, so it isn't an occurrence${first ? `; the first is ${fmtDate(first.planned, first.planned.year !== start.year)}` : ""}.`);
  }
  if (rule?.count && exdates.length) notes.push(`Skipped dates still count toward the ${rule.count} times.`);
  const shownSkips = new Set(result?.items.filter((o) => o.skipped).map((o) => dateKey(o.planned)));
  const otherSkips = exdates.filter((d) => !shownSkips.has(d)).sort();
  const skipList = useRef<HTMLDivElement>(null);
  const restoreChip = (d: string, i: number) => {
    setEx(exdates.filter((x) => x !== d));
    sayNow(`${d} restored.`);
    // Focus the next chip, or the previous one, or the list heading when none are left.
    requestAnimationFrame(() => {
      const chips = skipList.current?.querySelectorAll<HTMLButtonElement>("button");
      const target = chips?.[Math.min(i, (chips?.length ?? 1) - 1)];
      (target ?? document.getElementById(`${base}-next`))?.focus();
    });
  };

  const wallLabel = (o: Occurrence) => fmtDate(o.planned, thisYear !== null && o.planned.year !== thisYear);

  return (
    <div
      id={groupId}
      role="group"
      aria-label={labelledBy ? undefined : (ariaLabel ?? "Repeat")}
      aria-labelledby={labelledBy}
      aria-describedby={[describedBy, `${base}-summary`].filter(Boolean).join(" ")}
      aria-disabled={disabled || undefined}
      data-slot="recurrence-editor"
      className={cn("grid w-full min-w-0 gap-4 text-[13px]", disabled && "opacity-60", className)}
    >
      <MotionStyle />
      {name && <input type="hidden" name={name} value={value} />}

      {editStart && (
        <div className="grid min-w-0 gap-1.5">
          <span id={`${base}-start`} className={label}>
            Starts
          </span>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="w-[min(100%,11.5rem)]">
              <DatePicker
                aria-label="Start date"
                aria-describedby={`${base}-start`}
                value={start ? new Date(start.year, start.month - 1, start.day) : null}
                onValueChange={(d) => d && start && setStart(toStart({ ...start, year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }))}
                clearable={false}
                quickPicks={false}
                disabled={disabled || !start}
                locale={locale}
                size="sm"
              />
            </div>
            <TimePicker
              aria-label="Start time"
              value={start ? `${pad(start.hour)}:${pad(start.minute)}` : ""}
              onValueChange={(t) => {
                const m = /^(\d{2}):(\d{2})$/.exec(t);
                if (m && start) setStart(toStart({ ...start, hour: +m[1]!, minute: +m[2]! }));
              }}
              hourCycle={cycle}
              minuteStep={5}
              disabled={disabled || !start}
              size="sm"
              className="w-auto"
            />
            {zonePicker && (
              <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
                <TimezonePicker size="sm" aria-label="Time zone" value={zone} onValueChange={setZone} disabled={disabled} at={now ?? undefined} />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid min-w-0 gap-1.5">
        <span id={`${base}-every`} className={label}>
          Repeat every
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <NumberField
            aria-labelledby={`${base}-every`}
            min={1}
            max={999}
            value={interval}
            onValueChange={(n) => n !== null && update({ interval: Math.max(1, Math.min(999, Math.round(n))) })}
            disabled={controlsOff}
            size="sm"
            className="w-28"
          />
          <Select
            aria-label="Unit"
            size="sm"
            value={freq}
            disabled={controlsOff}
            onChange={(e) => changeFreq(e.target.value as Frequency)}
            options={(Object.keys(UNIT) as Frequency[]).map((f) => ({ value: f, label: UNIT[f][interval === 1 ? 0 : 1] }))}
            className="w-auto"
          />
        </div>
      </div>

      {freq === "WEEKLY" && (
        <div className="grid min-w-0 gap-1.5">
          <span id={`${base}-days`} className={label}>
            On
          </span>
          <div role="group" aria-labelledby={`${base}-days`} className="flex flex-wrap gap-1.5">
            {WEEKDAY_CODES.map((code) => {
              const on = weekdays.includes(code);
              const sole = on && weekdays.length === 1;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={on}
                  aria-label={WEEKDAY_LABELS[code]}
                  aria-disabled={sole || controlsOff || undefined}
                  title={sole ? "At least one day" : undefined}
                  disabled={controlsOff}
                  onClick={() => toggleDay(code)}
                  className={cn(
                    "grid size-8 cursor-pointer place-items-center rounded-full text-[12px] font-medium transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) disabled:cursor-not-allowed pointer-coarse:size-10",
                    on ? "bg-primary text-primary-foreground" : "text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] hover:bg-muted hover:text-foreground",
                    sole && "cursor-default",
                    focusRing,
                  )}
                >
                  {WEEKDAY_LABELS[code].slice(0, 2)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {choices.length > 0 && rule && (
        <div className="grid min-w-0 gap-1.5">
          <span id={`${base}-which`} className={label}>
            Which day
          </span>
          <Select
            aria-labelledby={`${base}-which`}
            size="sm"
            value={current?.key ?? "custom"}
            disabled={controlsOff}
            onChange={(e) => {
              const c = choices.find((x) => x.key === e.target.value);
              if (c) update(c.patch);
            }}
            options={[...(custom ? [{ value: "custom", label: `As written: ${description.replace(/^Every (\d+ )?\w+ /, "").replace(/ at \d{1,2}:\d{2}(?: [AP]M)?/, "").replace(/, (?:once|\d+ times|until .*)$/, "")}` }] : []), ...choices.map((c) => ({ value: c.key, label: c.label }))]}
            className="w-[min(100%,20rem)]"
          />
        </div>
      )}

      <div className="grid min-w-0 gap-1.5">
        <span id={`${base}-ends`} className={label}>
          Ends
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <SegmentedControl
            aria-label="Ends"
            size="sm"
            value={endMode}
            onValueChange={changeEnd}
            disabled={controlsOff}
            options={[
              { value: "never", label: "Never" },
              { value: "until", label: "On date" },
              { value: "count", label: "After" },
            ]}
          />
          {endMode === "until" && untilWall && (
            <div className="w-[min(100%,11.5rem)]">
              <DatePicker
                aria-label="Last date"
                value={new Date(untilWall.year, untilWall.month - 1, untilWall.day)}
                onValueChange={(d) => d && update({ count: undefined, until: untilForDate({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }, zone) })}
                min={start ? new Date(start.year, start.month - 1, start.day) : undefined}
                clearable={false}
                quickPicks={false}
                disabled={controlsOff}
                locale={locale}
                size="sm"
              />
            </div>
          )}
          {endMode === "count" && (
            <div className="flex items-center gap-2">
              <NumberField aria-label="Number of times" min={1} max={999} value={rule?.count ?? 10} onValueChange={(n) => n !== null && update({ count: Math.max(1, Math.min(999, Math.round(n))), until: undefined })} disabled={controlsOff} size="sm" className="w-28" />
              <span className="text-muted-foreground">{rule?.count === 1 ? "time" : "times"}</span>
            </div>
          )}
        </div>
      </div>

      {/* Summary, notes and preview */}
      <div className="grid min-w-0 gap-2 rounded-xl border bg-card p-3 dark:bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))]">
        <div id={`${base}-summary`} className="flex min-w-0 items-start gap-2">
          {parsed.ok ? (
            <>
              <span className="text-muted-foreground">
                <RepeatIcon />
              </span>
              <p className="min-w-0 text-[13.5px] leading-5 font-medium [overflow-wrap:anywhere]">
                {description || "…"}
                {description && <span className="font-normal text-muted-foreground"> ({zone.replace(/_/g, " ")})</span>}
              </p>
            </>
          ) : (
            <p key={parsed.message} data-su-m="arrive" className="flex min-w-0 items-start gap-1.5 text-[12.5px] text-red-600 dark:text-red-400">
              <AlertIcon />
              <span className="min-w-0 [overflow-wrap:anywhere]">{parsed.message}</span>
            </p>
          )}
        </div>
        {notes.length > 0 && (
          <ul className="grid gap-1 text-[12px] leading-[17px] text-muted-foreground">
            {notes.map((n) => (
              <li key={n} data-su-m="arrive" className="flex min-w-0 items-start gap-1.5">
                <InfoIcon />
                <span className="min-w-0 [overflow-wrap:anywhere]">{n}</span>
              </li>
            ))}
          </ul>
        )}

        {preview > 0 && rule && (
          <div className="grid min-w-0 gap-1 border-t pt-2">
            <h3 id={`${base}-next`} tabIndex={-1} className="text-[12px] font-medium text-muted-foreground outline-none">
              {result?.never ? "No dates" : "Next dates"}
            </h3>
            {result?.never && <p className="py-1 text-[12.5px] text-red-600 dark:text-red-400">This rule never produces a date in the next 400 years. Check the days, months and end.</p>}
            {result === null ? (
              <ol aria-hidden="true" className="grid">
                {Array.from({ length: preview }, (_, i) => (
                  <li key={i} className="flex h-8 items-center gap-3">
                    <span className="h-2 w-28 rounded-full bg-muted" />
                    <span className="ml-auto h-2 w-10 rounded-full bg-muted" />
                  </li>
                ))}
              </ol>
            ) : (
              <ol aria-labelledby={`${base}-next`} className="grid min-w-0">
                {result.items.map((o) => {
                  const note = dstNote(o);
                  const day = dateKey(o.planned);
                  return (
                    <li key={o.at} className="grid min-w-0 py-1">
                      <div className="flex min-h-7 min-w-0 items-center gap-3">
                        <span className={cn("min-w-0 truncate", o.skipped && "text-muted-foreground line-through decoration-muted-foreground/60")}>{wallLabel(o)}</span>
                        <span className={cn("ml-auto font-medium tabular-nums", o.skipped && "text-muted-foreground line-through")}>{fmtTime(o.wall)}</span>
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={disabled}
                          aria-label={`${o.skipped ? "Restore" : "Skip"} ${wallLabel(o)}`}
                          onClick={() => {
                            setEx(o.skipped ? exdates.filter((d) => d !== day) : [...exdates, day]);
                            sayNow(o.skipped ? `${wallLabel(o)} restored.` : `${wallLabel(o)} skipped.`);
                          }}
                          className="w-[4.25rem] flex-none"
                        >
                          {o.skipped ? "Restore" : "Skip"}
                        </Button>
                      </div>
                      {note && <p className="pr-[4.75rem] text-[11.5px] leading-4 text-amber-700 dark:text-amber-400">{note}</p>}
                    </li>
                  );
                })}
                {result.ended && !result.never && <li className="pt-1 text-[12px] text-muted-foreground">{result.items.length ? "No more dates after these." : "The series has ended."}</li>}
              </ol>
            )}
            {otherSkips.length > 0 && (
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[12px] text-muted-foreground">Also skipped</span>
                <div ref={skipList} className="flex flex-wrap gap-1.5">
                  {otherSkips.map((d, i) => {
                    const w = parseWall(d);
                    const text = w ? fmtDate(w, true) : d;
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={disabled}
                        aria-label={`Restore ${text}`}
                        onClick={() => restoreChip(d, i)}
                        className={cn("inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-muted pr-1.5 pl-2 text-[11.5px] text-foreground transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--foreground)_10%,var(--muted))] pointer-coarse:h-8", focusRing)}
                      >
                        {text}
                        <XIcon />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showRule && (
        <div className="grid min-w-0 gap-1.5">
          {editing ? (
            <>
              <label htmlFor={`${base}-text`} className={label}>
                Rule
              </label>
              <textarea
                ref={textarea}
                id={`${base}-text`}
                value={draft}
                rows={2}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-invalid={draftParse && !draftParse.ok ? true : undefined}
                aria-describedby={`${base}-textmsg`}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    closeEditor(false);
                  } else if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (draftParse?.ok) closeEditor(true);
                  }
                }}
                className="min-h-14 w-full resize-y rounded-[9px] bg-card px-3 py-2 font-mono text-[12.5px] leading-5 text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] outline-none focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)] aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]"
              />
              <p id={`${base}-textmsg`} role="status" className={cn("flex min-w-0 items-start gap-1.5 text-[12px] leading-[17px]", draftParse && !draftParse.ok ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                {draftParse && !draftParse.ok ? (
                  <>
                    <AlertIcon />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{draftParse.message}</span>
                  </>
                ) : (
                  <span>Enter applies, Escape cancels.</span>
                )}
              </p>
              <div className="flex gap-2">
                <Button size="sm" disabled={!draftParse?.ok} onClick={() => closeEditor(true)}>
                  Apply
                </Button>
                <Button size="sm" variant="ghost" onClick={() => closeEditor(false)}>
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <div className="flex min-w-0 items-start gap-2">
              <code className="min-w-0 flex-1 rounded-[8px] bg-muted px-2.5 py-1.5 font-mono text-[12px] leading-[18px] text-muted-foreground [overflow-wrap:anywhere]">{/^RRULE:/i.test(value.trim()) ? value.trim() : `RRULE:${value.trim()}`}</code>
              <Button
                ref={editButton}
                size="sm"
                variant="secondary"
                disabled={disabled}
                onClick={() => {
                  setDraft(value.trim());
                  setEditing(true);
                }}
              >
                Edit
              </Button>
            </div>
          )}
        </div>
      )}

      {announce && (
        <span role="status" aria-live="polite" className="sr-only">
          {spoken}
        </span>
      )}
    </div>
  );
}
