/** @registry part-of="template-sea-bath" */
/* The rules of the bath, without React: the tide, the light, what a session is like, who can come, and what it costs. */
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import type { Bath, Booking, SeaState, Taken, Tide } from "./sea-bath-data";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const two = (n: number) => String(n).padStart(2, "0");
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/* ── Days and times ── */

const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => new Date(utc(day) + n * 24 * HOUR).toISOString().slice(0, 10);
export const weekdayOf = (day: string) => new Date(utc(day)).getUTCDay();
export const dayText = (day: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(day)));
/** "Friday" within a week from `today`, "Friday 15 January" beyond it: fourteen days have two of each. */
export const nearDay = (day: string, today: string, locale: string) => dayText(day, locale, day >= today && day < addDays(today, 7) ? { weekday: "long" } : undefined);
/** The day and the time on the bath's clock. */
export function clockAt(zone: string, at: number): { day: string; time: string } {
  const w = wallTime(new Date(at), zone);
  return { day: `${w.year}-${two(w.month)}-${two(w.day)}`, time: `${two(w.hour)}:${two(w.minute)}` };
}
/** The instant of a time on the bath's clock. */
export const instant = (zone: string, day: string, time: string) => zonedInstant(zone, Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(day.slice(8)), Number(time.slice(0, 2)), Number(time.slice(3))).getTime();

/* ── The sea ── */

/** Height of the sea in metres on the tables' scale. */
export const tideAt = (tide: Tide, at: number) => tide.parts.reduce((sum, p) => sum + p.lift * Math.cos((2 * Math.PI * (at - Date.parse(p.at))) / (p.hours * HOUR)), tide.mean);
/** 0 with the whole stair dry, 1 with the sea at the top of the wall. */
export const levelOf = (bath: Pick<Bath, "steps">, height: number) => clamp((height - bath.steps.foot) / (bath.steps.rise * bath.steps.count), 0, 1);
/** How many steps are under water: a step counts from the moment its top is wet. */
export const wetSteps = (bath: Pick<Bath, "steps">, height: number) => clamp(Math.ceil((height - bath.steps.foot) / bath.steps.rise - 1e-9), 0, bath.steps.count);
export const seaState = (bath: Pick<Bath, "sea">, wet: number): SeaState => bath.sea.find((s) => wet <= s.upTo) ?? bath.sea[bath.sea.length - 1]!;

export interface Turn {
  high: boolean;
  at: number;
  height: number;
}
/** High and low water between two instants, to the minute. */
export function turns(tide: Tide, from: number, to: number): Turn[] {
  const found: Turn[] = [];
  const step = 10 * MINUTE;
  for (let t = from; t < to; t += step) {
    const [a, b, c] = [tideAt(tide, t - step), tideAt(tide, t), tideAt(tide, t + step)];
    const high = b >= a && b > c;
    if (!high && !(b <= a && b < c)) continue;
    // The top of the parabola through the three.
    const at = Math.round((t + (step * (a - c)) / (2 * (a - 2 * b + c))) / MINUTE) * MINUTE;
    if (at >= from && at < to) found.push({ high, at, height: tideAt(tide, at) });
  }
  return found;
}

/** The sun above (or below) the horizon, in degrees. Good to about a quarter of a degree. */
export function sunAt({ lat, lon }: Bath["at"], at: number): number {
  const rad = Math.PI / 180;
  const d = at / (24 * HOUR) + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * rad;
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = 23.439 * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const hour = (280.46061837 + 360.98564736629 * d + lon) * rad - ra;
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(hour)) / rad;
}
export type Light = "day" | "dusk" | "night";
export const lightAt = (at: Bath["at"], t: number): Light => {
  const sun = sunAt(at, t);
  return sun > -0.8 ? "day" : sun > -6 ? "dusk" : "night";
};

/* ── Sessions ── */

export interface Session {
  id: string;
  day: string;
  time: string;
  start: number;
  /** Steps under water when people go in, in the middle, and when they come out. */
  wetIn: number;
  wet: number;
  wetOut: number;
  level: number;
  /** Metres of sea over the last step. */
  depth: number;
  state: SeaState;
  /** Fit for a first time from going in to coming out: the sea may climb a step in between. */
  first: boolean;
  light: Light;
  left: number;
}
export const closedOn = (bath: Pick<Bath, "closed">, day: string) => bath.closed.find((c) => day >= c.from && day <= c.to);
export const daysFrom = (bath: Pick<Bath, "ahead">, today: string) => Array.from({ length: bath.ahead }, (_, i) => addDays(today, i));

export function sessionsOn(bath: Bath, day: string, taken: readonly Taken[]): Session[] {
  if (closedOn(bath, day)) return [];
  return (bath.times[weekdayOf(day)] ?? []).map((time) => {
    const start = instant(bath.timeZone, day, time);
    const [a, z] = bath.session.inSea;
    const heights = [a, (a + z) / 2, z].map((m) => tideAt(bath.tide, start + m * MINUTE)) as [number, number, number];
    const [wetIn, wet, wetOut] = heights.map((h) => wetSteps(bath, h)) as [number, number, number];
    const gone = taken.reduce((sum, t) => (t.day === day && t.time === time ? sum + t.places : sum), 0);
    return {
      id: `${day}T${time}`,
      day,
      time,
      start,
      wetIn,
      wet,
      wetOut,
      level: levelOf(bath, heights[1]),
      depth: Math.max(0, heights[1] - bath.steps.foot),
      state: seaState(bath, wet),
      first: [wetIn, wet, wetOut].every((n) => seaState(bath, n).first),
      light: lightAt(bath.at, start + ((a + z) / 2) * MINUTE),
      left: Math.max(0, bath.session.places - gone),
    };
  });
}

