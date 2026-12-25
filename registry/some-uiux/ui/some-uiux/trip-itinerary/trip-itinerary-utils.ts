/** @registry part-of="trip-itinerary" */
/* The trip without React: real durations over time zones, the line of each day, what does not fit, costs and the text. */

import { wallTime, zonedInstant, zoneOffset } from "../calendar/calendar-zone";

export type TripKind = "travel" | "stay" | "meal" | "visit";

export interface TripEntry {
  id: string;
  kind: TripKind;
  title: string;
  /** The clock on the wall where it begins: "2027-03-04T09:15". */
  start: string;
  /** The clock on the wall where it ends. For a journey that is the other end; for a stay the morning you leave. */
  end: string;
  /** IANA zone of the start. Default the zone of the trip. */
  timeZone?: string;
  /** IANA zone of the end of a journey. Default the one of the start. */
  endTimeZone?: string;
  /** The town it is in, or a journey leaves from, and the one a journey goes to. Used to say when you would be somewhere else by then. */
  city?: string;
  endCity?: string;
  /** A street, a platform, a seat. */
  place?: string;
  /** In minor units of the currency of the trip. A stay is shared over its nights. */
  cost?: number;
  /** When it is open. `days` are weekdays from 0, Sunday; left out, every day. */
  open?: { from: string; to: string; days?: readonly number[] };
  /** Minutes it needs after the entry before: to change trains, to get through the airport. */
  needs?: number;
  /** Booked at this time, so it cannot be moved. */
  fixed?: boolean;
  note?: string;
}

const MIN = 60000;
const HOUR = 60 * MIN;
const pad = (n: number) => String(n).padStart(2, "0");
const WALL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

/** The instant of a wall clock time in a zone. */
export function tripInstant(wall: string, zone: string): number {
  const m = WALL.exec(wall);
  if (!m) throw new RangeError(`"${wall}" is not a time like 2027-03-04T09:15`);
  return zonedInstant(zone, Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])).getTime();
}

/** Whether a time can be read: written as above, and a day that exists. */
function canRead(wall: string, zone: string): boolean {
  const m = WALL.exec(wall ?? "");
  const t = m ? Date.parse(`${m[0]}:00Z`) : NaN;
  if (!m || Number.isNaN(t) || !new Date(t).toISOString().startsWith(m[0])) return false;
  try {
    tripInstant(wall, zone);
    return true;
  } catch {
    return false;
  }
}

/** An instant as the clock on the wall in a zone: "2027-03-04T09:15". */
export function wallIn(t: number, zone: string): string {
  const w = wallTime(t, zone);
  return `${w.year}-${pad(w.month)}-${pad(w.day)}T${pad(w.hour)}:${pad(w.minute)}`;
}

/** The day `n` days after an ISO day. */
export const dayAfter = (day: string, n: number) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
const daysFrom = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export interface PlacedEntry {
  entry: TripEntry;
  from: number;
  to: number;
  zone: string;
  endZone: string;
  /** The dates it begins and ends on, each on its own clock. */
  day: string;
  endDay: string;
}

/** What an entry costs, in whole minor units. */
export const costOf = (e: TripEntry) => Math.round(e.cost ?? 0) || 0;

/** The entries with an id of their own each: a second "a" becomes "a-2", so a move never moves two. */
export function ownIds(entries: readonly TripEntry[]): readonly TripEntry[] {
  const seen = new Set(entries.map((e) => e.id));
  if (seen.size === entries.length) return entries;
  const used = new Set<string>();
  return entries.map((e) => {
    let id = e.id;
    for (let n = 2; used.has(id) || (id !== e.id && seen.has(id)); n++) id = `${e.id}-${n}`;
    used.add(id);
    return id === e.id ? e : { ...e, id };
  });
}

/** Entries with their real times, in order. An end that is not after the start counts as a quarter of an hour. One whose start or zone cannot be read is left out. */
export function placeEntries(entries: readonly TripEntry[], home: string): PlacedEntry[] {
  return entries
    .flatMap((entry): PlacedEntry[] => {
      const zone = entry.timeZone || home;
      const endZone = entry.endTimeZone || zone;
      if (!canRead(entry.start, zone) || !canRead(entry.start, endZone)) return [];
      const from = tripInstant(entry.start, zone);
      const to = Math.max(from + 15 * MIN, canRead(entry.end, endZone) ? tripInstant(entry.end, endZone) : from);
      return [{ entry, from, to, zone, endZone, day: entry.start.slice(0, 10), endDay: wallIn(to, endZone).slice(0, 10) }];
    })
    .sort((a, b) => a.from - b.from || a.to - b.to);
}

