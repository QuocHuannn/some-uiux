/** @registry part-of="template-guesthouse" */
/* The rules of the book, without React: which nights go together in which rooms, what they cost, and until when they can change. A stay runs from the day of arrival to the day of leaving; the last night is the one before. */
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import type { House, Party, Piece, Room, Stay, Taken } from "./guesthouse-data";

/* ── Days ── */

const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => new Date(utc(day) + n * 86400000).toISOString().slice(0, 10);
export const nightsBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86400000);
export const nightsOf = (from: string, to: string) => Array.from({ length: Math.max(0, nightsBetween(from, to)) }, (_, i) => addDays(from, i));
export const isWeekend = (day: string) => [5, 6].includes(new Date(utc(day)).getUTCDay());
export const dayText = (day: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(day)));
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export interface Clock {
  day: string;
  minute: number;
}
const two = (n: number) => String(n).padStart(2, "0");
export function clockIn(zone: string, at: Date): Clock {
  const w = wallTime(at, zone);
  return { day: `${w.year}-${two(w.month)}-${two(w.day)}`, minute: w.hour * 60 + w.minute };
}
/** From 0 at the start of `day` on that clock. Good for comparing, whatever the zone does at night. */
const before = (now: Clock, day: string, time: string) => now.day < day || (now.day === day && now.minute < minutes(time));

/* ── One room for some nights ── */

export const seasonOn = (h: Pick<House, "seasons">, day: string) => {
  const d = day.slice(5);
  return h.seasons.find((s) => (s.from <= s.to ? d >= s.from && d <= s.to : d >= s.from || d <= s.to));
};
export const rateOn = (h: Pick<House, "seasons">, room: Room, day: string) => Math.round(room.rate[isWeekend(day) ? "weekend" : "week"] * (seasonOn(h, day)?.times ?? 1));
/** The fewest nights for an arrival on `day`. */
export const fewest = (h: Pick<House, "seasons">, room: Room, day: string) => Math.max(room.min, seasonOn(h, day)?.min ?? 1);

export const closedOn = (h: Pick<House, "closed">, day: string) => h.closed.find((c) => day >= c.from && day <= c.to);
export const isTaken = (taken: readonly Taken[], room: string, day: string) => taken.some((t) => t.room === room && day >= t.from && day < t.to);

export interface Book {
  house: House;
  taken: readonly Taken[];
  now: Clock;
}
/** Tonight is for sale until the last person who could let you in goes to bed. */
export const firstNight = (b: Pick<Book, "house" | "now">) => (b.now.minute < minutes(b.house.arrive.staffed) ? b.now.day : addDays(b.now.day, 1));
export const lastNight = (b: Pick<Book, "house" | "now">) => addDays(b.now.day, b.house.ahead - 1);
export const isFree = (b: Book, room: string, day: string) => day >= firstNight(b) && day <= lastNight(b) && !closedOn(b.house, day) && !isTaken(b.taken, room, day);

export type Trouble =
  | { kind: "past" | "far" }
  | { kind: "closed"; why: string }
  | { kind: "taken"; day: string }
  /** Too short, for a room or a season that asks for more. */
  | { kind: "min"; nights: number }
  /** It would leave `day` as one night between two stays. */
  | { kind: "gap"; day: string };

/** What stands in the way of these nights in this room, or null. A hole between two stays may always be filled whole. */
export function trouble(b: Book, room: Room, from: string, to: string, part = false): Trouble | null {
  const nights = nightsOf(from, to);
  if (!nights.length || from < firstNight(b)) return { kind: "past" };
  if (addDays(to, -1) > lastNight(b)) return { kind: "far" };
  for (const day of nights) {
    const shut = closedOn(b.house, day);
    if (shut) return { kind: "closed", why: shut.why };
    if (isTaken(b.taken, room.id, day)) return { kind: "taken", day };
  }
  const open = (day: string) => isFree(b, room.id, day);
  const prev = addDays(from, -1);
  if (!open(prev) && !open(to)) return null;
  const min = fewest(b.house, room, from);
  if (!part && nights.length < min) return { kind: "min", nights: min };
  if (room.min > 1) {
    // The edge of the book is not a stay: tonight, or the last night that is open, may be left alone.
    if (open(prev) && !open(addDays(from, -2)) && addDays(from, -2) >= firstNight(b)) return { kind: "gap", day: prev };
    if (open(to) && !open(addDays(to, 1)) && addDays(to, 1) <= lastNight(b)) return { kind: "gap", day: to };
  }
  return null;
}

