import { addDays, daysInMonth, resolveWall, steadyOffset, wallAt, wallMs, weekdayOf, type Wall } from "../timezone-picker/zoned-time";

/**
 * Standard five-field cron (minute hour day-of-month month weekday) as Vixie cron reads it: numbers, names (JAN-DEC,
 * SUN-SAT), `*`, ranges, steps and lists, 0 or 7 for Sunday, and the @hourly … @yearly shortcuts. Quartz extensions
 * (seconds, L, W, #) are refused with an explanation. Next runs are computed on the wall clock of a chosen zone.
 */

export type CronFieldKey = "minute" | "hour" | "dayOfMonth" | "month" | "dayOfWeek";

export interface CronFieldInfo {
  key: CronFieldKey;
  /** Short label for the field ruler. */
  label: string;
  /** Name used in sentences. */
  noun: string;
  min: number;
  max: number;
}

/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/cron-input-utils.ts @e12e427: field grammar, shortcuts and the day-of-month OR weekday rule. Rewritten: error spans and wording, Vixie star rule, zoned next runs across DST, the describer. */

export const CRON_FIELDS: readonly CronFieldInfo[] = [
  { key: "minute", label: "Minute", noun: "minute", min: 0, max: 59 },
  { key: "hour", label: "Hour", noun: "hour", min: 0, max: 23 },
  { key: "dayOfMonth", label: "Day", noun: "day of the month", min: 1, max: 31 },
  { key: "month", label: "Month", noun: "month", min: 1, max: 12 },
  { key: "dayOfWeek", label: "Weekday", noun: "weekday", min: 0, max: 7 },
];

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_ABBR = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAY_ABBR = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export const CRON_SHORTCUTS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

export interface CronSchedule {
  /** The five fields joined by single spaces, shortcuts expanded. */
  expression: string;
  /** The shortcut typed, when one was. */
  shortcut?: string;
  minute: number[];
  hour: number[];
  dayOfMonth: number[];
  month: number[];
  /** 0-6, Sunday 0 (a 7 is folded into 0). */
  dayOfWeek: number[];
  /** Vixie's rule: a day field that starts with * (or ?) does not take part in the OR between day of month and weekday. */
  domStar: boolean;
  dowStar: boolean;
  /**
   * The minute or the hour field starts with * (Vixie's MIN_STAR or HR_STAR): such jobs follow the clock across DST
   * changes instead of being moved, so they skip a lost hour and run in both passes of a repeated one.
   */
  wildcard: boolean;
}

export interface CronProblem {
  message: string;
  /** The field the problem is in, when it is in one. */
  field?: CronFieldKey;
  /** Character range in the text as typed, for highlighting. */
  from: number;
  to: number;
}

export type CronParse =
  | { ok: true; schedule: CronSchedule; notes: string[]; spans: [number, number][] }
  | { ok: false; problem: CronProblem; spans: [number, number][] };

/** Where each whitespace-separated token sits in `text`. */
export function tokenSpans(text: string): [number, number][] {
  const spans: [number, number][] = [];
  const re = /\S+/g;
  for (let m = re.exec(text); m; m = re.exec(text)) spans.push([m.index, m.index + m[0].length]);
  return spans;
}

/** 1st, 2nd, 3rd, 11th, 22nd … */
export function ordinal(n: number): string {
  const t = n % 100;
  return `${n}${t >= 11 && t <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
}

/** "a", "a and b", "a, b and c". */
export function joinList(items: string[], conj = "and"): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${conj} ${items[items.length - 1]}`;
}

interface FieldResult {
  values?: number[];
  error?: string;
  /** Offset of the bad part inside the token. */
  at?: [number, number];
  note?: string;
}

function rangeText(f: CronFieldInfo) {
  if (f.key === "month") return "1–12 or JAN–DEC";
  if (f.key === "dayOfWeek") return "0–7 (0 and 7 are Sunday) or SUN–SAT";
  return `${f.min}–${f.max}`;
}

