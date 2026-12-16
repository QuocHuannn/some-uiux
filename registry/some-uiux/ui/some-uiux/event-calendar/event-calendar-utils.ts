/* Pure helpers for the event calendar: days on the clock of a time zone, event layout, snapping and a few words for cron. No React, no date library. */
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";

export const MIN = 60_000;

export type EventStatus = "scheduled" | "running" | "done" | "failed";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay?: boolean;
  /** "run", "meeting", "deadline"... Free text; "run" events show a run status in the detail card. */
  kind?: string;
  status?: EventStatus;
  /** The agent that runs it. */
  agent?: string;
  calendarId?: string;
  /** Overrides the colour of its calendar. Any CSS colour. */
  color?: string;
  /** false locks it against drag and resize. Finished runs (done, failed) are locked unless this is true. */
  editable?: boolean;
  /** A cron expression, shown in words in the detail card. */
  cron?: string;
  /** Not settled yet, like an invitation nobody has answered: drawn with a dashed outline and read as "not answered yet". */
  tentative?: boolean;
  /** How long a finished run took, in ms. */
  durationMs?: number;
  /** What a finished run cost, in dollars. */
  cost?: number;
}

export interface CalendarSource {
  id: string;
  name: string;
  /** Any CSS colour. */
  color: string;
}

export interface EventDraft {
  title: string;
  start: Date;
  end: Date;
  allDay?: boolean;
  calendarId?: string;
  agent?: string;
}

export type CreateSource = "drag" | "click" | "keyboard";
export type ChangeKind = "move" | "resize-start" | "resize-end";
export type CalendarView = "day" | "week" | "month" | "agenda";

/* ── Days on a zone's clock ── */

export interface Ymd {
  y: number;
  m: number;
  d: number;
}

