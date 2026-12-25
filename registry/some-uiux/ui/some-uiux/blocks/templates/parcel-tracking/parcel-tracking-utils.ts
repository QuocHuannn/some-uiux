/** @registry part-of="template-parcel-tracking" */
/* The rules of the page, without React: reading a tracking number, when the van gets to you, what can still be changed, and what customs costs. */
import { wallTime } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import type { Courier, Instruction, Parcel, PickupPoint } from "./parcel-tracking-data";

/* ── The number: letters of the courier, eight digits and a check digit ── */

/** The check digit after a row of digits (Luhn): it catches one wrong digit and most swapped pairs. */
export function checkDigit(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 0) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
}

export type NumberProblem = "empty" | "letters" | "short" | "long" | "typo";

/** Reads what was typed or pasted: spaces, dashes and small letters are fine, and the courier's letters can be left out. */
export function readNumber(text: string, prefix: string, length = 9): { number: string } | { problem: NumberProblem; digits: number } {
  const plain = text.toUpperCase().replace(/[\s.\-–]/g, "");
  if (!plain) return { problem: "empty", digits: 0 };
  const body = plain.startsWith(prefix) ? plain.slice(prefix.length) : plain;
  const digits = body.length;
  if (!/^\d*$/.test(body)) return { problem: "letters", digits };
  if (digits < length) return { problem: "short", digits };
  if (digits > length) return { problem: "long", digits };
  if (checkDigit(body.slice(0, -1)) !== Number(body.slice(-1))) return { problem: "typo", digits };
  return { number: prefix + body };
}

/** "FV 4417 2086 5". */
export const showNumber = (n: string) => n.replace(/^([A-Z]+)(\d{4})(\d{4})(\d+)$/, "$1 $2 $3 $4");

/* ── Days and clocks: ISO days on the courier's calendar ── */