function readValue(raw: string, f: CronFieldInfo, role: "start" | "end" | "single"): { value?: number; error?: string } {
  const lower = raw.toLowerCase();
  const names = f.key === "month" ? MONTH_ABBR : f.key === "dayOfWeek" ? WEEKDAY_ABBR : null;
  if (/^[a-z]+$/i.test(raw)) {
    if (!names) return { error: `Names only work in the month and weekday fields; the ${f.noun} needs a number (${rangeText(f)}).` };
    const i = names.indexOf(lower);
    if (i === -1) {
      if (/^[lw]$/i.test(raw) || /^l?w$/i.test(raw)) return { error: QUARTZ };
      return { error: `“${raw}” isn't a ${f.key === "month" ? "month" : "weekday"} name: use ${f.key === "month" ? "JAN–DEC" : "SUN–SAT"}.` };
    }
    // SUN as the end of a range means 7, so MON-SUN reads as Monday through Sunday.
    if (f.key === "month") return { value: i + 1 };
    return { value: i === 0 && role === "end" ? 7 : i };
  }
  if (!/^\d+$/.test(raw)) return { error: `“${raw}” isn't allowed in the ${f.noun}. Use numbers, *, ranges (1-5), lists (1,15) and steps (*/10).` };
  const n = Number(raw);
  if (n < f.min || n > f.max) {
    if (raw.length > 4) return { error: `${f.label} ${raw.slice(0, 4)}… is out of range: use ${rangeText(f)}.` };
    if (f.key === "dayOfMonth") return { error: n === 0 ? "Day 0 doesn't exist: days of the month start at 1." : `Day ${n} doesn't exist: use 1–31.` };
    if (f.key === "hour" && n === 24) return { error: "Hour 24 is out of range: use 0–23 (midnight is 0)." };
    if (f.key === "month" && n === 0) return { error: "Month 0 doesn't exist: months run 1–12 (January is 1)." };
    return { error: `${f.label} ${n} is out of range: use ${rangeText(f)}.` };
  }
  return { value: n };
}

const QUARTZ = "L, W and # are Quartz extensions that standard cron doesn't understand.";

