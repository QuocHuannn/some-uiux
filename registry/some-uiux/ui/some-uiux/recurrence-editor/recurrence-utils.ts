import { addDays, dateKey, daysInMonth, isLeapYear, isRealDate, resolveWall, wallAt, wallMs, weekdayOf, zonedFormat, type Wall } from "../timezone-picker/zoned-time";

import { dateText } from "@/lib/some-uiux/utils";

/**
 * An RFC 5545 RRULE subset for repeating events: FREQ (DAILY, WEEKLY, MONTHLY, YEARLY), INTERVAL, BYDAY (with ordinals
 * in monthly and yearly rules), BYMONTHDAY (negative counts from the month's end), BYMONTH, BYSETPOS, WKST, COUNT and
 * UNTIL. X- parts are kept as written. Occurrences keep the start's wall-clock time in the event's zone; a time skipped
 * by a spring-forward moves forward by the gap, and a repeated time takes its first pass, as RFC 5545 asks.
 */

export type Frequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type WeekdayCode = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";

export interface ByDay {
  day: WeekdayCode;
  /** 1 = first, -1 = last … Only in monthly and yearly rules. */
  n?: number;
}

export interface RRule {
  freq: Frequency;
  interval: number;
  byDay: ByDay[];
  byMonthDay: number[];
  byMonth: number[];
  bySetPos: number[];
  count?: number;
  /** UNTIL as written: YYYYMMDD, YYYYMMDDTHHMMSS (the event's zone) or YYYYMMDDTHHMMSSZ (UTC). */
  until?: string;
  wkst?: WeekdayCode;
  /** X- parts, kept verbatim and in order. */
  extra: [string, string][];
}

export type RRuleParse = { ok: true; rule: RRule; notes: string[] } | { ok: false; message: string; part?: string };

/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/recurrence.ts @e12e427: the RRULE subset, unknown parts kept on round trip, monthly choices and summary wording. Rewritten: strict validation with plain-word errors, period-by-period expansion (BYSETPOS, WKST, yearly ordinals), wall-clock occurrences across DST in a chosen zone. */

export const FREQUENCIES: Frequency[] = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];
/** Monday first, as RFC 5545 defaults WKST. */
export const WEEKDAY_CODES: WeekdayCode[] = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
export const WEEKDAY_LABELS: Record<WeekdayCode, string> = { MO: "Monday", TU: "Tuesday", WE: "Wednesday", TH: "Thursday", FR: "Friday", SA: "Saturday", SU: "Sunday" };
export const MONTH_LABELS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const UNIT: Record<Frequency, string> = { DAILY: "day", WEEKLY: "week", MONTHLY: "month", YEARLY: "year" };

/** JS weekday (0 = Sunday) of a code. */
export const jsWeekday = (code: WeekdayCode) => (WEEKDAY_CODES.indexOf(code) + 1) % 7;
/** Code of a JS weekday (0 = Sunday). */
export const weekdayCode = (js: number) => WEEKDAY_CODES[(js + 6) % 7]!;

const SUBDAILY: Record<string, true> = { HOURLY: true, MINUTELY: true, SECONDLY: true };
const UNSUPPORTED: Record<string, string> = {
  BYHOUR: "BYHOUR isn't supported here: the time of day comes from the start.",
  BYMINUTE: "BYMINUTE isn't supported here: the time of day comes from the start.",
  BYSECOND: "BYSECOND isn't supported here: the time of day comes from the start.",
  BYWEEKNO: "BYWEEKNO (ISO week numbers) isn't supported by this editor.",
  BYYEARDAY: "BYYEARDAY isn't supported by this editor; use BYMONTH with BYMONTHDAY.",
  RSCALE: "RSCALE (non-Gregorian calendars) isn't supported by this editor.",
  SKIP: "SKIP (RFC 7529) isn't supported by this editor.",
};

const ordinalWord = (n: number) => {
  const t = n % 100;
  return `${n}${t >= 11 && t <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
};

/** "first", "2nd", "last", "second to last" … for BYDAY / BYSETPOS positions. */
export function positionWord(n: number): string {
  if (n === -1) return "last";
  if (n === -2) return "second to last";
  if (n < 0) return `${ordinalWord(-n)} to last`;
  return n === 1 ? "first" : ordinalWord(n);
}

export function joinWords(items: string[], conj = "and"): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${conj} ${items[items.length - 1]}`;
}