/** The zone and the town you are in at an instant, after every journey that has ended by then. */
export function whereAt(placed: readonly PlacedEntry[], t: number, home: string): { zone: string; city?: string } {
  let zone = home;
  let city: string | undefined;
  for (const p of placed) {
    if (p.entry.kind !== "travel") continue;
    if (p.from > t) {
      // Before the first journey you are where it leaves from.
      if (city === undefined) return { zone: p.zone, city: p.entry.city };
      break;
    }
    [zone, city] = p.to <= t ? [p.endZone, p.entry.endCity ?? p.entry.city] : [p.zone, p.entry.city];
  }
  return { zone, city };
}

/* ── The line of each day ── */

export interface TripPart {
  placed: PlacedEntry;
  /** Where it lies on the line, from 0 to 1. */
  left: number;
  right: number;
  /** It began the day before, or goes on tomorrow. */
  before: boolean;
  after: boolean;
  /** Entries at the same time lie under each other. */
  lane: number;
}

export interface TripDay {
  date: string;
  /** What the line covers, as instants. */
  t0: number;
  t1: number;
  /** The clock in the morning and in the evening. They differ on a day you change zones. */
  zone: string;
  endZone: string;
  city?: string;
  parts: TripPart[];
  stays: TripPart[];
  lanes: number;
  /** Hours to write under the line, each on the clock that counts there. */
  ticks: { at: number; hour: number }[];
  /** Time with nothing in it between two entries. */
  gaps: { left: number; right: number; minutes: number }[];
  cost: number;
  /** Where you sleep, or null when there is no bed and no night train. Undefined on the last day. */
  night?: PlacedEntry | null;
}

/** The first and last day, and the hours every line shows: from the earliest start to the latest end. */
export interface TripFrame {
  first: string;
  last: string;
  lo: number;
  hi: number;
}

/** Days a plan can show. A year mistyped in one entry would otherwise draw thousands. */
const MOST_DAYS = 366;

export function tripFrame(placed: readonly PlacedEntry[], from?: string, to?: string): TripFrame | null {
  const real = (d: string | undefined): d is string => canRead(`${d}T00:00`, "UTC");
  const start = [from, ...placed.map((p) => p.day)].filter(real).sort()[0];
  if (!start) return null;
  const end = [to, ...placed.map((p) => p.endDay), dayAfter(start, 0)].filter((d) => real(d) && d <= dayAfter(start, MOST_DAYS - 1)).sort().at(-1)!;
  const line = placed.filter((p) => p.entry.kind !== "stay");
  const hourOf = (wall: string) => Number(wall.slice(11, 13)) + Number(wall.slice(14, 16)) / 60;
  return {
    first: start,
    last: end,
    lo: Math.max(0, Math.min(9, ...line.map((p) => Math.floor(hourOf(p.entry.start))))),
    hi: Math.min(24, Math.max(20, ...line.map((p) => Math.ceil(p.day === p.endDay ? hourOf(wallIn(p.to, p.endZone)) : hourOf(p.entry.start) + 0.5)), ...placed.filter((p) => p.entry.kind === "stay").map((p) => Math.ceil(hourOf(p.entry.start) + 1.5)))),
  };
}

