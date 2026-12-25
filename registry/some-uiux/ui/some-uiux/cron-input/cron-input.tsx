"use client";
/** @registry name="cron-input" type="ui" title="Cron Input" description="A five-field cron field that reads the schedule back in words, marks the field you are in and the exact characters that are wrong with a plain reason, and lists the next runs in a chosen time zone, with the runs a daylight-saving change moves or merges called out. Presets, @daily-style shortcuts, Vixie cron rules, no dependencies." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/cron-input.tsx @e12e427: text field with readback, error line and next runs. Rebuilt: field ruler and error spans, presets, zoned runs with DST notes, debounced announcements, FormField wiring. */

/**
 * CronInput: the value is the cron text as typed (shortcuts like @daily stay as written). Under the field, a ruler of
 * five cells shows each field's token; the cell the caret is in lights up, the cell with a problem turns red, and
 * pressing a cell selects that token in the field. The readback says when the schedule runs; notes cover the
 * surprises (the day-of-month OR weekday rule, short months, steps that restart each hour). The next runs are read in
 * `timeZone` on its wall clock across daylight saving: a fixed time skipped by a spring-forward runs right after the
 * jump, a fixed time in a repeated hour runs once, and a schedule whose minute or hour field starts with * follows the
 * clock.
 */

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type ReactNode, type Ref } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { fieldClass } from "../field-class";
import { TimezonePicker, useMinute, usesTwelveHours } from "../timezone-picker/timezone-picker";
import { deviceTimeZone, formatOffset, isValidTimeZone, offsetAt, zonedFormat, type Wall } from "../timezone-picker/zoned-time";
import { CRON_FIELDS, describeCron, nextCronRuns, parseCron, type CronParse, type CronProblem, type CronRun, type CronSchedule } from "./cron-utils";

export { CRON_FIELDS, CRON_SHORTCUTS, describeCron, matchesDay, nextCronRuns, parseCron } from "./cron-utils";
export type { CronFieldKey, CronParse, CronProblem, CronRun, CronSchedule } from "./cron-utils";

export interface CronPreset {
  label: string;
  value: string;
}

export const DEFAULT_CRON_PRESETS: CronPreset[] = [
  { label: "Every 15 min", value: "*/15 * * * *" },
  { label: "Hourly", value: "0 * * * *" },
  { label: "Daily 09:00", value: "0 9 * * *" },
  { label: "Weekdays 09:00", value: "0 9 * * 1-5" },
  { label: "Mondays 08:00", value: "0 8 * * 1" },
  { label: "Monthly", value: "0 0 1 * *" },
];

/** What changed, handed to onValueChange with the text. */
export interface CronChange {
  valid: boolean;
  schedule?: CronSchedule;
  /** The readback sentence, when valid. */
  description?: string;
  problem?: CronProblem;
}

export interface CronInputProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, change: CronChange) => void;
  /** IANA zone the schedule runs in. Default: the device's zone (UTC until mounted). */
  timeZone?: string;
  defaultTimeZone?: string;
  onTimeZoneChange?: (zone: string) => void;
  /** A zone picker in the runs header. Default true; false shows the zone as text. */
  zonePicker?: boolean;
  /** Preset chips under the field. `false` hides them. */
  presets?: CronPreset[] | false;
  /** How many next runs to list; 0 hides the list. Default 5. */
  runs?: number;
  /** Count runs after this instant instead of now (tests, previews of a future start). */
  from?: Date | number;
  /** 12 or 24-hour times. Default: from the locale. */
  hourCycle?: 12 | 24;
  locale?: string;
  /** Announce the readback or the problem politely after typing pauses. Default true; turn off when many sit on one page. */
  announce?: boolean;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  readOnly?: boolean;
  /** Red ring from outside (FormField error); a parse problem sets it too. */
  invalid?: boolean;
  /** Id of the text field, for a <label for> or FormField. */
  id?: string;
  name?: string;
  autoFocus?: boolean;
  className?: string;
  ref?: Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

const SIZE = {
  sm: "h-7 rounded-[8px] px-2.5 text-[12.5px] pointer-coarse:h-9",
  md: "h-8 rounded-[9px] px-3 text-[13.5px] pointer-coarse:h-10",
  lg: "h-9 rounded-[10px] px-3.5 text-sm pointer-coarse:h-11",
} as const;