/** The nearest stay in the same room that does work and keeps the nights that were asked for: longer by up to `max` nights. */
export function mend(b: Book, room: Room, from: string, to: string, max = 4): { from: string; to: string } | null {
  for (let extra = 1; extra <= max; extra++) {
    for (let early = 0; early <= extra; early++) {
      const f = addDays(from, -early);
      const t = addDays(to, extra - early);
      if (!trouble(b, room, f, t)) return { from: f, to: t };
    }
  }
  return null;
}

/** What one press on a night starts: the shortest stay from there that the room allows. */
export function startAt(b: Book, room: Room, day: string): { from: string; to: string } {
  const min = fewest(b.house, room, day);
  for (let n = min; n <= min + 3; n++) if (!trouble(b, room, day, addDays(day, n))) return { from: day, to: addDays(day, n) };
  return mend(b, room, day, addDays(day, 1), 6) ?? { from: day, to: addDays(day, 1) };
}

/* ── Rooms for these people ── */

export const people = (p: Party) => p.adults + p.children;

/** Why a room is not for this party at all, whatever the nights. */
export function unfit(room: Room, p: Party): "small" | "dog" | "stairs" | null {
  if (people(p) > room.sleeps) return "small";
  if (p.dog && !room.dog) return "dog";
  if (p.noStairs && !room.noStairs) return "stairs";
  return null;
}

export interface Way {
  /** "loft", "bay+twins" for rooms side by side, "loft>shed" for a move on the way. */
  id: string;
  kind: "one" | "together" | "move";
  pieces: Piece[];
  total: number;
}

const total = (h: House, pieces: Piece[], p: Party) => quote(h, pieces, p).total;

/** Every way these people can sleep here for exactly these nights, the simplest first and then the cheapest. */
export function ways(b: Book, from: string, to: string, p: Party): Way[] {
  const { house: h } = b;
  const free = h.rooms.filter((r) => !trouble(b, r, from, to));
  const out: Way[] = [];
  const seen: string[][] = [];
  // Each room needs a grown-up in it, so there are never more rooms than grown-ups.
  for (let size = 1; size <= Math.min(3, p.adults); size++) {
    const pick = (start: number, chosen: Room[]) => {
      if (chosen.length === size) {
        const ids = chosen.map((r) => r.id);
        if (seen.some((s) => s.every((id) => ids.includes(id)))) return;
        if (chosen.reduce((a, r) => a + r.sleeps, 0) < people(p)) return;
        if ((p.dog && !chosen.some((r) => r.dog)) || (p.noStairs && !chosen.some((r) => r.noStairs))) return;
        seen.push(ids);
        const pieces = ids.map((room) => ({ room, from, to }));
        out.push({ id: ids.join("+"), kind: size === 1 ? "one" : "together", pieces, total: total(h, pieces, p) });
        return;
      }
      for (let i = start; i < free.length; i++) pick(i + 1, [...chosen, free[i]!]);
    };
    pick(0, []);
  }
  if (!out.some((w) => w.kind === "one")) out.push(...moves(b, from, to, p));
  const order = { one: 0, together: 1, move: 2 };
  return out.sort((x, y) => order[x.kind] - order[y.kind] || x.pieces.length - y.pieces.length || x.total - y.total);
}

/** One room first and another after it, for when no room has all the nights. */
function moves(b: Book, from: string, to: string, p: Party): Way[] {
  const rooms = b.house.rooms.filter((r) => !unfit(r, p));
  const nights = nightsBetween(from, to);
  const out: Way[] = [];
  for (const a of rooms) {
    for (const z of rooms) {
      if (a === z || nights < Math.max(fewest(b.house, a, from), fewest(b.house, z, from))) continue;
      for (let n = nights - 1; n >= 1; n--) {
        const day = addDays(from, n);
        if (trouble(b, a, from, day, true) || trouble(b, z, day, to, true)) continue;
        const pieces = [
          { room: a.id, from, to: day },
          { room: z.id, from: day, to },
        ];
        out.push({ id: `${a.id}>${z.id}`, kind: "move", pieces, total: total(b.house, pieces, p) });
        break;
      }
    }
  }
  return out.sort((x, y) => x.total - y.total).slice(0, 2);
}

/** What to offer when nothing works: a little longer in the same room, the same nights on other days, and after that a longer stay or a later one, so that a large party isn’t sent away while there is room. */
export function instead(b: Book, from: string, to: string, p: Party): { from: string; to: string; way: Way }[] {
  const close = [...longer(b, from, to, p), ...near(b, from, to, p)].slice(0, 4);
  for (let more = 0; !close.length && more <= 3; more++) close.push(...near(b, from, addDays(to, more), p, 3, b.house.ahead));
  return close;
}