function intList(text: string, key: string, check: (n: number) => string | null): { values?: number[]; error?: string } {
  const values: number[] = [];
  for (const raw of text.split(",")) {
    const t = raw.trim();
    if (!/^[+-]?\d+$/.test(t)) return { error: `${key}=${text}: “${t}” isn't a whole number.` };
    const n = Number(t);
    const bad = check(n);
    if (bad) return { error: bad };
    if (!values.includes(n)) values.push(n);
  }
  return { values };
}

/** Reads an UNTIL value to check it; null when it is malformed or not a real date, with the reason. */
export function untilProblem(text: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(text);
  if (!m) return `UNTIL needs a date like 20270331 or a time like 20270331T165959Z; “${text}” isn't one.`;
  const y = +m[1]!;
  const mo = +m[2]!;
  const d = +m[3]!;
  if (mo < 1 || mo > 12) return `UNTIL ${text}: month ${mo} doesn't exist.`;
  if (!isRealDate(y, mo, d)) return `UNTIL ${text}: ${MONTH_LABELS[mo - 1]} ${y} has ${daysInMonth(y, mo)} days.`;
  if (m[4] && (+m[4] > 23 || +m[5]! > 59 || +m[6]! > 59)) return `UNTIL ${text}: ${m[4]}:${m[5]}:${m[6]} isn't a time of day.`;
  return null;
}

