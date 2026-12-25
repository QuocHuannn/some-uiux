/** @registry part-of="template-notary-office" */
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { addDays, dayIn, dayText, rangesOn } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { Act, Answers, Busy, Office, Option, PublicFee, Signer, Slot, Thing, Visit } from "./notary-office-data";

/** Minutes between two starting times. */
export const STEP = 30;
export const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/* ── What an act comes to ── */

/** The option that stands for each question: the one picked, else the first. */
export const picked = (act: Act, answers: Answers): { question: string; option: Option }[] => act.questions.map((q) => ({ question: q.id, option: q.options.find((o) => o.id === answers[q.id]) ?? q.options[0]! }));

export interface Plan {
  /** Everybody with a line, in the order they sign; the notary last. */
  signers: Signer[];
  /** The ones the visitor brings along on the day. */
  coming: Signer[];
  fee: number;
  minutes: number;
  fees: PublicFee[];
  /** The office's own second witness has to be in. */
  needsStaff: boolean;
  refuse?: Option["refuse"];
}

export function planOf(office: Office, act: Act, answers: Answers): Plan {
  const choices = picked(act, answers);
  const on = (q: string, o: string) => choices.some((c) => c.question === q && c.option.id === o);
  const all = (wanted?: Answers) => !!wanted && Object.entries(wanted).every(([q, o]) => on(q, o));
  const guests: Signer[] = [...act.signers, ...choices.flatMap((c) => c.option.signers ?? [])].filter((s) => !s.only || all(s.only)).map((s) => ({ ...s, later: s.later || all(s.laterIf) }));
  const needsStaff = on("witness", "staff") && !!office.staff;
  const signers = guests.map((s) => ({ ...s, things: [...s.things, ...choices.flatMap((c) => c.option.things?.[s.id] ?? [])] }));
  if (needsStaff) signers.push({ id: "staff", tab: "Our witness", role: office.staff!.role, who: "staff", name: office.staff!.name, things: [] });
  signers.push({ id: "notary", tab: "Notary", role: office.notary.role, who: "notary", name: office.notary.name, things: [] });
  return {
    signers,
    coming: signers.filter((s) => s.who === "guest" && !s.later),
    fee: act.fee + choices.reduce((n, c) => n + (c.option.fee ?? 0), 0),
    minutes: act.minutes + choices.reduce((n, c) => n + (c.option.minutes ?? 0), 0),
    fees: [...(act.fees ?? []), ...choices.flatMap((c) => c.option.fees ?? [])].map((f) => ({ ...f, amount: f.amount * (choices.find((c) => c.question === f.each)?.option.times ?? 1) })),
    needsStaff,
    refuse: choices.find((c) => c.option.refuse)?.option.refuse,
  };
}

export const keyOf = (act: Act, signer: Signer, thing: Thing) => (thing.shared ? `${signer.id}.${thing.id}` : `${act.id}.${signer.id}.${thing.id}`);
/** What has to be ready before the visit. Things only some people have do not count, nor does what comes another day. */
export const needed = (act: Act, plan: Plan): { key: string; signer: Signer; thing: Thing }[] => plan.coming.flatMap((signer) => signer.things.filter((t) => !t.ifAny).map((thing) => ({ key: keyOf(act, signer, thing), signer, thing })));

/* ── Money ── */

/** British Columbia's property transfer tax for a home, in cents. */
export function transferTax(price: number): number {
  const part = (from: number, to: number) => Math.max(0, Math.min(price, to) - from);
  return Math.round(part(0, 20000000) * 0.01 + part(20000000, 200000000) * 0.02 + part(200000000, Infinity) * 0.03 + part(300000000, Infinity) * 0.02);
}
/** What a first time buyer who qualifies does not pay, in cents. */
export function firstHomeRelief(price: number): number {
  if (price <= 50000000) return transferTax(price);
  if (price <= 83500000) return 800000;
  if (price < 86000000) return Math.round((800000 * (86000000 - price)) / 2500000);
  return 0;
}

