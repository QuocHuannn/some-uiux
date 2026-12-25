/** @registry part-of="template-charity" */
/* The sums and dates of the page, without React: what a gift buys after the card fee, when a monthly one is taken, who still fits on a shift. */
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import type { Charity, Gift, Monthly, Shift, Signup, Stop } from "./charity-data";

/* ── Money, in minor units ── */

export type Fee = Charity["gift"]["fee"];

export const unitCost = (c: Pick<Charity, "unit">) => c.unit.costs.reduce((a, x) => a + x.amount, 0);
/** What the card company keeps of a charge. */
export const feeOn = (charge: number, fee: Fee) => Math.min(charge, Math.round(charge * fee.rate) + fee.fixed);
export const arrives = (charge: number, fee: Fee) => charge - feeOn(charge, fee);
/** The smallest charge that leaves at least `amount` after the fee. */
export function chargeToCover(amount: number, fee: Fee): number {
  let c = Math.max(amount, Math.floor((amount + fee.fixed) / (1 - fee.rate)) - 2);
  while (arrives(c, fee) < amount) c++;
  return c;
}
/** Whole units an amount pays for, and what is left towards the next. */
export function buys(arrived: number, cost: number): { units: number; rest: number } {
  const units = Math.max(0, Math.floor(arrived / cost));
  return { units, rest: Math.max(0, arrived - units * cost) };
}

export function amountProblem(amount: number | null, c: Charity, money: (n: number) => string): string | null {
  if (!amount) return "Choose an amount";
  if (amount < c.gift.min) return `The smallest gift we can take by card is ${money(c.gift.min)}; the fee eats anything less`;
  if (amount > c.gift.max) return `For more than ${money(c.gift.max)}, ring ${c.contact.name} and skip the card fee`;
  return null;
}

/* ── Days: ISO strings on the charity's calendar ── */

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const utc = (iso: string) => {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => isoOf(utc(iso) + n * 86400000);
export const weekdayOf = (iso: string) => new Date(utc(iso)).getUTCDay();
export const dayLabel = (iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(iso)));

export interface Clock {
  day: string;
  minute: number;
}
export function clockIn(timeZone: string, t: Date): Clock {
  const w = wallTime(t, timeZone);
  return { day: `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`, minute: w.hour * 60 + w.minute };
}

/** The same day next month, or the last day of a month too short for it. Always counted from `dayOfMonth`, so the 31st comes back after February. */
export function monthAfter(iso: string, dayOfMonth: number, months = 1): string {
  const [y = 0, m = 1] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return isoOf(Date.UTC(y, m - 1 + months, Math.min(dayOfMonth, last)));
}

/** The next time the van stands somewhere, today included until it leaves. */
export function nextStop(stops: readonly Stop[], now: Clock): { stop: Stop; day: string; here: boolean } | null {
  for (let i = 0; i <= 7; i++) {
    const day = addDays(now.day, i);
    const on = stops.filter((s) => s.weekday === weekdayOf(day)).sort((a, b) => a.from.localeCompare(b.from));
    const stop = on.find((s) => i > 0 || minutes(s.to) > now.minute);
    if (stop) return { stop, day, here: i === 0 && minutes(stop.from) <= now.minute };
  }
  return null;
}

/* ── A monthly gift ── */

export function startMonthly(gift: Gift, last4: string, reference: string, today: string): Monthly {
  const dayOfMonth = Number(today.slice(8));
  return { amount: gift.amount, charge: gift.charge, dayOfMonth, last4, reference, name: gift.name, next: monthAfter(today, dayOfMonth) };
}
/** After a refused charge is paid: the calendar goes on from the month that failed, not from today. */
export const paidLate = (m: Monthly, last4: string): Monthly => ({ ...m, last4, failed: undefined, next: monthAfter(m.failed?.on ?? m.next, m.dayOfMonth) });
/** Leaves out one month: the one that failed, or else the next. */
export const skipMonth = (m: Monthly): Monthly => ({ ...m, failed: undefined, next: monthAfter(m.failed?.on ?? m.next, m.dayOfMonth) });

/* ── Shifts ── */

export const freeIn = (s: Shift, role: string) => Math.max(0, (s.places[role]?.total ?? 0) - (s.places[role]?.taken ?? 0));
export const freeOn = (s: Shift) => Object.keys(s.places).reduce((n, r) => n + freeIn(s, r), 0);

/** gone: started. shut: too close to the start to sign up. full: no place left. */
export function shiftState(s: Shift, now: Clock | null, closes: number): "gone" | "shut" | "full" | "open" {
  if (now) {
    const left = ((utc(s.day) - utc(now.day)) / 86400000) * 1440 + minutes(s.start) - now.minute;
    if (left <= 0) return "gone";
    if (left < closes) return "shut";
  }
  return freeOn(s) ? "open" : "full";
}

/** Whether two shifts need the same person at the same time. One that starts as another ends does not. */
export const overlap = (a: Shift, b: Shift) => a.day === b.day && minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end);

/** Why somebody cannot take these places, or null. */
export function signupProblem(s: Shift, role: string, people: number, mine: readonly Signup[]): "full" | "few" | "clash" | null {
  const free = freeIn(s, role);
  if (!free) return "full";
  if (people > free) return "few";
  return mine.some((m) => m.shift.id === s.id || overlap(m.shift, s)) ? "clash" : null;
}

/* ── Files ── */

export function calendarFile(c: Charity, s: Signup, role: string, made: Date): string {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, "");
  const at = (time: string) => {
    const [y = 0, m = 1, d = 1] = s.shift.day.split("-").map(Number);
    return stamp(zonedInstant(c.timeZone, y, m, d, Number(time.slice(0, 2)), Number(time.slice(3, 5))));
  };
  const text = (x: string) => x.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${text(c.name)}//Shifts//EN`, "BEGIN:VEVENT", `UID:${s.shift.id.replace(/[^\w-]/g, "")}@${c.contact.email.split("@")[1] ?? "charity"}`, `DTSTAMP:${stamp(made)}`, `DTSTART:${at(s.shift.start)}`, `DTEND:${at(s.shift.end)}`, `SUMMARY:${text(`${c.name}: ${role}`)}`, `LOCATION:${text(s.shift.place)}`, `DESCRIPTION:${text(`${c.shifts.bring} ${c.contact.name}: ${c.contact.phone}`)}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

export function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