/** Parses an RRULE (with or without the "RRULE:" prefix). Errors say which part is wrong and why, in plain words. */
export function parseRRule(text: string | null | undefined): RRuleParse {
  const notes: string[] = [];
  let body = (text ?? "").trim();
  if (/\r?\n/.test(body)) {
    const lines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rr = lines.find((l) => /^RRULE:/i.test(l));
    if (!rr) return { ok: false, message: "Several lines but no RRULE: line. Paste the line that starts with RRULE:." };
    const others = lines.filter((l) => l !== rr).map((l) => l.split(/[;:]/)[0]!.toUpperCase());
    if (others.length) notes.push(`${joinWords([...new Set(others)])} ${others.length === 1 ? "is" : "are"} left out: the start and skipped dates have their own fields.`);
    body = rr;
  }
  body = body.replace(/^RRULE:/i, "").trim();
  if (!body) return { ok: false, message: "Write a rule like FREQ=WEEKLY;BYDAY=MO,WE." };

  const parts = new Map<string, string>();
  const extra: [string, string][] = [];
  for (const raw of body.split(";")) {
    const piece = raw.trim();
    if (!piece) continue;
    const eq = piece.indexOf("=");
    if (eq <= 0 || eq === piece.length - 1) return { ok: false, message: `“${piece}” needs a name and a value, like BYDAY=MO.`, part: piece };
    const key = piece.slice(0, eq).trim().toUpperCase();
    const value = piece.slice(eq + 1).trim();
    if (key.startsWith("X-")) {
      extra.push([key, value]);
      continue;
    }
    if (parts.has(key)) return { ok: false, message: `${key} appears twice; keep one.`, part: key };
    parts.set(key, value);
  }

  const freqText = parts.get("FREQ")?.toUpperCase();
  if (!freqText) return { ok: false, message: "Every rule needs FREQ: DAILY, WEEKLY, MONTHLY or YEARLY.", part: "FREQ" };
  if (SUBDAILY[freqText]) return { ok: false, message: `FREQ=${freqText} repeats within a day; this editor repeats by day, week, month or year. For times within a day, use a cron schedule.`, part: "FREQ" };
  if (!FREQUENCIES.includes(freqText as Frequency)) return { ok: false, message: `“${freqText}” isn't a frequency: use DAILY, WEEKLY, MONTHLY or YEARLY.`, part: "FREQ" };
  const freq = freqText as Frequency;

  for (const key of parts.keys()) {
    if (UNSUPPORTED[key]) return { ok: false, message: UNSUPPORTED[key]!, part: key };
    if (!["FREQ", "INTERVAL", "BYDAY", "BYMONTHDAY", "BYMONTH", "BYSETPOS", "COUNT", "UNTIL", "WKST"].includes(key)) return { ok: false, message: `“${key}” isn't an RRULE part. Custom parts start with X-.`, part: key };
  }

  const rule: RRule = { freq, interval: 1, byDay: [], byMonthDay: [], byMonth: [], bySetPos: [], extra };

  const whole = (key: "INTERVAL" | "COUNT") => {
    const v = parts.get(key);
    if (v === undefined) return { value: undefined };
    if (!/^\d+$/.test(v) || Number(v) < 1) return { error: `${key} must be a whole number of 1 or more; “${v}” isn't.` };
    return { value: Number(v) };
  };
  const interval = whole("INTERVAL");
  if (interval.error) return { ok: false, message: interval.error, part: "INTERVAL" };
  rule.interval = interval.value ?? 1;
  const count = whole("COUNT");
  if (count.error) return { ok: false, message: count.error, part: "COUNT" };
  rule.count = count.value;

  const until = parts.get("UNTIL");
  if (until !== undefined) {
    if (rule.count !== undefined) return { ok: false, message: "A rule ends with COUNT or UNTIL, not both.", part: "UNTIL" };
    const bad = untilProblem(until.toUpperCase());
    if (bad) return { ok: false, message: bad, part: "UNTIL" };
    rule.until = until.toUpperCase();
  }

  const byMonth = parts.get("BYMONTH");
  if (byMonth !== undefined) {
    const r = intList(byMonth, "BYMONTH", (n) => (n < 1 || n > 12 ? `BYMONTH=${n}: months run 1–12 (January is 1).` : null));
    if (r.error) return { ok: false, message: r.error, part: "BYMONTH" };
    rule.byMonth = r.values!.sort((a, b) => a - b);
  }

  const byMonthDay = parts.get("BYMONTHDAY");
  if (byMonthDay !== undefined) {
    if (freq === "WEEKLY") return { ok: false, message: "BYMONTHDAY can't be used with FREQ=WEEKLY; pick weekdays with BYDAY instead.", part: "BYMONTHDAY" };
    const r = intList(byMonthDay, "BYMONTHDAY", (n) => (n === 0 || n > 31 || n < -31 ? `BYMONTHDAY=${n}: days run 1–31, or -1 to -31 counting back from the month's end.` : null));
    if (r.error) return { ok: false, message: r.error, part: "BYMONTHDAY" };
    rule.byMonthDay = r.values!;
  }

  const byDay = parts.get("BYDAY");
  if (byDay !== undefined) {
    for (const raw of byDay.split(",")) {
      const t = raw.trim().toUpperCase();
      const m = /^([+-]?\d{1,2})?([A-Z]{2})$/.exec(t);
      if (!m || !WEEKDAY_CODES.includes(m[2] as WeekdayCode)) return { ok: false, message: `“${t}” isn't a weekday: use MO, TU, WE, TH, FR, SA or SU, with an optional position like 2TU or -1FR.`, part: "BYDAY" };
      const entry: ByDay = { day: m[2] as WeekdayCode };
      if (m[1] !== undefined) {
        const n = Number(m[1]);
        if (freq === "DAILY" || freq === "WEEKLY") return { ok: false, message: `A numbered weekday (${t}) only works with FREQ=MONTHLY or YEARLY.`, part: "BYDAY" };
        if (n === 0) return { ok: false, message: `“${t}”: positions start at 1 (or -1 for the last).`, part: "BYDAY" };
        const inYear = freq === "YEARLY" && rule.byMonth.length === 0;
        if (Math.abs(n) > (inYear ? 53 : 5)) return { ok: false, message: inYear ? `“${t}”: a year has at most 53 of each weekday.` : `“${t}”: no month has a ${positionWord(Math.abs(n))} ${WEEKDAY_LABELS[entry.day]}.`, part: "BYDAY" };
        entry.n = n;
      }
      if (!rule.byDay.some((d) => d.day === entry.day && d.n === entry.n)) rule.byDay.push(entry);
    }
  }

  const bySetPos = parts.get("BYSETPOS");
  if (bySetPos !== undefined) {
    if (!rule.byDay.length && !rule.byMonthDay.length && !rule.byMonth.length) return { ok: false, message: "BYSETPOS picks from the dates other BY parts make; add BYDAY or BYMONTHDAY.", part: "BYSETPOS" };
    const r = intList(bySetPos, "BYSETPOS", (n) => (n === 0 || Math.abs(n) > 366 ? `BYSETPOS=${n}: positions run 1–366 or -1 to -366.` : null));
    if (r.error) return { ok: false, message: r.error, part: "BYSETPOS" };
    rule.bySetPos = r.values!;
  }

  const wkst = parts.get("WKST")?.toUpperCase();
  if (wkst !== undefined) {
    if (!WEEKDAY_CODES.includes(wkst as WeekdayCode)) return { ok: false, message: `WKST=${wkst}: use a weekday code, like MO or SU.`, part: "WKST" };
    rule.wkst = wkst as WeekdayCode;
  }

  // A month list that can never hold the days asked for.
  if (rule.byMonth.length && rule.byMonthDay.length && rule.byMonthDay.every((d) => d > 0)) {
    const fits = rule.byMonth.some((mo) => rule.byMonthDay.some((d) => d <= daysInMonth(2024, mo)));
    if (!fits) {
      const days = joinWords(rule.byMonthDay.map(ordinalWord), "or");
      const months = rule.byMonth.map((mo) => MONTH_LABELS[mo - 1]!);
      return { ok: false, message: `${joinWords(months)} never ${months.length === 1 ? "has" : "have"} a ${days}, so this never happens.`, part: "BYMONTHDAY" };
    }
  }
  if (extra.length) notes.push(`${joinWords(extra.map(([k]) => k))} ${extra.length === 1 ? "is" : "are"} kept as written.`);
  return { ok: true, rule, notes };
}

