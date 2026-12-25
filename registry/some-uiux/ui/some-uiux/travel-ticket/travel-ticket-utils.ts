/* The trip as plain data: what it holds, how late it is, how long it takes and its calendar entry. No React. */

import type { CalendarEvent } from "../add-to-calendar/calendar-file";
import { daysBetween, parseWall, resolveWall, zonedFormat, type Wall } from "../timezone-picker/zoned-time";

export type TravelKind = "flight" | "train" | "bus" | "ferry";
export type TravelStatus = "on-time" | "boarding" | "departed" | "arrived" | "cancelled";

export interface TravelStop {
  /** City or station: "Đà Nẵng". */
  name: string;
  /** Short code printed large, such as "DAD". Without it the name is. */
  code?: string;
  /** Terminal, hall or address. */
  place?: string;
  /** The time in the timetable, on the clock there: "2027-03-04T21:10". */
  time: string;
  /** The time it is expected now, written the same way. Leave it out while the timetable holds. */
  expected?: string;
  /** IANA zone of the place. */
  timeZone: string;
}

export interface TravelPassenger {
  id: string;
  name: string;
  /** What the code holds, exactly as the gate expects it. */
  code: string;
  seat?: string;
  /** Carriage or cabin. */
  coach?: string;
  /** "Second class", "Window", "Zone 2". */
  travelClass?: string;
  /** One more line, such as "Vegetarian meal" or "With a bicycle". */
  note?: string;
}

export interface TravelTrip {
  id: string;
  kind: TravelKind;
  carrier: string;
  /** Flight, train or line number. */
  number: string;
  from: TravelStop;
  to: TravelStop;
  /** Gate, platform, bay or pier. It may be known only shortly before. */
  gate?: string;
  /** The one before, when it was changed before this page was opened. A change while it is open is noticed by itself. */
  gateWas?: string;
  /** When boarding starts, on the clock of the place it leaves from. */
  boards?: string;
  /** Default "on-time". Being late follows from the expected times. */
  status?: TravelStatus;
  /** Why, or what to do: "Rolling stock arrived late", "Rebooked on SE 5". */
  message?: string;
  /** Booking reference. */
  reference?: string;
  passengers: readonly TravelPassenger[];
}

const MINUTE = 60_000;

/** The instant of a time on the clock somewhere; null when it is not a real time. */
export function stopInstant(time: string | undefined, zone: string): number | null {
  const wall = time ? parseWall(time) : null;
  return wall ? resolveWall(wall, zone).at : null;
}

export interface TravelTimes {
  /** As planned. */
  leaves: number;
  arrives: number;
  /** As expected now; the same when nothing has changed. */
  leavesNow: number;
  arrivesNow: number;
  /** Minutes late on leaving; below zero is early. */
  late: number;
  lateIn: number;
  /** Minutes on the way, as expected now. */
  takes: number;
  /** Dates between leaving here and arriving there, each on its own calendar. */
  days: number;
}

const dateOf = (w: Wall) => ({ year: w.year, month: w.month, day: w.day });

/** Null when a time cannot be read, or it would arrive before it leaves. */
export function tripTimes(trip: Pick<TravelTrip, "from" | "to">): TravelTimes | null {
  const { from, to } = trip;
  const leaves = stopInstant(from.time, from.timeZone);
  const arrives = stopInstant(to.time, to.timeZone);
  if (leaves === null || arrives === null || arrives < leaves) return null;
  const leavesNow = stopInstant(from.expected, from.timeZone) ?? leaves;
  // Only the start is known to be late: the end moves with it.
  const arrivesNow = stopInstant(to.expected, to.timeZone) ?? Math.max(arrives, arrives + (leavesNow - leaves));
  const day = (iso: string) => dateOf(parseWall(iso)!);
  return {
    leaves,
    arrives,
    leavesNow,
    arrivesNow,
    late: Math.round((leavesNow - leaves) / MINUTE),
    lateIn: Math.round((arrivesNow - arrives) / MINUTE),
    takes: Math.round((arrivesNow - leavesNow) / MINUTE),
    days: daysBetween(day(isoAt(leavesNow, from.timeZone)), day(isoAt(arrivesNow, to.timeZone))),
  };
}

/** "2027-03-04T21:10" on the clock of a zone. */
export function isoAt(at: number, zone: string): string {
  const p = Object.fromEntries(zonedFormat(zone, { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, "en-US").formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export const minutesText = (minutes: number, words = { hours: "{n} h", minutes: "{n} min" }) => {
  const a = Math.abs(minutes);
  const h = Math.floor(a / 60);
  return [h && words.hours.replace("{n}", String(h)), (a % 60 || !h) && words.minutes.replace("{n}", String(a % 60))].filter(Boolean).join(" ");
};

/** The trip as a calendar entry, at the times expected now. The same id every time, so a calendar replaces its old one. */
export function tripEvent(trip: TravelTrip, words: { gate: string; seat: string; reference: string }): CalendarEvent | null {
  const t = tripTimes(trip);
  if (!t) return null;
  const seats = trip.passengers.map((p) => [p.name, [p.coach, p.seat].filter(Boolean).join(" ")].filter(Boolean).join(": "));
  return {
    id: trip.id,
    title: `${trip.number} ${trip.from.name} → ${trip.to.name}`,
    start: new Date(t.leavesNow).toISOString(),
    end: new Date(t.arrivesNow).toISOString(),
    timeZone: trip.from.timeZone,
    location: [trip.from.name, trip.from.place].filter(Boolean).join(", "),
    description: [trip.carrier, trip.gate && `${words.gate} ${trip.gate}`, trip.reference && `${words.reference} ${trip.reference}`, ...seats].filter(Boolean).join("\n"),
    // Between two files with the same number the later one counts, so a delay may also shrink. Cancelled beats them all.
    sequence: trip.status === "cancelled" ? 1 : 0,
    cancelled: trip.status === "cancelled",
    remind: 120,
  };
}