const I = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ClockIcon = () => (
  <svg {...I} className="mt-px size-3.5 flex-none">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.75V8l2.25 1.5" />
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
const ShiftIcon = () => (
  <svg {...I} className="size-3 flex-none">
    <path d="M3 8h8M8.5 5 11.5 8l-3 3" />
  </svg>
);

const pad = (n: number) => String(n).padStart(2, "0");

function changeOf(parsed: CronParse, hourCycle: 12 | 24): CronChange {
  return parsed.ok ? { valid: true, schedule: parsed.schedule, description: describeCron(parsed.schedule, { hourCycle }) } : { valid: false, problem: parsed.problem };
}

/** The field index the caret is in (or right after), -1 outside the five fields. */
function fieldAt(spans: [number, number][], caret: number): number {
  if (spans.length !== 5) return -1;
  for (let i = 0; i < 5; i++) if (caret >= spans[i]![0] && caret <= spans[i]![1]) return i;
  return spans.findIndex(([a]) => a > caret);
}

export function CronInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  timeZone: zoneProp,
  defaultTimeZone,
  onTimeZoneChange,
  zonePicker = true,
  presets = DEFAULT_CRON_PRESETS,
  runs: runCount = 5,
  from,
  hourCycle,
  locale,
  announce = true,
  placeholder = "*/15 9-17 * * 1-5",
  size = "md",
  disabled = false,
  readOnly = false,
  invalid,
  id,
  name,
  autoFocus,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
}: CronInputProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [ownZone, setOwnZone] = useState<string | null>(defaultTimeZone ?? null);
  useEffect(() => {
    // The device zone is only known in the browser.
    const adopt = () => ownZone === null && setOwnZone(deviceTimeZone());
    adopt();
  }, [ownZone]);
  const zoneWanted = zoneProp ?? ownZone ?? "UTC";
  const zone = isValidTimeZone(zoneWanted) ? zoneWanted : "UTC";

  const now = useMinute();
  const fromMs = from === undefined ? now : typeof from === "number" ? from : from.getTime();
  const twelve = now === null ? hourCycle === 12 : usesTwelveHours(locale, hourCycle);
  const cycle: 12 | 24 = twelve ? 12 : 24;

  const parsed = useMemo(() => parseCron(value), [value]);
  const description = parsed.ok ? describeCron(parsed.schedule, { hourCycle: cycle }) : "";
  const problem = parsed.ok ? null : parsed.problem;
  // An empty field is not an error until there is something to judge.
  const showProblem = problem && value.trim() !== "";
  const schedule = parsed.ok ? parsed.schedule : null;
  const nextRuns = useMemo(() => (schedule && fromMs !== null && now !== null && runCount > 0 ? nextCronRuns(schedule, { from: fromMs, count: runCount, timeZone: zone }) : []), [schedule, fromMs, now, runCount, zone]);

  const base = useId();
  const inputId = id ?? `${base}-input`;
  const readId = `${base}-read`;
  const notesId = `${base}-notes`;
  const input = useRef<HTMLInputElement | null>(null);
  const [caret, setCaret] = useState<number | null>(null);
  const active = caret === null ? -1 : fieldAt(parsed.spans, caret);
  const badField = showProblem && problem.field ? CRON_FIELDS.findIndex((f) => f.key === problem.field) : -1;

  /* Polite announcement of the readback or the problem once typing pauses; presets announce at once. */
  const [spoken, setSpoken] = useState("");
  const typedAt = useRef(0);
  useEffect(() => {
    if (!announce || !typedAt.current) return;
    const text = showProblem ? problem.message : description;
    const t = setTimeout(() => setSpoken(text), 800);
    return () => clearTimeout(t);
  }, [announce, value, showProblem, problem, description]);

  const emit = (next: string, how: "typed" | "preset") => {
    typedAt.current = how === "typed" ? Date.now() : 0;
    if (valueProp === undefined) setOwn(next);
    const nextParsed = parseCron(next);
    if (how === "preset" && announce) {
      const change = changeOf(nextParsed, cycle);
      setSpoken(change.description ? `Set to ${change.description}.` : "");
    }
    onValueChange?.(next, changeOf(nextParsed, cycle));
  };

  const setZone = (z: string) => {
    if (zoneProp === undefined) setOwnZone(z);
    onTimeZoneChange?.(z);
  };

  const readCaret = () => {
    const el = input.current;
    if (el && document.activeElement === el) setCaret(el.selectionStart ?? null);
  };

  const selectField = (i: number) => {
    const el = input.current;
    const span = parsed.spans[i];
    if (!el || disabled) return;
    el.focus();
    if (span) el.setSelectionRange(span[0], span[1]);
    else el.setSelectionRange(el.value.length, el.value.length);
    setCaret(span ? span[0] : el.value.length);
  };

  const bad = !!showProblem || !!invalid || ariaInvalid === true || ariaInvalid === "true";
  const describedByAll = [describedBy, readId, parsed.ok && parsed.notes.length ? notesId : undefined].filter(Boolean).join(" ");
  const tokens = parsed.spans.length === 5 ? parsed.spans.map(([a, b]) => value.slice(a, b)) : null;
  const shortcut = parsed.ok ? parsed.schedule.shortcut : undefined;
  const expanded = parsed.ok ? parsed.schedule.expression.split(" ") : null;
  const trimmed = value.trim();

  const dateFmt = (ms: number, withYear: boolean) => dateText(zonedFormat(zone, { weekday: "short", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }, locale), ms);
  const timeFmt = (w: Pick<Wall, "hour" | "minute">) => (cycle === 24 ? `${pad(w.hour)}:${pad(w.minute)}` : `${w.hour % 12 || 12}:${pad(w.minute)} ${w.hour < 12 ? "AM" : "PM"}`);
  const relative = (ms: number) => {
    if (now === null) return "";
    const mins = Math.round((ms - now) / 60_000);
    const rtf = new Intl.RelativeTimeFormat(locale ?? "en", { numeric: "auto", style: "short" });
    if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
    if (Math.abs(mins) < 48 * 60) return rtf.format(Math.round(mins / 60), "hour");
    return rtf.format(Math.round(mins / 1440), "day");
  };
  const thisYear = now === null ? null : Number(dateText(zonedFormat(zone, { year: "numeric" }, "en-US"), now));
  const zoneOffset = now === null ? null : formatOffset(offsetAt(fromMs ?? now, zone));

  const dstNote = (r: CronRun): ReactNode => {
    if (r.dst === "shifted" && r.planned) return `Clocks spring forward: ${timeFmt(r.planned)} is skipped, so it runs at ${timeFmt(r.wall)}`;
    if (r.dst === "once") return `Clocks fall back: ${timeFmt(r.wall)} happens twice, and this runs the first time only`;
    if (r.dst === "repeat") return `Clocks fall back: this is the second ${timeFmt(r.wall)}`;
    return null;
  };

  return (
    <div data-slot="cron-input" data-invalid={bad || undefined} className={cn("grid w-full min-w-0 gap-2", className)}>
      <MotionStyle />
      <input
        ref={(el) => {
          input.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        id={inputId}
        name={name}
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        translate="no"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedByAll}
        aria-invalid={bad || undefined}
        aria-required={ariaRequired === true || ariaRequired === "true" || undefined}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          emit(e.target.value, "typed");
          setCaret(e.target.selectionStart);
        }}
        onSelect={readCaret}
        onKeyUp={readCaret}
        onFocus={readCaret}
        onBlur={() => setCaret(null)}
        className={cn(fieldClass, SIZE[size], "font-mono tracking-[0.02em] tabular-nums")}
      />

      {/* Field ruler: one cell per field; the caret's cell lights up, a field with a problem turns red. Pointer helpers only. */}
      <div aria-hidden="true" className="grid grid-cols-5 gap-1">
        {CRON_FIELDS.map((f, i) => {
          const token = tokens?.[i] ?? (shortcut && expanded ? expanded[i] : undefined);
          const isBad = i === badField;
          const isActive = i === active && !isBad;
          return (
            <button
              key={f.key}
              type="button"
              tabIndex={-1}
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectField(i)}
              data-active={isActive || undefined}
              data-bad={isBad || undefined}
              className={cn(
                "grid min-w-0 cursor-pointer gap-0.5 rounded-[7px] px-1.5 py-1 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) disabled:cursor-not-allowed disabled:opacity-50",
                "bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] hover:bg-muted",
                isActive && "bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--primary)_18%,transparent)]",
                isBad && "bg-red-500/10 hover:bg-red-500/15",
              )}
            >
              <span className={cn("truncate font-mono text-[12px] leading-4", token ? "text-foreground" : "text-muted-foreground/60", isBad && "text-red-600 dark:text-red-400", shortcut && !tokens && "text-muted-foreground")}>{token ?? "·"}</span>
              <span className={cn("truncate text-[10.5px] leading-3.5 text-muted-foreground", isActive && "text-foreground", isBad && "text-red-600 dark:text-red-400")}>{f.label}</span>
            </button>
          );
        })}
      </div>

      {presets && presets.length > 0 && (
        <div role="group" aria-label="Presets" className="flex flex-wrap gap-1.5">
          {presets.map((p) => {
            const on = trimmed === p.value;
            return (
              <button
                key={p.value}
                type="button"
                aria-pressed={on}
                disabled={disabled || readOnly}
                onClick={() => emit(p.value, "preset")}
                className={cn(
                  "h-7 cursor-pointer rounded-full px-2.5 text-[12px] whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-8",
                  on ? "bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_45%,transparent)]" : "text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] hover:bg-muted hover:text-foreground",
                  focusRing,
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      )}

      <div id={readId} className="grid min-h-[18px] gap-1 text-[12.5px] leading-[18px]">
        {showProblem ? (
          <p key={problem.message} data-su-m="arrive" className="flex min-w-0 items-start gap-1.5 text-red-600 dark:text-red-400">
            <AlertIcon />
            <span className="min-w-0 [overflow-wrap:anywhere]">{problem.message}</span>
          </p>
        ) : description ? (
          <p className="flex min-w-0 items-start gap-1.5 text-foreground">
            <span className="text-muted-foreground">
              <ClockIcon />
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {description}
              {shortcut && <span className="text-muted-foreground"> ({shortcut} is {parsed.ok ? parsed.schedule.expression : ""})</span>}
            </span>
          </p>
        ) : (
          <p className="text-muted-foreground">Minute, hour, day of the month, month and weekday, separated by spaces.</p>
        )}
      </div>
      {parsed.ok && parsed.notes.length > 0 && (
        <ul id={notesId} className="-mt-1 grid gap-1 text-[12px] leading-[17px] text-muted-foreground">
          {parsed.notes.map((n) => (
            <li key={n} data-su-m="arrive" className="flex min-w-0 items-start gap-1.5">
              <InfoIcon />
              <span className="min-w-0 [overflow-wrap:anywhere]">{n}</span>
            </li>
          ))}
        </ul>
      )}

      {runCount > 0 && (
        <section aria-labelledby={`${base}-runs`} className="mt-0.5 grid min-w-0 rounded-xl border bg-card text-[12.5px] dark:bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))]">
          <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-3 py-2">
            <h3 id={`${base}-runs`} className="text-[12.5px] font-medium">
              Next runs
            </h3>
            <div className="flex min-w-0 basis-full items-center gap-2 text-muted-foreground sm:ml-auto sm:basis-auto">
              {zonePicker ? (
                <TimezonePicker size="sm" aria-label="Time zone for the runs" value={zone} onValueChange={setZone} disabled={disabled} showDeviceZone className="w-full sm:w-60" />
              ) : (
                <span className="truncate">
                  {zone.replace(/_/g, " ")}
                  {zoneOffset && <span className="tabular-nums"> · {zoneOffset}</span>}
                </span>
              )}
            </div>
          </header>
          <ol className="grid min-w-0 py-1">
            {schedule && now !== null && nextRuns.length === 0 && <li className="px-3 py-2 text-muted-foreground">Nothing matches in the next 28 years.</li>}
            {!schedule && now !== null && <li className="px-3 py-2.5 text-muted-foreground">{trimmed ? "No runs until the problem above is fixed." : "Type an expression or pick a preset to see its runs."}</li>}
            {!schedule && now !== null
              ? null
              : now === null
              ? Array.from({ length: runCount }, (_, i) => (
                  <li key={i} className="flex h-8 items-center gap-3 px-3">
                    <span className="h-2 w-24 rounded-full bg-muted" />
                    <span className="ml-auto h-2 w-10 rounded-full bg-muted" />
                  </li>
                ))
              : nextRuns.map((r) => {
                  const note = dstNote(r);
                  return (
                    <li key={r.at} className="grid min-w-0 px-3 py-1.5">
                      <div className="flex min-h-5 min-w-0 items-baseline gap-3">
                        <span className="min-w-0 truncate">{dateFmt(r.at, thisYear !== null && r.wall.year !== thisYear)}</span>
                        <span className="ml-auto font-medium tabular-nums">{timeFmt(r.wall)}</span>
                        <span className="w-16 flex-none text-right text-[11.5px] text-muted-foreground tabular-nums">{relative(r.at)}</span>
                      </div>
                      {note && (
                        <p className="flex min-w-0 items-center gap-1 pt-0.5 text-[11.5px] leading-4 text-amber-700 dark:text-amber-400">
                          <ShiftIcon />
                          <span className="min-w-0 [overflow-wrap:anywhere]">{note}</span>
                        </p>
                      )}
                    </li>
                  );
                })}
          </ol>
        </section>
      )}
      {announce && (
        <span role="status" aria-live="polite" className="sr-only">
          {spoken}
        </span>
      )}
    </div>
  );
}