/** The rule back as text, parts in a fixed order. */
export function formatRRule(rule: RRule, { prefix = false }: { prefix?: boolean } = {}): string {
  const p = [`FREQ=${rule.freq}`];
  if (rule.interval > 1) p.push(`INTERVAL=${rule.interval}`);
  if (rule.byMonth.length) p.push(`BYMONTH=${rule.byMonth.join(",")}`);
  if (rule.byDay.length) p.push(`BYDAY=${rule.byDay.map((d) => `${d.n ?? ""}${d.day}`).join(",")}`);
  if (rule.byMonthDay.length) p.push(`BYMONTHDAY=${rule.byMonthDay.join(",")}`);
  if (rule.bySetPos.length) p.push(`BYSETPOS=${rule.bySetPos.join(",")}`);
  if (rule.wkst) p.push(`WKST=${rule.wkst}`);
  if (rule.count) p.push(`COUNT=${rule.count}`);
  else if (rule.until) p.push(`UNTIL=${rule.until}`);
  for (const [k, v] of rule.extra) p.push(`${k}=${v}`);
  return `${prefix ? "RRULE:" : ""}${p.join(";")}`;
}

/* ── Expansion ── */

type Day = { year: number; month: number; day: number };

/** Dates of `month` matching BYDAY (ordinals count inside the month). */
function byDayInMonth(year: number, month: number, byDay: ByDay[]): number[] {
  const last = daysInMonth(year, month);
  const out = new Set<number>();
  for (const { day, n } of byDay) {
    const js = jsWeekday(day);
    const first = 1 + ((js - weekdayOf(year, month, 1) + 7) % 7);
    const all: number[] = [];
    for (let d = first; d <= last; d += 7) all.push(d);
    if (n === undefined) all.forEach((d) => out.add(d));
    else {
      const pick = n > 0 ? all[n - 1] : all[all.length + n];
      if (pick !== undefined) out.add(pick);
    }
  }
  return [...out];
}

/** Days of `month` from BYMONTHDAY (negatives from the end); days the month lacks are left out. */
function monthDays(year: number, month: number, list: number[]): number[] {
  const last = daysInMonth(year, month);
  return list.map((d) => (d > 0 ? d : last + d + 1)).filter((d) => d >= 1 && d <= last);
}