export interface Line {
  id: string;
  label: string;
  amount: number;
  source?: string;
  /** Not part of the total. */
  later?: boolean;
}
/** Every line of the bill, and what they add up to. Taxes go on the office's fee, and on the public fees that say so. */
export function bill(office: Office, act: Act, plan: Plan, answers: Answers, price: number): { lines: Line[]; later: Line[]; total: number } {
  const lines: Line[] = [{ id: "fee", label: "Our fee", amount: plan.fee }];
  for (const t of office.taxes) {
    const also = plan.fees.filter((f) => !f.later && f.taxed?.by.includes(t.id));
    lines.push({ id: t.id, label: [t.label, ...also.map((f) => f.taxed!.as)].join(" and "), amount: Math.round((plan.fee + also.reduce((n, f) => n + f.amount, 0)) * t.share), source: t.source });
  }
  if (act.transfer) {
    const { first } = act.transfer;
    const tax = transferTax(price);
    lines.push({ id: "transfer", label: "Property transfer tax", amount: tax, source: "transfer" });
    const relief = picked(act, answers).some((c) => c.question === first.question && c.option.id === first.option) ? firstHomeRelief(price) : 0;
    if (relief) lines.push({ id: "relief", label: "Off for a first home, if you qualify", amount: -relief, source: "first" });
  }
  lines.push(...plan.fees.filter((f) => !f.later));
  return { lines, later: plan.fees.filter((f) => f.later), total: lines.reduce((n, l) => n + l.amount, 0) };
}

/** "$485,000" or "485 000.50" to cents. Null when it is not a price. */
export function readPrice(text: string): number | null {
  const clean = text.replace(/[\s,$]/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(clean)) return null;
  const cents = Math.round(Number(clean) * 100);
  return cents > 0 ? cents : null;
}

/* ── Days and times ── */

export const isOpenDay = (office: Office, day: string) => rangesOn(day, office).length > 0;
/** The n-th open day after `day`; `day` itself for 0. Negative counts back. */
export function workingDays(office: Office, day: string, n: number): string {
  let at = day;
  const step = n < 0 ? -1 : 1;
  for (let left = Math.abs(n), guard = 0; left > 0 && guard < 400; guard++) {
    at = addDays(at, step);
    if (isOpenDay(office, at)) left--;
  }
  return at;
}
export const startOf = (office: Pick<Office, "timeZone">, s: Slot): Date => {
  const [y = 0, m = 1, d = 1] = s.day.split("-").map(Number);
  return zonedInstant(office.timeZone, y, m, d, Number(s.from.slice(0, 2)), Number(s.from.slice(3, 5)));
};
export const lastDay = (office: Office, now: Date) => addDays(dayIn(office.timeZone, now), office.ahead);
/**
 * The first day it could be signed: today, or once the papers are written. For a visit that is moved they are written by
 * the day it had, so it can go to any day from then on.
 */
export function firstDay(office: Office, act: Act, now: Date, had?: string): string {
  const day = workingDays(office, dayIn(office.timeZone, now), act.lead);
  return had && had < day ? had : day;
}
/** The last day it can be signed and still be finished on `by`. */
export const latestDay = (office: Office, act: Act, by: string) => workingDays(office, by, -act.done);

export type StartState = "open" | "booked" | "staff" | "past";
export interface Start extends Slot {
  state: StartState;
}
/** Every time a visit of `minutes` could start on a day, and why some can't. Lunch and closing time are never crossed. */
export function startsOn(office: Office, day: string, minutes: number, needsStaff: boolean, busy: readonly Busy[], now: Date): Start[] {
  const today = busy.filter((b) => b.day === day);
  const hits = (from: number, who: "notary" | "staff") => today.some((b) => (b.who ?? "notary") === who && from < mins(b.to) && from + minutes > mins(b.from));
  const staff = office.staff ? rangesOn(day, { hours: office.staff.hours, holidays: office.holidays }) : [];
  return rangesOn(day, office).flatMap((r) => {
    const list: Start[] = [];
    for (let at = mins(r.start); at + minutes <= mins(r.end); at += STEP) {
      const slot = { day, from: clock(at) };
      const state: StartState =
        startOf(office, slot).getTime() < now.getTime() + office.notice * 3600000
          ? "past"
          : hits(at, "notary")
            ? "booked"
            : needsStaff && (!staff.some((s) => at >= mins(s.start) && at + minutes <= mins(s.end)) || hits(at, "staff"))
              ? "staff"
              : "open";
      list.push({ ...slot, state });
    }
    return list;
  });
}

