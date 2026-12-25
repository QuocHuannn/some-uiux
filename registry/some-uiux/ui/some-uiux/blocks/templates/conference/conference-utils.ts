/** @registry part-of="template-conference" */
/** Clock, clash, calendar file and order maths for the conference page. No React in here. */
import { parseWall, resolveWall, wallAt } from "@/components/ui/some-uiux/timezone-picker/zoned-time";
import { dateText } from "@/lib/some-uiux/utils";
import type { Conference, Session, Ticket } from "./conference-data";

/** "10:30" → 630. */
export const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const pad = (n: number) => String(n).padStart(2, "0");
const DAY = 86_400_000;
const dateOf = (day: string) => Date.parse(`${day}T00:00:00Z`);
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Start and end in minutes after midnight of the session's day. "23:00" to "01:00" ends at 1500, on the next day. */
export const startOf = (s: Session) => minutes(s.start);
export const endOf = (s: Session) => minutes(s.end) + (minutes(s.end) < minutes(s.start) ? 1440 : 0);

/** The instant a venue wall time names. `at` is minutes after midnight of `day`, and may run into the next one. */
export function instantOf(day: string, at: number, zone: string): number {
  const wall = parseWall(`${isoDay(dateOf(day) + Math.floor(at / 1440) * DAY)}T${pad(Math.floor(at / 60) % 24)}:${pad(at % 60)}`);
  return wall ? resolveWall(wall, zone).at : Number.NaN;
}

export interface Reading {
  time: string;
  /** Days ahead of (+1) or behind (-1) the venue's date. */
  shift: number;
}

/** A venue time as it reads in `zone`. */
export function readIn(day: string, at: number, venue: string, zone: string): Reading {
  if (zone === venue) return { time: `${pad(Math.floor(at / 60) % 24)}:${pad(at % 60)}`, shift: Math.floor(at / 1440) };
  const w = wallAt(instantOf(day, at, venue), zone);
  return { time: `${pad(w.hour)}:${pad(w.minute)}`, shift: Math.round((Date.UTC(w.year, w.month - 1, w.day) - dateOf(day)) / DAY) };
}

/** The day `shift` days from `day`. */
export const dayAfter = (day: string, shift: number) => isoDay(dateOf(day) + shift * DAY);

/** "2027-05-21" → "Friday 21 May". Read as a plain date, so the server and every browser agree. */
export function dayLabel(day: string, locale: string, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }): string {
  return dateText(new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }), dateOf(day));
}

/** "21 and 22 May 2027", "21 to 24 May 2027", "31 May and 1 June 2027". */
export function datesLabel(days: string[], locale: string): string {
  const first = days[0]!;
  const last = days[days.length - 1]!;
  const end = dayLabel(last, locale, { day: "numeric", month: "long", year: "numeric" });
  if (first === last) return end;
  const start = dayLabel(first, locale, first.slice(0, 7) === last.slice(0, 7) ? { day: "numeric" } : { day: "numeric", month: "long" });
  return `${start} ${days.length === 2 ? "and" : "to"} ${end}`;
}

/** By day, then start, then the order of the rooms. */
export function inOrder(conf: Conference, sessions: Session[]): Session[] {
  const room = (s: Session) => conf.rooms.findIndex((r) => r.id === s.room);
  return [...sessions].sort((a, b) => a.day.localeCompare(b.day) || a.start.localeCompare(b.start) || room(a) - room(b));
}

export const pickable = (s: Session) => s.kind !== "break" && s.left !== 0;

/** Minutes two sessions share. One that ends as the other starts shares none. */
export function overlap(a: Session, b: Session): number {
  if (a.id === b.id) return 0;
  const later = (dateOf(b.day) - dateOf(a.day)) / 60_000;
  return Math.max(0, Math.min(endOf(a), endOf(b) + later) - Math.max(startOf(a), startOf(b) + later));
}

/** The key a "half of each" decision is stored under. */
export const pairKey = (a: string, b: string) => [a, b].sort().join("|");

export interface Clash {
  key: string;
  /** Starts first. */
  a: Session;
  b: Session;
  minutes: number;
}

/** Every overlapping pair among the picked sessions, in programme order. */
export function clashesOf(picked: Session[]): Clash[] {
  const out: Clash[] = [];
  picked.forEach((a, i) => {
    for (const b of picked.slice(i + 1)) {
      const m = overlap(a, b);
      if (m > 0) out.push({ key: pairKey(a.id, b.id), a, b, minutes: m });
    }
  });
  return out;
}

/** The other sitting of `s`, when it has places and fits beside everything else that is picked. */
export function otherTime(s: Session, sessions: Session[], picked: Session[]): Session | null {
  const other = sessions.find((x) => x.id === s.again);
  if (!other || !pickable(other)) return null;
  return picked.some((p) => p.id !== s.id && (p.id === other.id || overlap(p, other) > 0)) ? null : other;
}