/** The same number of nights on other days, the closest first, without a change of room. */
export function near(b: Book, from: string, to: string, p: Party, count = 3, reach = 21): { from: string; to: string; way: Way }[] {
  const out: { from: string; to: string; way: Way }[] = [];
  for (let by = 1; by <= reach && out.length < count; by++) {
    for (const shift of [by, -by]) {
      const f = addDays(from, shift);
      const t = addDays(to, shift);
      if (f < firstNight(b) || out.length >= count) continue;
      const way = ways(b, f, t, p).find((w) => w.kind !== "move");
      if (way) out.push({ from: f, to: t, way });
    }
  }
  return out;
}

/** A night or two more in a room that fits but asks for a longer stay, or would leave a lone night. */
export function longer(b: Book, from: string, to: string, p: Party): { from: string; to: string; way: Way }[] {
  return b.house.rooms.flatMap((room) => {
    if (unfit(room, p)) return [];
    const kind = trouble(b, room, from, to)?.kind;
    const span = kind === "min" || kind === "gap" ? mend(b, room, from, to, 2) : null;
    const way = span && ways(b, span.from, span.to, p).find((w) => w.id === room.id);
    return span && way ? [{ ...span, way }] : [];
  });
}

export function partyProblem(h: House, p: Party): string | null {
  if (p.adults < 1) return "One of you has to be over twelve.";
  if (people(p) > h.party) return `We can put up ${h.party} at most in one booking. Write to us and we’ll work it out together.`;
  if (p.dog && !h.dogFee) return "We can’t take dogs, sorry.";
  // A grown-up in each room, and three rooms at most: the largest ones say how many that can be.
  const most = [...h.rooms].sort((a, z) => z.sleeps - a.sleeps).slice(0, Math.min(3, p.adults)).reduce((a, r) => a + r.sleeps, 0);
  if (people(p) > most) return `Every room needs a grown-up in it, so with ${p.adults === 1 ? "one of them" : `${p.adults} of them`} we can put up ${most} of you at most.`;
  return null;
}

/* ── Money ── */

export interface Line {
  room?: string;
  label: string;
  sum: number;
}
export interface Quote {
  lines: Line[];
  total: number;
  /** The first night of every room you arrive in. */
  deposit: number;
  rest: number;
}

export function quote(h: House, pieces: readonly Piece[], p: Pick<Party, "adults" | "dog">, money: (n: number) => string = String): Quote {
  const lines: Line[] = [];
  let nightly = 0;
  for (const piece of pieces) {
    const room = h.rooms.find((r) => r.id === piece.room);
    if (!room) continue;
    const by = new Map<string, { rate: number; n: number; season?: string }>();
    for (const day of nightsOf(piece.from, piece.to)) {
      const rate = rateOn(h, room, day);
      const season = seasonOn(h, day)?.name;
      const line = by.get(`${rate} ${season}`) ?? { rate, n: 0, season };
      line.n++;
      by.set(`${rate} ${season}`, line);
      nightly += rate;
    }
    for (const { rate, n, season } of by.values()) lines.push({ room: room.id, label: `${room.name}, ${n} ${n === 1 ? "night" : "nights"} at ${money(rate)}${season ? ` (${season})` : ""}`, sum: rate * n });
  }
  const from = pieces.reduce((a, x) => (x.from < a ? x.from : a), pieces[0]?.from ?? "");
  const to = pieces.reduce((a, x) => (x.to > a ? x.to : a), "");
  const nights = from && to ? nightsBetween(from, to) : 0;
  let sum = nightly;
  if (h.long && nights >= h.long.nights) {
    const off = Math.round(nightly * h.long.off);
    lines.push({ label: `${Math.round(h.long.off * 100)}% off from ${h.long.nights} nights`, sum: -off });
    sum -= off;
  }
  if (p.dog && h.dogFee) {
    lines.push({ label: "The dog, for the whole stay", sum: h.dogFee });
    sum += h.dogFee;
  }
  if (h.tax) {
    const tax = h.tax.each * p.adults * nights;
    lines.push({ label: `${h.tax.name}, ${money(h.tax.each)} a grown-up and night`, sum: tax });
    sum += tax;
  }
  const deposit = Math.min(
    sum,
    pieces.filter((x) => x.from === from).reduce((a, x) => a + rateOn(h, h.rooms.find((r) => r.id === x.room)!, x.from), 0),
  );
  return { lines, total: sum, deposit, rest: sum - deposit };
}

/* ── After the booking ── */