/** All days of the trip, empty ones too, on a common scale. */
export function tripDays(placed: readonly PlacedEntry[], home: string, frame: TripFrame | null = tripFrame(placed)): TripDay[] {
  if (!frame) return [];
  const { first, last, lo, hi } = frame;
  const line = placed.filter((p) => p.entry.kind !== "stay");
  const stays = placed.filter((p) => p.entry.kind === "stay");
  const at = (date: string, hour: number, zone: string) => tripInstant(`${hour === 24 ? dayAfter(date, 1) : date}T${pad(hour % 24)}:00`, zone);
  const costs = costsByDay(placed);

  const out: TripDay[] = [];
  for (let date = first; date <= last; date = dayAfter(date, 1)) {
    const own = line.filter((p) => p.day === date);
    const over = line.filter((p) => p.day < date && p.endDay >= date);
    const came = over.filter((p) => p.endDay === date).at(-1);
    const zone = came?.endZone ?? own[0]?.zone ?? whereAt(placed, at(date, 12, home), home).zone;
    const back = own.filter((p) => p.entry.kind === "travel" && p.endDay === date).at(-1);
    const endZone = back?.endZone ?? zone;
    const t0 = at(date, lo, zone);
    const t1 = Math.max(t0 + (hi - lo) * HOUR * 0.5, at(date, hi, endZone), ...own.filter((p) => p.endDay <= date).map((p) => p.to));
    const place = (p: PlacedEntry): TripPart => {
      const x = (t: number) => Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
      return { placed: p, left: x(p.from), right: x(p.to), before: p.day < date, after: p.endDay > date, lane: 0 };
    };
    const parts = [...over, ...own].map(place);
    const ends: number[] = [];
    for (const p of parts) {
      let lane = ends.findIndex((e) => e <= p.placed.from);
      if (lane < 0) lane = ends.length;
      ends[lane] = p.placed.to;
      p.lane = lane;
    }
    const ticks: TripDay["ticks"] = [];
    for (let t = t0; t <= t1; t += HOUR) {
      // On the way from one zone to another no clock counts.
      if (own.some((p) => p.endZone !== p.zone && p.from < t && t < p.to && zoneOffset(p.from, p.zone) !== zoneOffset(p.to, p.endZone))) continue;
      const w = wallTime(t, t >= (back?.to ?? Infinity) ? endZone : zone);
      if (w.minute === 0 && w.hour % 2 === 0) ticks.push({ at: (t - t0) / (t1 - t0), hour: w.hour });
    }
    const gaps: TripDay["gaps"] = [];
    let end: TripPart | undefined;
    for (const p of [...parts].sort((a, b) => a.placed.from - b.placed.from)) {
      if (end && p.placed.from > end.placed.to) gaps.push({ left: end.right, right: p.left, minutes: Math.round((p.placed.from - end.placed.to) / MIN) });
      if (!end || p.placed.to > end.placed.to) end = p;
    }
    const night = tripInstant(`${dayAfter(date, 1)}T03:00`, endZone);
    out.push({
      date,
      t0,
      t1,
      zone,
      endZone,
      city: [...over, ...own].map((p) => (p.endDay <= date ? (p.entry.endCity ?? p.entry.city) : p.entry.city)).filter(Boolean).at(-1) ?? whereAt(placed, t1, home).city,
      parts,
      stays: stays.filter((p) => p.day <= date && p.endDay >= date).map(place),
      lanes: Math.max(1, ends.length),
      ticks,
      gaps,
      cost: costs.get(date) ?? 0,
      night: date === last ? undefined : ([...stays, ...line.filter((p) => p.entry.kind === "travel")].find((p) => p.from <= night && night < p.to) ?? null),
    });
  }
  return out;
}

/* ── Money ── */

/** What each day costs. A stay is shared over its nights; the cents that do not divide go to the first ones. */
export function costsByDay(placed: readonly PlacedEntry[]): Map<string, number> {
  const out = new Map<string, number>();
  const add = (day: string, n: number) => out.set(day, (out.get(day) ?? 0) + n);
  for (const p of placed) {
    const cost = costOf(p.entry);
    if (p.entry.kind !== "stay") {
      add(p.day, cost);
      continue;
    }
    const nights = Math.max(1, daysFrom(p.day, p.endDay));
    const each = Math.floor(cost / nights);
    for (let i = 0; i < nights; i++) add(dayAfter(p.day, i), each + (i < cost - each * nights ? 1 : 0));
  }
  return out;
}

/* ── What does not fit ── */

/** "1 h 25 min", "45 min", "2 days 3 h". */
export function lengthText(minutes: number): string {
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = Math.round(minutes % 60);
  return [d && `${d} ${d === 1 ? "day" : "days"}`, h && `${h} h`, (m || !(d || h)) && `${m} min`].filter(Boolean).join(" ");
}

const HOURS = /^\d{1,2}:\d{2}$/;
const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