export type Not = "past" | "shut" | "full" | "few" | "first";
/** Why this party can't have this session, or null. Booking ends when it starts. */
export function whyNot(s: Session, party: { people: number; first: boolean }, now: number): Not | null {
  if (s.start <= now) return "past";
  if (s.state.shut) return "shut";
  if (s.left === 0) return "full";
  if (party.first && !s.first) return "first";
  if (s.left < party.people) return "few";
  return null;
}
/** The first session this party can have. */
export const firstFor = (all: readonly Session[], party: { people: number; first: boolean }, now: number) => all.find((s) => !whyNot(s, party, now));
/** The one this party can have closest to an instant, before or after it. */
export const nearestFor = (all: readonly Session[], party: { people: number; first: boolean }, now: number, to: number) =>
  all.reduce<Session | undefined>((best, s) => (whyNot(s, party, now) || (best && Math.abs(best.start - to) <= Math.abs(s.start - to)) ? best : s), undefined);

/* ── Money ── */

export interface OrderLine {
  id: string;
  name: string;
  detail?: string;
  quantity: number;
  amount: number;
}
export function orderLines(bath: Bath, order: Pick<Booking, "people" | "extras">): OrderLine[] {
  return [
    { id: "place", name: "Sauna and sea", detail: `${bath.session.minutes} minutes`, quantity: order.people, amount: bath.price },
    ...bath.extras.flatMap((x) => {
      // Nobody needs two robes.
      const n = Math.min(order.extras[x.id] ?? 0, order.people);
      return n > 0 ? [{ id: x.id, name: x.name, detail: "To borrow", quantity: n, amount: x.price }] : [];
    }),
  ];
}
export const totalOf = (lines: readonly OrderLine[]) => lines.reduce((sum, l) => sum + l.quantity * l.amount, 0);

/** What a booking still allows, and what cancelling gives back: everything in time, later only what was borrowed. */
export function termsOf(bath: Bath, b: Booking, now: number): { phase: "before" | "now" | "over"; move: boolean; free: boolean; back: number; freeUntil: number } {
  const start = instant(bath.timeZone, b.day, b.time);
  const freeUntil = start - bath.terms.free * HOUR;
  const free = now < freeUntil;
  return {
    phase: now < start ? "before" : now < start + bath.session.minutes * MINUTE ? "now" : "over",
    move: now < start - bath.terms.move * HOUR,
    free,
    back: free ? b.total : Math.max(0, b.total - b.people * bath.price),
    freeUntil,
  };
}

/** Taken places without somebody's own, so that they can stay where they are or move. */
export const withoutMine = (taken: readonly Taken[], b: Booking | null): Taken[] => (b && !b.cancelled ? taken.map((t) => (t.day === b.day && t.time === b.time ? { ...t, places: Math.max(0, t.places - b.people) } : t)) : [...taken]);

export function calendarEvent(bath: Bath, b: Booking): CalendarEvent {
  const end = clockAt(bath.timeZone, instant(bath.timeZone, b.day, b.time) + bath.session.minutes * MINUTE);
  return {
    id: b.reference,
    title: `${bath.name}: sauna and sea`,
    start: `${b.day}T${b.time}`,
    end: `${end.day}T${end.time}`,
    timeZone: bath.timeZone,
    location: bath.address,
    description: `Booking ${b.reference}, ${b.people} ${b.people === 1 ? "place" : "places"}. Bring: ${bath.bring.join("; ")}.`,
    remind: 120,
  };
}

/* ── Words ── */

const NUMBERS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const word = (n: number) => NUMBERS[n] ?? String(n);
export const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const places = (n: number) => `${word(n)} ${n === 1 ? "place" : "places"}`;
/** "no steps", "one step", "seven steps". */
export const steps = (n: number) => `${n === 0 ? "no" : word(n)} ${n === 1 ? "step" : "steps"}`;
/** "Seven steps under water when you go in, five when you come out." */
export function wetText(s: Pick<Session, "wetIn" | "wet" | "wetOut">): string {
  // The tide turns while people are in: the middle is above or below both ends.
  const [lo, hi] = [Math.min(s.wetIn, s.wet, s.wetOut), Math.max(s.wetIn, s.wet, s.wetOut)];
  if (s.wet !== s.wetIn && s.wet !== s.wetOut && (s.wet === lo || s.wet === hi)) return lo ? `Between ${word(lo)} and ${steps(hi)} under water.` : `Never more than ${steps(hi)} under water.`;
  if (s.wetIn === s.wetOut) return s.wetIn === 0 ? "The whole stair is dry." : `${upper(steps(s.wetIn))} under water, from start to end.`;
  return `${upper(steps(s.wetIn))} under water when you go in, ${word(s.wetOut)} when you come out.`;
}