export const arrivalOf = (pieces: readonly Piece[]) => pieces.reduce((a, x) => (x.from < a ? x.from : a), pieces[0]!.from);
export const leavingOf = (pieces: readonly Piece[]) => pieces.reduce((a, x) => (x.to > a ? x.to : a), pieces[0]!.to);
export const roomsOf = (h: House, pieces: readonly Piece[]) => pieces.map((x) => h.rooms.find((r) => r.id === x.room)).filter((r): r is Room => !!r);

/** The last day for changing for nothing; until `house.free.time` on it. */
export const freeUntil = (h: Pick<House, "free">, from: string) => addDays(from, -h.free.days);
export const stillFree = (h: Pick<House, "free">, from: string, now: Clock) => before(now, freeUntil(h, from), h.free.time);

/** "door" is the rest of the day they arrive on: the room is ready, and they may still be stuck on the way. */
export function stayState(h: House, s: Stay, now: Clock): { phase: "before" | "door" | "here" | "over"; change: boolean; cancel: boolean } {
  const from = arrivalOf(s.pieces);
  const to = leavingOf(s.pieces);
  const phase = before(now, from, h.arrive.from) ? "before" : now.day === from ? "door" : before(now, to, h.leave) ? "here" : "over";
  return { phase, change: !s.cancelled && stillFree(h, from, now), cancel: !s.cancelled && phase === "before" };
}

/** What seasons do to prices and nights, in words. */
export function seasonText(h: Pick<House, "seasons" | "locale">): string {
  const date = (d: string) => dayText(`2028-${d}`, h.locale, { day: "numeric", month: "long" });
  return h.seasons
    .map((s) => {
      const by = Math.round((s.times - 1) * 100);
      return `${s.name.charAt(0).toUpperCase()}${s.name.slice(1)}, ${date(s.from)} to ${date(s.to)}: ${[by ? `${Math.abs(by)}% ${by > 0 ? "more" : "less"} a night` : "", s.min ? `${s.min} nights at least in every room` : ""].filter(Boolean).join(", ")}.`;
    })
    .join(" ");
}

/** The half hours somebody can say they arrive at, from noon until the door is left to itself. */
export function arrivalTimes(h: Pick<House, "arrive">): string[] {
  const out: string[] = [];
  for (let m = 12 * 60; m <= minutes(h.arrive.last); m += 30) out.push(`${two(Math.floor(m / 60))}:${two(m % 60)}`);
  return out;
}
/** What happens at the door then; `no` when one of the rooms can't have it. */
export function arrivalAt(h: House, pieces: readonly Piece[], time: string): { no?: string; text: string } {
  const from = arrivalOf(pieces);
  const strict = roomsOf(h, pieces.filter((x) => x.from === from)).find((r) => r.latest && minutes(time) > minutes(r.latest));
  if (strict) return { no: strict.id, text: `${strict.name} is for arrivals until ${strict.latest}. ${strict.latestWhy ?? ""}`.trim() };
  if (minutes(time) < minutes(h.arrive.from)) return { text: h.arrive.early };
  if (minutes(time) > minutes(h.arrive.staffed)) return { text: h.arrive.late };
  return { text: `${h.contact.host} is in until ${h.arrive.staffed} and will hear the door.` };
}

/** The book without somebody's own nights, for choosing others. */
export const withoutMine = (taken: readonly Taken[], s: Stay | null): Taken[] =>
  (s && !s.cancelled ? s.pieces : []).reduce<Taken[]>(
    (rest, x) =>
      rest.flatMap((t) =>
        t.room !== x.room || t.to <= x.from || t.from >= x.to
          ? [t]
          : [
              { ...t, to: x.from },
              { ...t, from: x.to },
            ].filter((part) => part.from < part.to),
      ),
    [...taken],
  );

export function stayEvent(h: House, s: Stay): CalendarEvent {
  const from = arrivalOf(s.pieces);
  const m = minutes(s.arrival);
  return {
    id: s.reference,
    title: `${h.name}: ${roomsOf(h, s.pieces).map((r) => r.name).join(", ")}`,
    start: m >= 1440 ? `${addDays(from, 1)}T00:00` : `${from}T${s.arrival}`,
    end: `${leavingOf(s.pieces)}T${h.leave}`,
    timeZone: h.timeZone,
    location: h.address,
    description: `Booking ${s.reference}. Rooms are ready at ${h.arrive.from}, and yours until ${h.leave} on the last day.${h.contact.phone ? ` ${h.contact.phone}` : ""}`,
    remind: 24 * 60,
  };
}
/** The instant of a time on the house's clock. */
export const instant = (h: Pick<House, "timeZone">, day: string, time: string) => zonedInstant(h.timeZone, Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(day.slice(8)), Math.floor(minutes(time) / 60), minutes(time) % 60);