export const ymdOf = (t: Date | number, tz: string): Ymd => {
  const w = wallTime(t, tz);
  return { y: w.year, m: w.month, d: w.day };
};
export function addDays(v: Ymd, n: number): Ymd {
  const t = new Date(Date.UTC(v.y, v.m - 1, v.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
export const sameDay = (a: Ymd, b: Ymd) => a.y === b.y && a.m === b.m && a.d === b.d;
export const dayKey = (v: Ymd) => `${v.y}-${v.m}-${v.d}`;
/** The instant the day starts at. */
export const dayStart = (tz: string, v: Ymd) => zonedInstant(tz, v.y, v.m, v.d);
/** The weekday of a day, 0 Sunday to 6 Saturday. */
export const weekdayOf = (v: Ymd) => new Date(Date.UTC(v.y, v.m - 1, v.d)).getUTCDay();
export const startOfWeek = (v: Ymd, weekStartsOn: number) => addDays(v, -((weekdayOf(v) - weekStartsOn + 7) % 7));
/** Whole days from a to b (b later = positive). */
export const diffDays = (a: Ymd, b: Ymd) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
/** Minutes a day lasts: 1440, or 1380 and 1500 across a clock change. */
export const dayMinutes = (tz: string, v: Ymd) => Math.round((dayStart(tz, addDays(v, 1)).getTime() - dayStart(tz, v).getTime()) / MIN);
/** The month grid: whole weeks from the one holding the 1st to the one holding the last day. */
export function monthWeeks(v: Ymd, weekStartsOn: number): Ymd[][] {
  const first = { y: v.y, m: v.m, d: 1 };
  const last = addDays({ y: v.y, m: v.m + 1, d: 1 }, -1);
  const from = startOfWeek(first, weekStartsOn);
  const n = Math.ceil((diffDays(from, last) + 1) / 7);
  return Array.from({ length: n }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(from, w * 7 + i)));
}

/* ── Formatting ── */

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(key: string, locale: string | undefined, tz: string, o: Intl.DateTimeFormatOptions) {
  const k = `${key}|${locale}|${tz}`;
  let f = cache.get(k);
  if (!f) cache.set(k, (f = new Intl.DateTimeFormat(locale, { timeZone: tz, ...o })));
  return f;
}
export const fmtTime = (t: Date, tz: string, locale?: string) => fmt("t", locale, tz, { hour: "numeric", minute: "2-digit" }).format(t);
export const fmtHour = (t: Date, tz: string, locale?: string) => fmt("h", locale, tz, { hour: "numeric" }).format(t);
export const fmtLong = (t: Date, tz: string, locale?: string) => fmt("l", locale, tz, { weekday: "long", month: "long", day: "numeric" }).format(t);
export const fmtAgenda = (t: Date, tz: string, locale?: string) => fmt("a", locale, tz, { weekday: "long", month: "short", day: "numeric" }).format(t);
export const fmtMonth = (t: Date, tz: string, locale?: string) => fmt("m", locale, tz, { month: "long", year: "numeric" }).format(t);
export const fmtMonthShort = (t: Date, tz: string, locale?: string) => fmt("ms", locale, tz, { month: "short" }).format(t);
export const fmtWeekday = (t: Date, tz: string, locale?: string) => fmt("w", locale, tz, { weekday: "short" }).format(t);
export const fmtFull = (t: Date, tz: string, locale?: string) => fmt("f", locale, tz, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(t);

export function formatDuration(ms: number): string {
  const m = Math.max(1, Math.round(ms / MIN));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

/** A cron expression in words, for the usual shapes (minute hour * * weekday); anything else is shown as written. */
export function cronWords(cron: string): string {
  const [mi, h, dom, mon, dow] = cron.trim().split(/\s+/);
  const clock = (hh: string, mm: string) => {
    const hour = Number(hh);
    const minute = Number(mm);
    if (![hour, minute].every(Number.isInteger)) return null;
    return `${hour % 12 === 0 ? 12 : hour % 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
  };
  const at = h !== undefined && mi !== undefined ? clock(h, mi) : null;
  if (!at || dom !== "*" || mon !== "*" || dow === undefined) return cron;
  if (dow === "*") return `Every day at ${at}`;
  if (dow === "1-5") return `Weekdays at ${at}`;
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const one = names[Number(dow) % 7];
  return Number.isInteger(Number(dow)) && one ? `Every ${one} at ${at}` : cron;
}

/* ── Layout ── */

export interface Placed<T> {
  item: T;
  /** Column in its cluster of overlapping events, and how many columns the cluster has. */
  col: number;
  cols: number;
}

/** Events that overlap in time sit side by side: each takes a column, and a cluster shares the width. */
export function placeOverlaps<T extends { start: number; end: number }>(items: T[]): Placed<T>[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Placed<T>[] = [];
  let cluster: Placed<T>[] = [];
  let colEnds: number[] = [];
  let clusterEnd = -Infinity;
  const flush = () => {
    for (const p of cluster) p.cols = colEnds.length;
    out.push(...cluster);
    cluster = [];
    colEnds = [];
  };
  for (const item of sorted) {
    if (item.start >= clusterEnd && cluster.length) flush();
    let col = colEnds.findIndex((end) => end <= item.start);
    if (col < 0) col = colEnds.length;
    colEnds[col] = item.end;
    clusterEnd = Math.max(clusterEnd, item.end);
    cluster.push({ item, col, cols: 1 });
  }
  flush();
  return out;
}

/** Snap minutes to a step. */
export const snapTo = (minutes: number, step: number, mode: "round" | "floor" | "ceil" = "round") => Math[mode](minutes / step) * step;

export const isLocked = (e: CalendarEvent) => (e.editable !== undefined ? !e.editable : e.status === "done" || e.status === "failed");

export const STATUS_WORD: Record<EventStatus, string> = { scheduled: "Scheduled", running: "Running", done: "Done", failed: "Failed" };
export const STATUS_DOT: Record<EventStatus, string> = {
  scheduled: "var(--muted-foreground)",
  running: "var(--color-amber-500, #f59e0b)",
  done: "var(--color-emerald-500, #10b981)",
  failed: "var(--color-red-500, #ef4444)",
};

export const FALLBACK_COLOR = "var(--color-indigo-500, #6366f1)";