const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const addDays = (iso: string, n: number) => new Date(utc(iso) + n * 86400000).toISOString().slice(0, 10);
export const weekdayOf = (iso: string) => new Date(utc(iso)).getUTCDay();
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86400000);
export const dayText = (iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(iso)));
export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const clockText = (minute: number) => {
  const m = ((minute % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export interface Clock {
  day: string;
  minute: number;
}
export function clockIn(timeZone: string, t: Date | number): Clock {
  const w = wallTime(t, timeZone);
  return { day: `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`, minute: w.hour * 60 + w.minute };
}

/** today, tomorrow, or "Thursday 11 March". */
export function dayWord(iso: string, today: string, locale: string): string {
  const n = daysBetween(today, iso);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : dayText(iso, locale);
}

/** Whether the vans go out that day. */
export const drives = (iso: string, c: Pick<Courier, "delivery">) => c.delivery.weekdays.includes(weekdayOf(iso)) && !c.delivery.closed.some((x) => x.day === iso);

/** The days a parcel can be delivered on, after `from` and up to and including `until`. */
export function deliveryDays(from: string, until: string, c: Pick<Courier, "delivery">, most = 6): string[] {
  const days: string[] = [];
  for (let d = addDays(from, 1); d <= until && days.length < most; d = addDays(d, 1)) if (drives(d, c)) days.push(d);
  return days;
}

/* ── The van ── */

/** Doors the driver still has to go to before yours. */
export const stopsAhead = (p: Pick<Parcel, "van">) => (p.van ? Math.max(0, p.van.yours - p.van.done - 1) : 0);

/** From when to when the van can be at the door, in minutes of the day and rounded to five: the later end leaves room for a slow stop in three. */
export function vanWindow(p: Pick<Parcel, "van">, now: Clock, perStop: number): [number, number] | null {
  if (!p.van) return null;
  const ahead = stopsAhead(p);
  const early = now.minute + ahead * perStop;
  const late = now.minute + Math.round((ahead + 1) * perStop * 1.34) + 5;
  return [Math.floor(early / 5) * 5, Math.ceil(late / 5) * 5];
}

/** When the van has been everywhere, which is when it drops what is left at the collection points. */
export const roundEnds = (p: Pick<Parcel, "van">, now: Clock, perStop: number) => now.minute + (p.van ? p.van.stops - p.van.done : 0) * perStop;

/* ── What can still be changed ── */

/** Why nothing can be changed any more, or null. */
export function locked(p: Parcel, c: Courier): "customs" | "near" | "done" | null {
  if (p.place === "customs") return "customs";
  if (p.place === "door" || p.place === "neighbour" || p.handed) return "done";
  if (p.place === "van" && stopsAhead(p) < c.van.lock) return "near";
  return null;
}

const SIZES = ["small", "medium", "large"] as const;
export const fits = (p: Pick<Parcel, "size">, at: PickupPoint) => SIZES.indexOf(p.size) <= SIZES.indexOf(at.max);

/** The next time a point is open at or after a moment: that moment itself when it is open then. */
export function openFrom(at: PickupPoint, from: Clock): { day: string; minute: number; until: number } | null {
  for (let i = 0; i < 14; i++) {
    const day = addDays(from.day, i);
    const hours = at.hours[weekdayOf(day)];
    if (!hours) continue;
    const [open, close] = [minutesOf(hours[0]), minutesOf(hours[1])];
    const start = i === 0 ? Math.max(open, from.minute) : open;
    if (start < close) return { day, minute: start, until: close };
  }
  return null;
}

/** Half an hour to find it on the shelf. */
const FIND = 30;

/** When a parcel can be collected at a point: after this round when it is on the van, else after the next one, or almost at once from the depot it is lying in. */
export function readyAt(p: Parcel, at: PickupPoint, now: Clock, c: Courier): { day: string; minute: number; until: number } | null {
  if (p.place === "van") return openFrom(at, { day: now.day, minute: Math.ceil((roundEnds(p, now, c.van.perStop) + 15) / 15) * 15 });
  if (p.place === "depot" && at.depot) {
    const from = Math.ceil((now.minute + FIND) / 15) * 15;
    return openFrom(at, from < 1440 ? { day: now.day, minute: from } : { day: addDays(now.day, 1), minute: 0 });
  }
  const next = deliveryDays(now.day, addDays(now.day, 14), c, 1)[0];
  return next ? openFrom(at, { day: next, minute: 12 * 60 }) : null;
}

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function neighbourProblem(name: string, line: string, p: Parcel): { name?: string; line?: string } {
  const out: { name?: string; line?: string } = {};
  if (plain(name).length < 2) out.name = "Who should the driver ask for?";
  if (!plain(line)) out.line = "The driver needs a door to knock on";
  else if (plain(line) === plain(p.to.line) || plain(line) === plain(p.to.house)) out.line = "That’s your own door. Which neighbour’s?";
  return out;
}

/** A point's name inside a sentence. */
export const pointName = (at: PickupPoint | undefined) => (!at ? "a collection point" : at.depot ? "our depot" : at.name);

export function instructionText(i: Instruction, p: Parcel, c: Courier, today: string): string {
  if (i.kind === "day") return `To your door ${dayWord(i.day, today, c.locale)}`;
  if (i.kind === "neighbour") return `With ${i.name}, ${i.line}`;
  if (i.kind === "point") return `To ${pointName(c.points.find((x) => x.id === i.point))}, for you to collect`;
  return `To your door, ${p.to.line}`;
}

/** What somebody may read who only has the number: no address, not which neighbour, and not the code that gets the parcel handed over. */
export function redact(p: Parcel): Parcel {
  return {
    ...p,
    to: { name: "", house: "", line: "", town: p.to.town },
    collect: p.collect && { ...p.collect, code: "" },
    plan: p.plan.kind === "neighbour" ? { kind: "neighbour", name: "A neighbour", line: "their door" } : p.plan,
    handed: p.handed && p.place === "neighbour" ? { ...p.handed, to: "a neighbour", note: "The code from your label shows you which one." } : p.handed,
    events: p.events.map((e) => (e.place === "neighbour" ? { ...e, text: "Left with a neighbour" } : e.text.startsWith("You asked") ? { ...e, text: "You asked for a change" } : e)),
  };
}

/* ── Customs ── */

/** What is owed on something from outside the customs area, in minor units. Tax is on the goods, the postage and the duty; every line is rounded once. */
export function customsSum(goods: number, postage: number, c: Pick<Courier, "customs">): { duty: number; tax: number; fee: number; total: number } {
  const duty = goods > c.customs.dutyFrom ? Math.round((goods * c.customs.dutyRate) / 10000) : 0;
  const tax = Math.round(((goods + postage + duty) * c.customs.taxRate) / 10000);
  return { duty, tax, fee: c.customs.fee, total: duty + tax + c.customs.fee };
}
export const percent = (basis: number) => `${basis / 100}%`;