function parseField(token: string, f: CronFieldInfo): FieldResult {
  const out = new Set<number>();
  let offset = 0;
  let note: string | undefined;
  for (const item of token.split(",")) {
    const at: [number, number] = [offset, offset + item.length];
    offset += item.length + 1;
    if (!item) return { error: `There's an empty item in the list “${token}”.`, at: [Math.max(0, at[0] - 1), at[0] + 1] };
    if (/[#]/.test(item) || /^\d*[lw]$/i.test(item) || /^l-?\d*$/i.test(item)) return { error: QUARTZ, at };
    const parts = item.split("/");
    if (parts.length > 2) return { error: `“${item}” has more than one /. A step looks like */15 or 0-30/5.`, at };
    const [base, stepText] = parts as [string, string | undefined];
    let step = 1;
    if (stepText !== undefined) {
      if (!/^\d+$/.test(stepText)) return { error: `“/${stepText}” needs a whole number, like */15.`, at };
      step = Number(stepText);
      if (step === 0) return { error: "A step of 0 never moves: use a number above 0, like */5.", at };
    }
    let lo: number;
    let hi: number;
    if (base === "*" || base === "?") {
      if (base === "?" && f.key !== "dayOfMonth" && f.key !== "dayOfWeek") return { error: `? only means “any” in the day fields; use * for the ${f.noun}.`, at };
      lo = f.min;
      hi = f.key === "dayOfWeek" ? 6 : f.max;
    } else if (base.startsWith("-")) {
      return { error: `“${base}”: cron values can't be negative; use ${rangeText(f)}.`, at };
    } else if (base.includes("-")) {
      const bounds = base.split("-");
      if (bounds.length !== 2 || !bounds[0] || !bounds[1]) return { error: `“${base}” isn't a range. Write it as start-end, like 9-17.`, at };
      const a = readValue(bounds[0], f, "start");
      if (a.error) return { error: a.error, at };
      const b = readValue(bounds[1], f, "end");
      if (b.error) return { error: b.error, at };
      lo = a.value!;
      hi = b.value!;
      if (lo > hi) {
        const wrap = f.key === "dayOfWeek" ? `${bounds[0]}-SAT,SUN-${bounds[1]}` : `${bounds[0]}-${f.max},${f.min}-${bounds[1]}`;
        return { error: `${base} runs backwards. Cron ranges can't wrap around: write ${wrap}.`, at };
      }
    } else {
      const v = readValue(base, f, "single");
      if (v.error) return { error: v.error, at };
      lo = v.value!;
      // "5/10" means from 5 to the end of the field, every 10.
      hi = stepText !== undefined ? (f.key === "dayOfWeek" ? 6 : f.max) : lo;
    }
    if (stepText !== undefined && step > hi - lo && hi > lo) note = `A step of ${step} is wider than ${lo}–${hi}, so the ${f.noun} part only matches ${lo}.`;
    for (let v = lo; v <= hi; v += step) out.add(f.key === "dayOfWeek" && v === 7 ? 0 : v);
  }
  return { values: [...out].sort((a, b) => a - b), note };
}

/** Parses a cron expression. Every failure names the field and the characters it is about, in plain words. */
export function parseCron(text: string | null | undefined): CronParse {
  const source = text ?? "";
  const spans = tokenSpans(source);
  const trimmed = source.trim();
  if (!trimmed) return { ok: false, problem: { message: "Type five fields: minute, hour, day of the month, month and weekday.", from: 0, to: 0 }, spans };

  if (trimmed.startsWith("@")) {
    const key = trimmed.toLowerCase();
    const span = spans[0]!;
    if (spans.length > 1) return { ok: false, problem: { message: `A shortcut stands alone: remove everything after ${trimmed.split(/\s+/)[0]}.`, from: spans[1]![0], to: source.trimEnd().length }, spans };
    if (key === "@reboot") return { ok: false, problem: { message: "@reboot runs once when the machine starts, so it has no times to list.", from: span[0], to: span[1] }, spans };
    const expanded = CRON_SHORTCUTS[key];
    if (!expanded) return { ok: false, problem: { message: `${trimmed} isn't a cron shortcut. Try @hourly, @daily, @weekly, @monthly or @yearly.`, from: span[0], to: span[1] }, spans };
    const inner = parseCron(expanded);
    if (!inner.ok) return inner;
    return { ok: true, schedule: { ...inner.schedule, shortcut: key }, notes: inner.notes, spans };
  }

  if (spans.length !== 5) {
    const n = spans.length;
    const end = source.trimEnd().length;
    if (n === 6 || n === 7) {
      return { ok: false, problem: { message: `That's ${n} fields. Standard cron has 5: drop the seconds (first)${n === 7 ? " and the year (last)" : " or the year (last)"} field.`, from: spans[0]![0], to: end }, spans };
    }
    if (n > 7) return { ok: false, problem: { message: `That's ${n} fields; cron has 5: minute, hour, day of the month, month and weekday.`, from: spans[5]![0], to: end }, spans };
    const missing = CRON_FIELDS.slice(n).map((f) => f.noun);
    return { ok: false, problem: { message: `Only ${n} field${n === 1 ? "" : "s"}. Add the ${joinList(missing)} (use * for any).`, from: end, to: end }, spans };
  }

  const tokens = spans.map(([a, b]) => source.slice(a, b));
  const sets: number[][] = [];
  const notes: string[] = [];
  for (let i = 0; i < 5; i++) {
    const f = CRON_FIELDS[i]!;
    const r = parseField(tokens[i]!, f);
    if (r.error) {
      const [a] = spans[i]!;
      const at = r.at ?? [0, tokens[i]!.length];
      return { ok: false, problem: { message: r.error, field: f.key, from: a + at[0], to: a + at[1] }, spans };
    }
    if (r.note) notes.push(r.note);
    if (tokens[i] === "?" || tokens[i]!.startsWith("?")) notes.push("? is read as * (any), as Quartz writes it.");
    sets.push(r.values!);
  }
  const schedule: CronSchedule = {
    expression: tokens.join(" "),
    minute: sets[0]!,
    hour: sets[1]!,
    dayOfMonth: sets[2]!,
    month: sets[3]!,
    dayOfWeek: sets[4]!,
    domStar: /^[*?]/.test(tokens[2]!),
    dowStar: /^[*?]/.test(tokens[4]!),
    wildcard: tokens[0]!.startsWith("*") || tokens[1]!.startsWith("*"),
  };

  const never = neverReason(schedule);
  if (never) return { ok: false, problem: { message: never, field: "dayOfMonth", from: spans[2]![0], to: spans[2]![1] }, spans };
  // */7 minutes or */5 hours restart at the top of the hour or at midnight, leaving one shorter gap.
  const mStep = stepFrom(schedule.minute, 0, 59);
  if (mStep && 60 % mStep) notes.push(`Every ${mStep} minutes restarts at the top of each hour, so the gap from :${pad(schedule.minute[schedule.minute.length - 1]!)} to :00 is ${60 - schedule.minute[schedule.minute.length - 1]!} minutes.`);
  const hStep = stepFrom(schedule.hour, 0, 23);
  if (hStep && 24 % hStep) notes.push(`Every ${hStep} hours restarts at midnight, so the gap from ${pad(schedule.hour[schedule.hour.length - 1]!)}:00 to 00:00 is ${24 - schedule.hour[schedule.hour.length - 1]!} hours.`);
  if (usesDayOr(schedule)) notes.push("Cron runs when either the day of the month or the weekday matches, not only when both do.");
  const fullDow = schedule.dayOfWeek.length === 7;
  const fullDom = schedule.dayOfMonth.length === 31;
  if (!schedule.domStar && !schedule.dowStar && fullDow !== fullDom) {
    notes.push(
      fullDow
        ? "The weekday field covers every day, and cron joins it to the day of the month with OR, so this runs every day. Write * as the weekday to run only on the days of the month listed."
        : "The day-of-month field covers every day, and cron joins it to the weekday with OR, so this runs every day. Write * as the day of the month to run only on the weekdays listed.",
    );
  }
  notes.push(...calendarNotes(schedule));
  return { ok: true, schedule, notes, spans };
}

/** Days of month the schedule can only meet in some months: the months that never have them. */
function calendarNotes(s: CronSchedule): string[] {
  if (!s.dowStar && !s.domStar) return [];
  if (s.dayOfMonth.length === 31) return [];
  const notes: string[] = [];
  const minDay = Math.min(...s.dayOfMonth);
  const short = s.month.filter((m) => minDay > daysInMonth(2024, m));
  if (short.length && short.length < s.month.length) notes.push(`Skips ${joinList(short.map((m) => MONTH_NAMES[m - 1]!))}, which ${short.length === 1 ? "has" : "have"} no ${ordinal(minDay)}.`);
  const onlyFebLeap = s.month.every((m) => m === 2 || minDay > daysInMonth(2024, m)) && s.month.includes(2) && minDay === 29;
  if (onlyFebLeap) notes.push("29 February only comes in leap years, so this runs once every four years.");
  return notes;
}

/** Why a schedule can never run, when the calendar alone rules it out. */
function neverReason(s: CronSchedule): string | null {
  // With the OR rule a weekday can still match; only day-of-month-only schedules (or AND ones) can be impossible.
  if (!s.domStar && !s.dowStar) return null;
  const fits = s.month.some((m) => s.dayOfMonth.some((d) => d <= daysInMonth(2024, m)));
  if (fits) return null;
  const days = joinList(s.dayOfMonth.map(ordinal), "or");
  if (s.month.length === 1) {
    const m = s.month[0]!;
    return `${MONTH_NAMES[m - 1]} never has a ${days} (it has at most ${daysInMonth(2024, m)} days), so this never runs.`;
  }
  return `${joinList(s.month.map((m) => MONTH_NAMES[m - 1]!))} never have a ${days}, so this never runs.`;
}

/** Whether the schedule's day rules accept a date (Vixie: OR between day fields unless one starts with *). */
export function matchesDay(s: CronSchedule, year: number, month: number, day: number): boolean {
  if (!s.month.includes(month)) return false;
  const dom = s.dayOfMonth.includes(day);
  const dow = s.dayOfWeek.includes(weekdayOf(year, month, day));
  return s.domStar || s.dowStar ? dom && dow : dom || dow;
}

export interface CronRun {
  /** The instant, ms since the epoch. */
  at: number;
  /** The wall clock in the zone at `at`. */
  wall: Wall;
  /**
   * Set when a clock change touched this run. "shifted": the planned time was skipped when clocks sprang forward, so it
   * runs at the first minute after the jump (`planned` holds the time it asked for). "repeat": the second pass through
   * an hour that repeats when clocks fall back (only for schedules whose minute or hour field starts with *). "once":
   * a fixed time inside a repeated hour runs only the first time.
   */
  dst?: "shifted" | "repeat" | "once";
  planned?: Wall;
}

export interface NextRunsOptions {
  /** Count runs strictly after this instant. */
  from: number;
  count?: number;
  /** IANA zone the schedule is read in. Default "UTC". */
  timeZone?: string;
  /** How far ahead to look, in years. Default 28, one full cycle of weekdays and leap years. */
  years?: number;
}

/**
 * The next runs of a schedule on the zone's wall clock. Daylight saving follows Vixie cron: a fixed time skipped by
 * a spring-forward runs right after the jump (several such times collapse into one run; a jump over three hours, such
 * as a skipped calendar day, runs nothing); a fixed time in a repeated hour runs once; schedules whose minute or hour
 * field starts with * (Vixie's wildcard jobs) follow the clock, skipping the lost hour and running in both passes of a
 * repeated one.
 */
export function nextCronRuns(s: CronSchedule, { from, count = 5, timeZone = "UTC", years = 28 }: NextRunsOptions): CronRun[] {
  const runs: CronRun[] = [];
  if (count <= 0) return runs;
  const start = wallAt(from, timeZone);
  let date = { year: start.year, month: start.month, day: start.day };
  const lastYear = start.year + years;
  const minutesOfDay: [number, number][] = [];
  for (const h of s.hour) for (const m of s.minute) minutesOfDay.push([h, m]);

  while (date.year <= lastYear) {
    if (!s.month.includes(date.month)) {
      date = date.month === 12 ? { year: date.year + 1, month: 1, day: 1 } : { year: date.year, month: date.month + 1, day: 1 };
      continue;
    }
    if (matchesDay(s, date.year, date.month, date.day)) {
      const steady = steadyOffset(date, timeZone);
      if (steady !== null) {
        const base = wallMs(date) - steady * 60_000;
        for (const [h, m] of minutesOfDay) {
          const at = base + (h * 60 + m) * 60_000;
          if (at <= from) continue;
          runs.push({ at, wall: { ...date, hour: h, minute: m, second: 0 } });
          if (runs.length >= count) return runs;
        }
      } else {
        const day: CronRun[] = [];
        const seen = new Set<number>();
        const add = (r: CronRun) => {
          if (r.at > from && !seen.has(r.at)) {
            seen.add(r.at);
            day.push(r);
          }
        };
        for (const [h, m] of minutesOfDay) {
          const planned: Wall = { ...date, hour: h, minute: m, second: 0 };
          const r = resolveWall(planned, timeZone);
          if (r.kind === "exact") add({ at: r.at, wall: planned });
          else if (r.kind === "ambiguous") {
            add({ at: r.at, wall: planned, dst: s.wildcard ? undefined : "once" });
            if (s.wildcard) add({ at: r.later, wall: planned, dst: "repeat" });
            // Vixie treats a jump of more than three hours as the clock being set, and runs nothing it skipped.
          } else if (!s.wildcard && r.gapMinutes <= 180) add({ at: r.at, wall: wallAt(r.at, timeZone), dst: "shifted", planned });
        }
        day.sort((a, b) => a.at - b.at);
        for (const r of day) {
          runs.push(r);
          if (runs.length >= count) return runs;
        }
      }
    }
    date = addDays(date, 1);
  }
  return runs;
}

/* ── Plain-English description ── */

export interface DescribeOptions {
  /** 24 (default) writes 09:30; 12 writes 9:30 AM. */
  hourCycle?: 12 | 24;
}

const pad = (n: number) => String(n).padStart(2, "0");

function clock(h: number, m: number, cycle: 12 | 24) {
  if (cycle === 24) return `${pad(h)}:${pad(m)}`;
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
}

/** The step when `values` are min, min+k, min+2k … up to the field's end (k > 1). */
function stepFrom(values: number[], min: number, max: number): number | null {
  if (values.length < 2 || values[0] !== min) return null;
  const k = values[1]! - values[0]!;
  if (k < 2) return null;
  for (let i = 1; i < values.length; i++) if (values[i]! - values[i - 1]! !== k) return null;
  return values[values.length - 1]! + k > max ? k : null;
}

/** Consecutive runs written as ranges: [1,2,3,7] → ["1–3", "7"]. */
function compress(values: number[], name: (v: number) => string, dash = "–"): string[] {
  const out: string[] = [];
  for (let i = 0; i < values.length; i++) {
    let j = i;
    while (j + 1 < values.length && values[j + 1] === values[j]! + 1) j++;
    if (j - i >= 2) out.push(`${name(values[i]!)}${dash}${name(values[j]!)}`);
    else for (let k = i; k <= j; k++) out.push(name(values[k]!));
    i = j;
  }
  return out;
}

const isRun = (v: number[]) => v.length > 1 && v[v.length - 1]! - v[0]! === v.length - 1;

function timePhrase(s: CronSchedule, cycle: 12 | 24): string {
  const M = s.minute;
  const H = s.hour;
  const allM = M.length === 60;
  const allH = H.length === 24;
  const mStep = stepFrom(M, 0, 59);
  const hStep = stepFrom(H, 0, 23);
  const hourSpan = () => `${clock(H[0]!, 0, cycle)} through ${clock(H[H.length - 1]!, 59, cycle)}`;

  if (allM) {
    if (allH) return "Every minute";
    if (H.length === 1) return `Every minute from ${clock(H[0]!, 0, cycle)} through ${clock(H[0]!, 59, cycle)}`;
    if (isRun(H)) return `Every minute from ${hourSpan()}`;
    return `Every minute during hour${H.length > 1 ? "s" : ""} ${joinList(compress(H, String))}`;
  }
  if (mStep) {
    const every = `Every ${mStep} minutes`;
    if (allH) return every;
    if (H.length === 1) return `${every} from ${clock(H[0]!, 0, cycle)} through ${clock(H[0]!, M[M.length - 1]!, cycle)}`;
    if (isRun(H)) return `${every} from ${clock(H[0]!, 0, cycle)} through ${clock(H[H.length - 1]!, M[M.length - 1]!, cycle)}`;
    return `${every} during hours ${joinList(compress(H, String))}`;
  }
  if (M.length === 1) {
    const m = M[0]!;
    if (allH) return m === 0 ? "Every hour, on the hour" : `At ${m} minutes past every hour`;
    if (hStep) {
      const times = H.map((h) => clock(h, m, cycle));
      return `Every ${hStep} hours${times.length <= 6 ? ` (${joinList(times)})` : m === 0 ? ", on the hour" : ` at ${m} minutes past`}`;
    }
    if (H.length <= 6) return `At ${joinList(H.map((h) => clock(h, m, cycle)))}`;
    if (isRun(H)) return `Every hour from ${clock(H[0]!, m, cycle)} through ${clock(H[H.length - 1]!, m, cycle)}`;
    return `At ${m} minutes past hours ${joinList(compress(H, String))}`;
  }
  if (M.length * H.length <= 6) {
    const times: string[] = [];
    for (const h of H) for (const m of M) times.push(clock(h, m, cycle));
    return `At ${joinList(times)}`;
  }
  const minutes = `minute${M.length > 1 ? "s" : ""} ${joinList(compress(M, String))}`;
  if (allH) return `At ${minutes} of every hour`;
  if (isRun(H)) return `At ${minutes} of every hour from ${hourSpan()}`;
  return `At ${minutes} past hour${H.length > 1 ? "s" : ""} ${joinList(compress(H, String))}`;
}

function weekdayPhrase(dow: number[]): string {
  const key = dow.join(",");
  if (key === "1,2,3,4,5") return "on weekdays";
  if (key === "0,6") return "on weekends";
  // Read Monday-first so 1-6 and Sunday make sense together.
  const ordered = [...dow].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const mondayFirst = ordered.map((d) => (d + 6) % 7);
  if (ordered.length > 2 && isRun(mondayFirst)) return `${WEEKDAY_NAMES[ordered[0]!]} through ${WEEKDAY_NAMES[ordered[ordered.length - 1]!]}`;
  return `on ${joinList(ordered.map((d) => WEEKDAY_NAMES[d]!))}`;
}

/** "a Monday", "a Monday or Friday", "a weekday": what a single day must be. */
function weekdayNoun(dow: number[]): string {
  const key = dow.join(",");
  if (key === "1,2,3,4,5") return "a weekday";
  if (key === "0,6") return "a weekend day";
  const ordered = [...dow].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return `a ${joinList(ordered.map((d) => WEEKDAY_NAMES[d]!), "or")}`;
}

function monthDayPhrase(dom: number[]): string {
  const step = stepFrom(dom, 1, 31);
  if (step) return `on every ${ordinal(step)} day of the month, from the 1st`;
  if (dom.length > 2 && isRun(dom)) return `on the ${ordinal(dom[0]!)} through the ${ordinal(dom[dom.length - 1]!)} of the month`;
  return `on the ${joinList(compress(dom, ordinal, " through the "))} of the month`;
}

function monthPhrase(months: number[]): string {
  if (months.length === 12) return "";
  const step = stepFrom(months, 1, 12);
  const names = months.map((m) => MONTH_NAMES[m - 1]!);
  if (step) return `every ${step} months (${joinList(names)})`;
  if (months.length > 2 && isRun(months)) return `from ${names[0]} through ${names[names.length - 1]}`;
  return `in ${joinList(names)}`;
}

/** One sentence that says when the schedule runs, e.g. "At 09:30 on weekdays" or "Every 15 minutes from 09:00 through 17:45". */
export function describeCron(s: CronSchedule, { hourCycle = 24 }: DescribeOptions = {}): string {
  const time = timePhrase(s, hourCycle);
  const allDom = s.dayOfMonth.length === 31;
  const allDow = s.dayOfWeek.length === 7;
  let day = "";
  if (!allDom && !allDow) {
    const dom = monthDayPhrase(s.dayOfMonth);
    const dow = weekdayPhrase(s.dayOfWeek);
    // Vixie: OR when both day fields are restricted, AND when one of them starts with *.
    day = s.domStar || s.dowStar ? `${dom}, when that day is ${weekdayNoun(s.dayOfWeek)}` : `${dom}, and ${dow.startsWith("on ") ? dow : `on ${dow}`}`;
  } else if (!allDom) day = s.dowStar ? monthDayPhrase(s.dayOfMonth) : "";
  // A full weekday (or day) range that does not start with * still joins with OR, so every day matches.
  else if (!allDow) day = s.domStar ? weekdayPhrase(s.dayOfWeek) : "";
  if (day && !day.startsWith("on ")) day = `on ${day}`;
  const month = monthPhrase(s.month);
  const parts = [time, day, month].filter(Boolean);
  if (parts.length === 1 && time.startsWith("At") && s.hour.length < 24) parts.push("every day");
  return parts.join(" ");
}

/** True when the schedule runs on both day rules (OR), which surprises people: worth a sentence under the field. */
export const usesDayOr = (s: CronSchedule) => !s.domStar && !s.dowStar && s.dayOfMonth.length < 31 && s.dayOfWeek.length < 7;