/** The dates one month contributes, before BYSETPOS. */
function datesInMonth(rule: RRule, year: number, month: number, start: Day): Day[] {
  let days: number[];
  if (rule.byMonthDay.length && rule.byDay.length) {
    const allowed = new Set(byDayInMonth(year, month, rule.byDay));
    days = monthDays(year, month, rule.byMonthDay).filter((d) => allowed.has(d));
  } else if (rule.byMonthDay.length) days = monthDays(year, month, rule.byMonthDay);
  else if (rule.byDay.length) days = byDayInMonth(year, month, rule.byDay);
  else days = start.day <= daysInMonth(year, month) ? [start.day] : [];
  return [...new Set(days)].sort((a, b) => a - b).map((day) => ({ year, month, day }));
}

/** Dates of a whole year matching BYDAY with ordinals counted inside the year (yearly rules without BYMONTH). */
function byDayInYear(year: number, byDay: ByDay[]): Day[] {
  const out: Day[] = [];
  const total = isLeapYear(year) ? 366 : 365;
  for (const { day, n } of byDay) {
    const js = jsWeekday(day);
    const firstOffset = (js - weekdayOf(year, 1, 1) + 7) % 7;
    const all: number[] = [];
    for (let i = firstOffset; i < total; i += 7) all.push(i);
    const picks = n === undefined ? all : [n > 0 ? all[n - 1] : all[all.length + n]].filter((v): v is number => v !== undefined);
    for (const i of picks) out.push(addDays({ year, month: 1, day: 1 }, i));
  }
  return out;
}

function applySetPos(dates: Day[], setPos: number[]): Day[] {
  if (!setPos.length) return dates;
  const picked = new Set<number>();
  for (const pos of setPos) {
    const i = pos > 0 ? pos - 1 : dates.length + pos;
    if (i >= 0 && i < dates.length) picked.add(i);
  }
  return [...picked].sort((a, b) => a - b).map((i) => dates[i]!);
}