/* ── Calendar file ── */

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
const icsTime = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
/** RFC 5545 wants lines of 75 bytes at most; the rest goes on lines that start with a space. */
function fold(line: string): string {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let now = "";
  let size = 0;
  for (const ch of line) {
    const n = bytes.encode(ch).length;
    if (size + n > 74) {
      out.push(now);
      now = "";
      size = 0;
    }
    now += ch;
    size += n;
  }
  return [...out, now].join("\r\n ");
}

/** The picked sessions as an .ics file, in UTC, so every calendar shows them in its own zone. */
export function toIcs(conf: Conference, picked: Session[], stamp: number): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${icsText(conf.name)}//Programme//EN`, "CALSCALE:GREGORIAN"];
  for (const s of picked) {
    const room = conf.rooms.find((r) => r.id === s.room);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${s.id}-${s.day}@${conf.email.split("@")[1] ?? "conference"}`,
      `DTSTAMP:${icsTime(stamp)}`,
      `DTSTART:${icsTime(instantOf(s.day, startOf(s), conf.timeZone))}`,
      `DTEND:${icsTime(instantOf(s.day, endOf(s), conf.timeZone))}`,
      `SUMMARY:${icsText(s.title)}`,
      `LOCATION:${icsText([room?.name, conf.venue.name, conf.venue.address].filter(Boolean).join(", "))}`,
      ...(s.about ? [`DESCRIPTION:${icsText(s.about)}`] : []),
      "END:VEVENT",
    );
  }
  return `${[...lines, "END:VCALENDAR"].map(fold).join("\r\n")}\r\n`;
}

/* ── Order ── */

export interface OrderSum {
  lines: { id: string; name: string; count: number; each: number; total: number }[];
  /** Lunches asked for, capped at one per person and day. */
  lunches: number;
  maxLunches: number;
  tickets: number;
  discount: number;
  total: number;
  /** Tax contained in the total. */
  tax: number;
}

/** The most of one ticket an order can hold: what is left, and never more than twenty. */
export const capOf = (t: Ticket) => Math.max(0, Math.min(20, t.left ?? 20));

const cents = (v: number) => Math.round(v * 100) / 100;

/** Adds up an order to the cent. */
export function sumOrder(conf: Conference, counts: Record<string, number>, lunches: number): OrderSum {
  const lines = conf.tickets
    .map((t) => ({ t, count: Math.min(capOf(t), Math.max(0, Math.floor(counts[t.id] ?? 0))) }))
    .filter((l) => l.count > 0)
    .map(({ t, count }) => ({ id: t.id, name: t.name, count, each: t.price, total: cents(t.price * count), t }));
  const here = lines.filter((l) => !l.t.stream);
  const people = here.reduce((n, l) => n + l.count, 0);
  const maxLunches = here.reduce((n, l) => n + l.count * l.t.days.length, 0);
  const eaten = Math.min(Math.max(0, Math.floor(lunches)), maxLunches);
  const discount = people >= conf.group.from ? cents((here.reduce((n, l) => n + l.total, 0) * conf.group.percent) / 100) : 0;
  const total = cents(lines.reduce((n, l) => n + l.total, 0) + eaten * conf.lunch.price - discount);
  return {
    lines: lines.map(({ id, name, count, each, total: sum }) => ({ id, name, count, each, total: sum })),
    lunches: eaten,
    maxLunches,
    tickets: lines.reduce((n, l) => n + l.count, 0),
    discount,
    total,
    tax: cents((total * conf.tax.percent) / (100 + conf.tax.percent)),
  };
}

/** The cheapest tickets that let one person into every picked session: one for all days, or one per day. Empty when none do. */
export function ticketsFor(conf: Conference, picked: Session[]): Ticket[] {
  const days = [...new Set(picked.map((s) => s.day))];
  const open = conf.tickets.filter((t) => t.left !== 0 && !t.stream);
  const price = (ts: Ticket[]) => ts.reduce((n, t) => n + t.price, 0);
  const cover = (missing: string[]): Ticket[] | null => {
    if (!missing.length) return [];
    return open
      .filter((t) => t.days.includes(missing[0]!))
      .flatMap((t) => {
        const rest = cover(missing.filter((d) => !t.days.includes(d)));
        return rest ? [[t, ...rest]] : [];
      })
      .reduce<Ticket[] | null>((best, next) => (!best || price(next) < price(best) ? next : best), null);
  };
  return cover(days) ?? [];
}

export function money(value: number, conf: Pick<Conference, "locale" | "currency">): string {
  const whole = Number.isInteger(value);
  return new Intl.NumberFormat(conf.locale, { style: "currency", currency: conf.currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(value);
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
