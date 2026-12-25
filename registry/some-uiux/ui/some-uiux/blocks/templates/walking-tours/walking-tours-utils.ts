/** @registry part-of="template-walking-tours" */
/* The road as maths, without React: when a pair of legs reaches each stop, when the sun sets there, and what a party pays. */
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import { dateText } from "@/lib/some-uiux/utils";
import { wallTime } from "@/components/ui/some-uiux/calendar/calendar-zone";
import type { Booking, Departure, Operator, Stop, Terms, Walk, WalkDay } from "./walking-tours-data";

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** 16:05. Past midnight it goes on counting from 00:00. */
export const clock = (m: number) => {
  const t = Math.round(m) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
/** 7 h 05, 2 h, 40 min. Never broken over two lines. */
export const spell = (m: number) => {
  const t = Math.round(m);
  const h = Math.floor(t / 60);
  const rest = t % 60;
  if (!h) return `${rest}\u00a0min`;
  return rest ? `${h}\u00a0h\u00a0${String(rest).padStart(2, "0")}` : `${h}\u00a0h`;
};

/* ── Days: ISO strings on the operator's calendar ── */

const isoOf = (y: number, mo: number, d: number) => `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const utc = (iso: string) => {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export function addDaysIso(iso: string, n: number): string {
  const t = new Date(utc(iso) + n * 86400000);
  return isoOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86400000);
export const dayLabel = (iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) =>
  dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(iso) + 43200000));
export function todayIn(timeZone: string, t: Date): string {
  const w = wallTime(t, timeZone);
  return isoOf(w.year, w.month, w.day);
}

/** Minutes after midnight, on the operator's clock, at which the sun goes under on a day. Good to about two minutes; Infinity when it never does. */
export function sunsetAt(iso: string, place: { lat: number; lon: number }, timeZone: string): number {
  const rad = Math.PI / 180;
  const sin = (deg: number) => Math.sin(deg * rad);
  const cos = (deg: number) => Math.cos(deg * rad);
  // Days since noon on 1 January 2000, then the sun's place along its year (the sunrise equation).
  const n = Math.round((utc(iso) + 43200000 - Date.UTC(2000, 0, 1, 12)) / 86400000);
  const noon = n - place.lon / 360;
  const m = (((357.5291 + 0.98560028 * noon) % 360) + 360) % 360;
  const along = (m + 1.9148 * sin(m) + 0.02 * sin(2 * m) + 0.0003 * sin(3 * m) + 180 + 102.9372) % 360;
  const transit = noon + 0.0053 * sin(m) - 0.0069 * sin(2 * along);
  const tilt = Math.asin(sin(along) * sin(23.44)) / rad;
  const half = (sin(-0.833) - sin(place.lat) * sin(tilt)) / (cos(place.lat) * cos(tilt));
  if (half <= -1) return Infinity;
  if (half >= 1) return 0;
  const set = new Date(Date.UTC(2000, 0, 1, 12) + (transit + Math.acos(half) / rad / 360) * 86400000);
  const w = wallTime(set, timeZone);
  return w.hour * 60 + w.minute;
}

/* ── Legs ── */

/** How somebody walks: minutes for 10 flat kilometres, and the longest day they want, in minutes from door to door. */
export interface Legs {
  ten: number;
  limit: number;
}

export const lengthOf = (d: WalkDay) => d.stops.at(-1)?.km ?? 0;
const rises = (d: WalkDay) => d.stops.reduce((sum, s, i) => sum + Math.max(0, s.ele - (d.stops[i - 1]?.ele ?? s.ele)), 0);
export const climbOf = (d: WalkDay) => Math.max(rises(d), d.climb ?? 0);

/** Minutes of walking from one stop to the next: the distance, and every 120 m of climb counted as one more flat kilometre. Climb that no stop accounts for is spread along the day. */
const stretch = (d: WalkDay, a: Stop, b: Stop, ten: number) => {
  const rolling = ((climbOf(d) - rises(d)) * (b.km - a.km)) / (lengthOf(d) || 1);
  return ((b.km - a.km + (Math.max(0, b.ele - a.ele) + rolling) / 120) * ten) / 10;
};

/** When each stop is reached and left, in minutes after setting off. */
export function timings(d: WalkDay, ten: number): { at: number; left: number }[] {
  let t = 0;
  return d.stops.map((s, i) => {
    const before = d.stops[i - 1];
    if (before) t += stretch(d, before, s, ten);
    const at = t;
    t += s.rest ?? 0;
    return { at, left: t };
  });
}
export const lasts = (d: WalkDay, ten: number) => timings(d, ten).at(-1)?.at ?? 0;

/** How far along the road somebody is, that many minutes after setting off. Standing still counts as the stop they stand at. */
export function kmAt(d: WalkDay, ten: number, minute: number): number {
  const times = timings(d, ten);
  if (minute <= 0) return 0;
  for (let i = 1; i < d.stops.length; i++) {
    const a = d.stops[i - 1]!;
    const b = d.stops[i]!;
    const from = times[i - 1]!.left;
    const to = times[i]!.at;
    if (minute <= from) return a.km;
    if (minute < to) return a.km + ((b.km - a.km) * (minute - from)) / (to - from);
  }
  return lengthOf(d);
}

/** The last stop a van can reach that is still inside the limit. */
export function vanStop(d: WalkDay, legs: Legs): { stop: Stop; at: number } | null {
  const times = timings(d, legs.ten);
  for (let i = d.stops.length - 2; i > 0; i--) {
    const stop = d.stops[i]!;
    const at = times[i]!.at;
    if (stop.van && at <= legs.limit) return { stop, at };
  }
  return null;
}

export type Fit = { is: "fits"; longest: number } | { is: "van"; longest: number; days: number[] } | { is: "long"; longest: number; days: number[] };
/** Whether a walk suits these legs: every day inside the limit, or the long ones cut short by the van, or neither. */
export function fitOf(w: Walk, legs: Legs): Fit {
  const spans = w.days.map((d) => lasts(d, legs.ten));
  const longest = Math.max(...spans);
  const days = spans.flatMap((t, i) => (Math.round(t) > legs.limit ? [i] : []));
  if (!days.length) return { is: "fits", longest };
  return { is: days.every((i) => vanStop(w.days[i]!, legs)) ? "van" : "long", longest, days };
}

/** The days of a departure that would end after sunset for these legs. */
export function darkDays(o: Operator, w: Walk, start: string, legs: Legs): { day: number; late: number }[] {
  return w.days.flatMap((d, i) => {
    const late = Math.round(minutes(o.setOff) + lasts(d, legs.ten) - sunsetAt(addDaysIso(start, i), o.place, o.timeZone));
    return late > 0 ? [{ day: i, late }] : [];
  });
}

/* ── Places and money ── */

export const placesLeft = (d: Departure) => Math.max(0, d.places - d.booked);
export type DepartureState = "off" | "closed" | "full" | "runs" | "needs";
/** off: the day to decide has passed without enough walkers. closed: too late to join. full. runs: enough walkers. needs: open, and waiting for more before it is sure to go. */
export function departureState(d: Departure, terms: Terms, today: string): DepartureState {
  const days = daysBetween(today, d.start);
  if (d.booked < terms.runsWith && days < terms.decideDays) return "off";
  if (days < terms.closesDays) return "closed";
  if (!placesLeft(d)) return "full";
  return d.booked >= terms.runsWith ? "runs" : "needs";
}

export interface Party {
  people: number;
  ownRooms: number;
}
export interface Quote {
  walk: number;
  rooms: number;
  total: number;
  /** The part that is kept when the booking is given up early. */
  deposit: number;
  /** To pay now. */
  now: number;
  /** To pay later, and by which day; null when everything is due now. */
  later: { amount: number; by: string } | null;
  /** Somebody in the party has nobody of their own to share with. */
  odd: boolean;
}
/** Whole pounds: the deposit is a share of the walk rounded up to five, and the lot once the start is close. */
export function quote(w: Walk, d: Pick<Departure, "start">, party: Party, terms: Terms, today: string): Quote {
  const own = Math.min(party.ownRooms, party.people);
  const walk = w.price * party.people;
  const rooms = w.ownRoom * own;
  const total = walk + rooms;
  const by = addDaysIso(d.start, -terms.balanceDays);
  const deposit = Math.min(total, Math.ceil((w.price * terms.deposit) / 5) * 5 * party.people);
  const all = by <= today || deposit === total;
  return { walk, rooms, total, deposit, now: all ? total : deposit, later: all ? null : { amount: total - deposit, by }, odd: (party.people - own) % 2 === 1 };
}

/** What comes back when a booking is given up today, and the share of the price that is kept. */
export function refund(b: Booking, terms: Terms, today: string): { back: number; kept: number; line: Terms["cancel"][number] | undefined } {
  const left = daysBetween(today, b.start);
  const line = [...terms.cancel].sort((x, y) => y.days - x.days).find((c) => left >= c.days);
  const keep = line?.keep === "deposit" ? Math.min(b.deposit, b.total) : Math.round(b.total * (line?.keep ?? 1));
  // A balance that has not been paid yet is not asked for once the walk is given up.
  const kept = Math.min(b.paid, keep);
  return { back: b.paid - kept, kept, line };
}

/** One event of whole days, from the first morning to the last. */
export const tripEvent = (o: Operator, b: Booking, w: Walk): CalendarEvent => ({
  id: b.reference,
  title: `${w.name}, ${o.name}`,
  start: b.start,
  end: addDaysIso(b.start, w.days.length - 1),
  location: w.days[0]?.stops[0]?.name,
  description: `Booking ${b.reference}. We set off at ${o.setOff} on the first day. ${w.meet} ${o.phone}`,
});