const sortDays = (list: Day[]) => {
  const seen = new Set<string>();
  return list
    .filter((d) => {
      const k = dateKey(d);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => wallMs(a) - wallMs(b));
};

/** The dates of period `k` (0 = the period holding the start), in order, BYSETPOS applied. */
function periodDates(rule: RRule, start: Day, k: number): Day[] {
  const step = k * rule.interval;
  const monthOk = (m: number) => !rule.byMonth.length || rule.byMonth.includes(m);
  const filterDay = (d: Day) => {
    if (!monthOk(d.month)) return false;
    if (rule.byMonthDay.length && !monthDays(d.year, d.month, rule.byMonthDay).includes(d.day)) return false;
    if (rule.byDay.length && !rule.byDay.some((b) => jsWeekday(b.day) === weekdayOf(d.year, d.month, d.day))) return false;
    return true;
  };
  let dates: Day[] = [];
  if (rule.freq === "DAILY") {
    const d = addDays(start, step);
    dates = filterDay(d) ? [d] : [];
  } else if (rule.freq === "WEEKLY") {
    const wkst = jsWeekday(rule.wkst ?? "MO");
    const back = (weekdayOf(start.year, start.month, start.day) - wkst + 7) % 7;
    const weekStart = addDays(start, -back + step * 7);
    const wanted = rule.byDay.length ? rule.byDay.map((b) => jsWeekday(b.day)) : [weekdayOf(start.year, start.month, start.day)];
    for (let i = 0; i < 7; i++) {
      const d = addDays(weekStart, i);
      if (wanted.includes(weekdayOf(d.year, d.month, d.day)) && monthOk(d.month)) dates.push(d);
    }
  } else if (rule.freq === "MONTHLY") {
    const index = start.month - 1 + step;
    const year = start.year + Math.floor(index / 12);
    const month = (index % 12) + 1;
    if (monthOk(month)) dates = datesInMonth(rule, year, month, start);
  } else {
    const year = start.year + step;
    if (rule.byMonth.length) for (const m of rule.byMonth) dates.push(...datesInMonth(rule, year, m, start));
    else if (rule.byDay.length && !rule.byMonthDay.length) dates = byDayInYear(year, rule.byDay);
    else if (rule.byMonthDay.length) for (let m = 1; m <= 12; m++) dates.push(...datesInMonth(rule, year, m, start));
    else if (isRealDate(year, start.month, start.day)) dates = [{ year, month: start.month, day: start.day }];
    dates = sortDays(dates);
  }
  return applySetPos(dates, rule.bySetPos);
}

/** The UNTIL bound as an instant in `zone`, inclusive. A date-only UNTIL runs to the end of that day. */
export function untilInstant(until: string, zone: string): number {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(until)!;
  const w: Wall = { year: +m[1]!, month: +m[2]!, day: +m[3]!, hour: m[4] ? +m[4] : 23, minute: m[5] ? +m[5] : 59, second: m[6] ? +m[6] : 59 };
  if (m[7]) return wallMs(w);
  const r = resolveWall(w, zone);
  return r.kind === "gap" ? r.shifted : r.kind === "ambiguous" ? r.later : r.at;
}

/** UNTIL text for "ends on `date`": the end of that day in `zone`, written in UTC as RFC 5545 asks when the start has a zone. */
export function untilForDate(date: Day, zone: string): string {
  const at = untilInstant(`${dateKey(date).replace(/-/g, "")}`, zone);
  return new Date(at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export interface Occurrence {
  /** The instant, ms since the epoch. */
  at: number;
  /** The planned wall time (the start's time on this date). */
  planned: Wall;
  /** The wall clock at `at`; differs from `planned` only when a spring-forward skipped the planned time. */
  wall: Wall;
  /** "shifted": the time did not exist, so it moved forward by the gap. "first": the time happened twice and this is the first. */
  dst?: "shifted" | "first";
  /** On a skipped date (EXDATE). Still counted by COUNT, as RFC 5545 counts before removing exceptions. */
  skipped?: boolean;
  /** 1-based position in the series. */
  index: number;
}

export interface OccurrenceOptions {
  /** The first occurrence's wall time, in `timeZone`. */
  start: Wall;
  timeZone: string;
  /** Up to this many occurrences that are not skipped. */
  limit: number;
  /** Skipped dates as "YYYY-MM-DD". */
  exdates?: readonly string[];
  /** Only occurrences after this instant are returned (they are still counted). */
  after?: number;
  /** How far to look, in years. Default 400 (a whole Gregorian cycle). */
  years?: number;
}

export interface OccurrenceResult {
  items: Occurrence[];
  /** The series has no more occurrences (COUNT or UNTIL reached, or nothing matches). */
  ended: boolean;
  /** No occurrence at all within the horizon. */
  never: boolean;
  /** Whether the start itself is an occurrence. RFC 5545 leaves a start off the rule undefined; we leave it out. */
  startFits: boolean;
}

/** Expands the rule period by period. Times are the start's wall time in the zone. */
export function expandRRule(rule: RRule, { start, timeZone, limit, exdates = [], after = -Infinity, years = 400 }: OccurrenceOptions): OccurrenceResult {
  const items: Occurrence[] = [];
  const skip = new Set(exdates);
  const untilAt = rule.until ? untilInstant(rule.until, timeZone) : Infinity;
  const startDay: Day = { year: start.year, month: start.month, day: start.day };
  const startMs = wallMs(startDay);
  const lastYear = start.year + years;
  let produced = 0;
  let shown = 0;
  let startFits = false;
  // A skipped calendar day shifted by RFC 5545 lands on the next day's time: one instant is one occurrence.
  let lastAt = -Infinity;
  for (let k = 0; ; k++) {
    const dates = periodDates(rule, startDay, k);
    const probe = dates[0] ?? null;
    for (const d of dates) {
      if (wallMs(d) < startMs) continue;
      const planned: Wall = { ...d, hour: start.hour, minute: start.minute, second: start.second };
      const r = resolveWall(planned, timeZone);
      const at = r.kind === "gap" ? r.shifted : r.at;
      if (at <= lastAt) continue;
      lastAt = at;
      if (at > untilAt) return { items, ended: true, never: produced === 0, startFits };
      produced++;
      if (dateKey(d) === dateKey(startDay)) startFits = true;
      const skipped = skip.has(dateKey(d));
      if (at > after) {
        items.push({ at, planned, wall: r.kind === "gap" ? wallAt(at, timeZone) : planned, dst: r.kind === "gap" ? "shifted" : r.kind === "ambiguous" ? "first" : undefined, skipped: skipped || undefined, index: produced });
        if (!skipped) shown++;
      }
      if (rule.count && produced >= rule.count) return { items, ended: true, never: false, startFits };
      if (shown >= limit) return { items, ended: false, never: false, startFits };
    }
    // Periods move forward; stop once a whole period lies past the horizon.
    const periodYear = probe ? probe.year : rule.freq === "YEARLY" ? start.year + k * rule.interval : addDays(startDay, k * rule.interval * (rule.freq === "WEEKLY" ? 7 : rule.freq === "MONTHLY" ? 28 : 1)).year;
    if (periodYear > lastYear) return { items, ended: true, never: produced === 0, startFits };
  }
}

/* ── Plain-English summary ── */

const isWorkweek = (byDay: ByDay[]) => byDay.length === 5 && byDay.every((d) => d.n === undefined) && ["MO", "TU", "WE", "TH", "FR"].every((c) => byDay.some((d) => d.day === c));
const isWeekend = (byDay: ByDay[]) => byDay.length === 2 && byDay.every((d) => d.n === undefined) && ["SA", "SU"].every((c) => byDay.some((d) => d.day === c));

function dayNames(byDay: ByDay[], conj = "and") {
  return joinWords(WEEKDAY_CODES.filter((c) => byDay.some((d) => d.day === c)).map((c) => WEEKDAY_LABELS[c]), conj);
}

function monthDayWords(list: number[]) {
  return joinWords(list.map((d) => (d > 0 ? `the ${ordinalWord(d)}` : d === -1 ? "the last day" : `the ${positionWord(d)} day`)));
}

/** The "on …" part for one month's worth of days. */
function daysPart(rule: RRule, start: Wall): string {
  if (rule.bySetPos.length) {
    const pos = joinWords(rule.bySetPos.map(positionWord));
    const what = isWorkweek(rule.byDay) ? "weekday" : isWeekend(rule.byDay) ? "weekend day" : rule.byDay.length ? dayNames(rule.byDay, "or") : "day";
    return `on the ${pos} ${what}`;
  }
  if (rule.byMonthDay.length && rule.byDay.length) {
    if (rule.byMonthDay.length === 1 && rule.byMonthDay[0]! > 0 && rule.byDay.every((d) => d.n === undefined)) return `on ${dayNames(rule.byDay, "or")} the ${ordinalWord(rule.byMonthDay[0]!)}`;
    return `on ${monthDayWords(rule.byMonthDay)}, when it falls on a ${dayNames(rule.byDay, "or")}`;
  }
  if (rule.byMonthDay.length) return `on ${monthDayWords(rule.byMonthDay)}`;
  if (rule.byDay.length) {
    const numbered = rule.byDay.filter((d) => d.n !== undefined);
    const plain = rule.byDay.filter((d) => d.n === undefined);
    const words = [...numbered.map((d) => `the ${positionWord(d.n!)} ${WEEKDAY_LABELS[d.day]}`), ...(plain.length ? [`every ${dayNames(plain)}`] : [])];
    return `on ${joinWords(words)}`;
  }
  return `on the ${ordinalWord(start.day)}`;
}

export interface SummaryOptions {
  start: Wall;
  timeZone: string;
  hourCycle?: 12 | 24;
  locale?: string;
}

function clock(w: Wall, cycle: 12 | 24) {
  const mm = String(w.minute).padStart(2, "0");
  return cycle === 24 ? `${String(w.hour).padStart(2, "0")}:${mm}` : `${w.hour % 12 || 12}:${mm} ${w.hour < 12 ? "AM" : "PM"}`;
}

/** One sentence: "Every 2 weeks on Monday and Thursday at 09:00, 10 times". */
export function describeRRule(input: RRule, { start, timeZone, hourCycle = 24, locale = "en-GB" }: SummaryOptions): string {
  // BYSETPOS reads as "the last weekday" only when it picks from one month's weekdays. Any other set (month days, a
  // week, several months of a year) is described in full and the pick is added after it.
  const pickInMonth = input.byDay.length > 0 && !input.byMonthDay.length && (input.freq === "MONTHLY" || (input.freq === "YEARLY" && input.byMonth.length === 1));
  const pickAfter = input.bySetPos.length > 0 && !pickInMonth;
  const rule = pickAfter ? { ...input, bySetPos: [] } : input;
  const n = rule.interval;
  const every = n === 1 ? `Every ${UNIT[rule.freq]}` : `Every ${n} ${UNIT[rule.freq]}s`;
  let text: string;
  if (rule.freq === "DAILY") {
    if (isWorkweek(rule.byDay) && n === 1 && !rule.byMonthDay.length) text = "Every weekday";
    else {
      // Both day parts limit each other ("on Friday the 13th"), so they are read together, never as two "on"s.
      text = rule.byMonthDay.length ? `${every} ${daysPart(rule, start)}` : rule.byDay.length ? `${every} on ${dayNames(rule.byDay, "or")}` : every;
    }
  } else if (rule.freq === "WEEKLY") {
    if (isWorkweek(rule.byDay) && !rule.bySetPos.length) text = n === 1 ? "Every weekday" : `${every} on weekdays`;
    else if (rule.bySetPos.length) text = `${every} ${daysPart(rule, start)}`;
    else text = `${every} on ${rule.byDay.length ? dayNames(rule.byDay) : WEEKDAY_LABELS[weekdayCode(weekdayOf(start.year, start.month, start.day))]}`;
  } else if (rule.freq === "MONTHLY") {
    text = `${every} ${daysPart(rule, start)}`;
  } else {
    const months = rule.byMonth.map((m) => MONTH_LABELS[m - 1]!);
    if (!rule.byMonth.length && !rule.byDay.length && !rule.byMonthDay.length) text = `${every} on ${start.day} ${MONTH_LABELS[start.month - 1]}`;
    else if (!rule.byMonth.length) {
      const yearly = rule.byDay.length && !rule.byMonthDay.length && !rule.bySetPos.length;
      text = yearly ? `${every} ${daysPart(rule, start)} of the year` : `${every}, every month ${daysPart(rule, start)}`;
    } else if (!rule.byDay.length && !rule.byMonthDay.length && !rule.bySetPos.length) text = `${every} on the ${ordinalWord(start.day)} of ${joinWords(months)}`;
    else text = `${every} ${daysPart(rule, start)} of ${joinWords(months)}`;
  }
  if (rule.byMonth.length && rule.freq !== "YEARLY") text += ` in ${joinWords(rule.byMonth.map((m) => MONTH_LABELS[m - 1]!))}`;
  text += ` at ${clock(start, hourCycle)}`;
  if (pickAfter) text += `, only the ${joinWords(input.bySetPos.map(positionWord))} of those dates each ${UNIT[rule.freq]}`;
  if (rule.count) text += rule.count === 1 ? ", once" : `, ${rule.count} times`;
  else if (rule.until) text += `, until ${dateText(zonedFormat(timeZone, { weekday: "short", day: "numeric", month: "short", year: "numeric" }, locale), untilInstant(rule.until, timeZone))}`;
  return text;
}

/** Calendar facts worth a line under the summary: months the rule skips, leap-year-only dates. */
export function calendarNotes(rule: RRule, start: Wall): string[] {
  const notes: string[] = [];
  // A day counted from the end (-1 is the last day) lands in every month, so no month is skipped.
  if (rule.byMonthDay.some((d) => d < 0)) return notes;
  const fixedDay = !rule.byDay.length && !rule.bySetPos.length ? (rule.byMonthDay.length ? Math.min(...rule.byMonthDay.filter((d) => d > 0)) : start.day) : null;
  if (fixedDay === null || !Number.isFinite(fixedDay)) return notes;
  if (rule.freq === "MONTHLY" || (rule.freq === "YEARLY" && rule.byMonthDay.length && !rule.byMonth.length)) {
    const months = (rule.byMonth.length ? rule.byMonth : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).filter((m) => fixedDay > daysInMonth(2023, m));
    if (fixedDay === 29 && months.length === 1 && months[0] === 2) notes.push("Skips February except in leap years.");
    else if (months.length) notes.push(`Skips ${joinWords(months.map((m) => MONTH_LABELS[m - 1]!))}, which ${months.length === 1 ? "has" : "have"} no ${ordinalWord(fixedDay)}. Use “last day” to land in every month.`);
  }
  const yearlyFeb29 = rule.freq === "YEARLY" && fixedDay === 29 && (rule.byMonth.length ? rule.byMonth.every((m) => m === 2) : !rule.byMonthDay.length && start.month === 2);
  if (yearlyFeb29) notes.push("29 February only comes in leap years, so this happens once every four years.");
  return notes;
}