/** What no longer fits, by entry. Overlaps and short changes are said on the later of the two. */
export function tripWarnings(placed: readonly PlacedEntry[], { changeMinutes = 10, time = (t: number, zone: string) => wallIn(t, zone).slice(11) }: { changeMinutes?: number; time?: (t: number, zone: string) => string } = {}): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const say = (id: string, text: string) => out.set(id, [...(out.get(id) ?? []), text]);
  const line = placed.filter((p) => p.entry.kind !== "stay");
  line.forEach((p, i) => {
    const { entry: e, from, to } = p;
    const earlier = line.slice(0, i);
    const hits = earlier.filter((x) => x.to > from);
    for (const x of hits) say(e.id, `Overlaps “${x.entry.title}” by ${lengthText((Math.min(x.to, to) - from) / MIN)}.`);
    const prev = earlier.sort((a, b) => b.to - a.to)[0];
    const change = e.kind === "travel" && prev?.entry.kind === "travel";
    const needs = e.needs ?? (change ? changeMinutes : 0);
    if (prev && !hits.length && needs) {
      const gap = Math.round((from - prev.to) / MIN);
      if (gap < needs) say(e.id, `${gap ? `Only ${lengthText(gap)}` : "No time"} ${change ? "to change from" : "after"} “${prev.entry.title}”. It needs ${lengthText(needs)}.`);
    }
    if (e.city) {
      // A journey leaves from where the one before it ended; the first one can leave from anywhere.
      const before = e.kind === "travel" ? line.filter((x) => x !== p && x.entry.kind === "travel" && x.to <= from).at(-1)?.entry : undefined;
      const here = e.kind === "travel" ? (before?.endCity ?? before?.city) : whereAt(line, from, p.zone).city;
      if (here && here !== e.city) say(e.id, `${e.kind === "travel" ? "It leaves from" : "It is in"} ${e.city}, and you are in ${here} then.`);
    }
    if (e.open && HOURS.test(e.open.from) && HOURS.test(e.open.to)) {
      const { from: first, to: until, days } = e.open;
      const at = (date: string, hour: string) => tripInstant(`${date}T${hour.padStart(5, "0")}`, p.zone);
      const hoursOf = (date: string) => {
        const opens = at(date, first);
        const closes = at(date, until);
        const day = new Date(date).getUTCDay();
        // A bar that closes at two is open past midnight.
        return { day, on: !days || days.includes(day), opens, closes: closes > opens ? closes : at(dayAfter(date, 1), until) };
      };
      const [a, b] = [wallIn(from, p.zone), wallIn(to, p.zone)];
      // At one in the morning it is still open from the evening before.
      const eve = hoursOf(dayAfter(a.slice(0, 10), -1));
      const { day, on, opens, closes } = eve.on && from < eve.closes ? eve : hoursOf(a.slice(0, 10));
      if (!on) say(e.id, `Closed on ${WEEKDAYS[day]}.`);
      else if (from >= closes) say(e.id, `Closed by then. It closes at ${time(closes, p.zone)}.`);
      else if (from < opens) say(e.id, `Still closed. It opens at ${time(opens, p.zone)}.`);
      else if (to > closes) say(e.id, `Closes at ${time(closes, p.zone)}, ${lengthText((to - closes) / MIN)} before you leave${b.slice(0, 10) !== a.slice(0, 10) ? " the next day" : ""}.`);
    }
  });
  return out;
}

/** The entry at another time, as long as it was. Anything but a journey takes on the clock of the place you are in then. */
export function moveEntry(entries: readonly TripEntry[], id: string, start: number, home: string): TripEntry[] {
  const placed = placeEntries(entries, home);
  const p = placed.find((x) => x.entry.id === id);
  if (!p) return [...entries];
  const journey = p.entry.kind === "travel";
  const zone = journey ? p.zone : whereAt(placed.filter((x) => x !== p), start, home).zone;
  const endZone = journey ? p.endZone : zone;
  const moved: TripEntry = { ...p.entry, start: wallIn(start, zone), end: wallIn(start + p.to - p.from, endZone) };
  if (zone !== p.zone) moved.timeZone = zone;
  if (!journey) delete moved.endTimeZone;
  // A stay ends at the same hour as before, however the clocks changed in between.
  if (p.entry.kind === "stay") moved.end = `${dayAfter(moved.start.slice(0, 10), daysFrom(p.day, p.endDay))}T${p.entry.end.slice(11, 16)}`;
  return entries.map((e) => (e.id === id ? moved : e));
}

/** The instant an entry begins when it is put on a day at an hour, on the clock of the place you are in then. */
export function startOn(entries: readonly TripEntry[], id: string, date: string, time: string, home: string): number {
  const placed = placeEntries(entries, home);
  const p = placed.find((x) => x.entry.id === id);
  const wall = `${date}T${time}`;
  const guess = tripInstant(wall, p?.zone ?? home);
  if (!p || p.entry.kind === "travel") return guess;
  return tripInstant(wall, whereAt(placed.filter((x) => x !== p), guess, home).zone);
}

/** The whole trip as plain text, a paragraph a day, to paste into a message. */
export function tripText(entries: readonly TripEntry[], home: string, { dayName, money, title }: { dayName: (date: string) => string; money: (minor: number) => string; title?: string }): string {
  const placed = placeEntries(entries, home);
  const days = tripDays(placed, home);
  const total = placed.reduce((n, p) => n + costOf(p.entry), 0);
  const clock = (wall: string) => wall.slice(11, 16);
  return [
    ...(title ? [title] : []),
    ...days.map((d) => {
      const rows = d.parts
        .filter((p) => !p.before)
        .map(({ placed: p }) => `${clock(p.entry.start)}–${clock(wallIn(p.to, p.endZone))}${p.endDay > p.day ? ` (+${daysFrom(p.day, p.endDay)})` : ""} ${p.entry.title}${p.entry.place ? `, ${p.entry.place}` : ""}`);
      const beds = d.stays.filter((s) => !s.before).map(({ placed: p }) => `From ${clock(p.entry.start)} ${p.entry.title}${p.entry.place ? `, ${p.entry.place}` : ""}`);
      return [[dayName(d.date), d.city].filter(Boolean).join(", "), ...(rows.length || beds.length ? [...rows, ...beds] : ["Nothing planned"])].join("\n");
    }),
    ...(total ? [`Total: ${money(total)}`] : []),
  ].join("\n\n");
}