export type SlotProblem = "early" | "late" | "gone" | null;
/** Whether a time that was picked still stands after an answer or the diary changed. */
export function slotProblem(office: Office, act: Act, plan: Plan, slot: Slot, busy: readonly Busy[], now: Date, by: string, had?: string): SlotProblem {
  if (slot.day < firstDay(office, act, now, had)) return "early";
  if (by && slot.day > latestDay(office, act, by)) return "late";
  return startsOn(office, slot.day, plan.minutes, plan.needsStaff, busy, now).some((s) => s.from === slot.from && s.state === "open") ? null : "gone";
}

/* ── Words ── */

export function ordinal(n: number): string {
  const tens = n % 100;
  return `${n}${tens > 10 && tens < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
}
/** The date line, the way a signature page writes it: "this 7th day of January, 2027". */
export const datedText = (day: string) => `this ${ordinal(Number(day.slice(8)))} day of ${dayText(day, "en-CA", { month: "long" })}, ${day.slice(0, 4)}`;
export const longDay = (office: Office, day: string) => dayText(day, office.locale, { weekday: "long", day: "numeric", month: "long" });
export const spell = (minutes: number) => (minutes < 60 ? `${minutes} minutes` : minutes === 60 ? "An hour" : `An hour and ${minutes - 60} minutes`);
export const listOf = (words: string[]) => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

/** The free times of one day, to ask the others before one of them is booked. */
export const askFor = (office: Office, act: Act, day: string, times: string[], minutes: number) =>
  `Which of these can you make? ${longDay(office, day)}, starting at ${times.join(", ")}. ${spell(minutes)}, to sign a paper (${act.title.toLowerCase()}).\n\n${office.name}, ${office.address.lines.join(", ")}. Bring your ID, and don’t sign anything before.`;

/** What one person needs to know, to paste into a message. */
export function messageFor(office: Office, act: Act, signer: Signer, slot: Slot, host: string): string {
  const own = signer.id === "you";
  const things = signer.things.map((t) => `- ${t.text}${t.ifAny ? " (if you have one)" : ""}`);
  return [
    `${own ? "I’m" : host ? `${host} asks you to come along. You’re` : "You’re"} signing a paper (${act.title.toLowerCase()}) on ${longDay(office, slot.day)} at ${slot.from}.`,
    `${office.name}, ${office.address.lines.join(", ")}. Phone ${office.contact.phone}.`,
    `Bring:\n${things.join("\n")}`,
    "Please don’t sign anything before that.",
  ].join("\n\n");
}

export function visitEvent(office: Office, act: Act, plan: Plan, visit: Visit): CalendarEvent {
  const end = clock(mins(visit.slot.from) + visit.minutes);
  return {
    id: visit.reference,
    title: `${act.title}, ${office.name}`,
    start: `${visit.slot.day}T${visit.slot.from}`,
    end: `${visit.slot.day}T${end}`,
    timeZone: office.timeZone,
    location: office.address.lines.join(", "),
    description: [`Coming: ${listOf(plan.coming.map((s) => visit.names[s.id] || s.role))}.`, ...plan.coming.map((s) => `${visit.names[s.id] || s.role} brings: ${s.things.map((t) => t.text.toLowerCase()).join("; ")}.`), "Nobody signs before the visit."].join("\n"),
    remind: 24 * 60,
  };
}

/** A made-up diary, the same on every reload: some mornings are full, and the second witness is out now and then. */
export function demoDiary(from: string, to: string): Busy[] {
  const out: Busy[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const n = [...day].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    if (n % 7 === 0) out.push({ day, from: "09:00", to: "12:00" });
    else out.push({ day, from: clock(540 + (n % 4) * 30), to: clock(600 + (n % 4) * 30) });
    out.push({ day, from: clock(780 + ((n >> 3) % 5) * 30), to: clock(840 + ((n >> 3) % 5) * 30) });
    if (n % 5 === 0) out.push({ day, from: "13:00", to: "14:00", who: "staff" });
  }
  return out;
}
