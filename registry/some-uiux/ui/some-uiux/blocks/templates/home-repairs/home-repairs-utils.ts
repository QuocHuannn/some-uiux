/** @registry part-of="template-home-repairs" */
/* The sums of the page, without React: what a job may cost, when a bucket is full, which visits can still be taken and what cancelling costs. */
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { addDays, dayIn, dayText, holidayOn, openingStatus, rangesOn, timeText, type OpeningSchedule } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import { VESSELS, type Crew, type DiarySlot, type Option, type Problem, type Question, type Range, type VesselId, type Visit } from "./home-repairs-data";

/* ── Price ── */

export type Answers = Record<string, string>;
/** What somebody chose when they do not know. Same as not answering, but said. */
export const UNSURE = "unsure";

export const chosen = (q: Question, a: Answers): Option | undefined => q.options.find((o) => o.id === a[q.id]);
/** The first answer that makes it a job for somebody else. */
export const refusal = (p: Problem, a: Answers) => p.questions.map((q) => (comesUp(q, a) === "yes" ? chosen(q, a)?.refuse : undefined)).find(Boolean);

/** Whether a question comes up: "maybe" while the answer it hangs on is open. */
export function comesUp(q: Question, a: Answers): "yes" | "maybe" | "no" {
  if (!q.when) return "yes";
  const before = a[q.when.question];
  return !before || before === UNSURE ? "maybe" : q.when.is.includes(before) ? "yes" : "no";
}
/** The first hour is paid whole, then every quarter that has begun. */
export const labour = (minutes: number, rates: { first: number; quarter: number }) => rates.first + Math.ceil(Math.max(0, minutes - 60) / 15) * rates.quarter;

export interface Estimate {
  /** The shortest and the longest it can be. */
  minutes: Range;
  /** Labour beyond the first hour, in the cheapest case and in the dearest. */
  more: Range;
  /** Parts in those two cases, so the lines add up to the total. */
  parts: Range;
  total: Range;
}
/** Every way the open questions can still go, one set of options each. There are a few dozen at most. */
function cases(p: Problem, a: Answers): Option[][] {
  let all: { answers: Answers; options: Option[] }[] = [{ answers: a, options: [] }];
  for (const q of p.questions)
    all = all.flatMap((x) => {
      if (comesUp(q, x.answers) !== "yes") return [x];
      const o = chosen(q, x.answers);
      return (o ? [o] : q.options.filter((y) => !y.refuse)).map((y) => ({ answers: { ...x.answers, [q.id]: y.id }, options: [...x.options, y] }));
    });
  return all.map((x) => x.options);
}
export function estimate(c: Pick<Crew, "rates">, p: Problem, a: Answers): Estimate {
  const each = cases(p, a).map((options) => {
    const end = (i: 0 | 1) => {
      const minutes = p.minutes[i] + options.reduce((n, o) => n + (o.minutes?.[i] ?? 0), 0);
      const parts = p.parts[i] + options.reduce((n, o) => n + (o.parts?.[i] ?? 0), 0);
      const more = labour(minutes, c.rates) - c.rates.first;
      return { minutes, parts, more, total: c.rates.first + more + parts };
    };
    return { low: end(0), high: end(1) };
  });
  const low = each.reduce((m, x) => (x.low.total < m.low.total ? x : m)).low;
  const high = each.reduce((m, x) => (x.high.total > m.high.total ? x : m)).high;
  return { minutes: [Math.min(...each.map((x) => x.low.minutes)), Math.max(...each.map((x) => x.high.minutes))], more: [low.more, high.more], parts: [low.parts, high.parts], total: [low.total, high.total] };
}
/** How much the top figure can still fall, or the bottom one rise, once this question is answered. */
export function stillOpen(c: Pick<Crew, "rates">, p: Problem, a: Answers, q: Question): number {
  if (chosen(q, a)) return 0;
  const width = (x: Answers) => {
    const t = estimate(c, p, x).total;
    return t[1] - t[0];
  };
  return Math.max(...q.options.filter((o) => !o.refuse).map((o) => width({ ...a, [q.id]: UNSURE }) - width({ ...a, [q.id]: o.id })));
}
export const rangeText = (r: Range, say: (n: number) => string) => (r[0] === r[1] ? say(r[0]) : `${say(r[0])} to ${say(r[1])}`);
export const hoursText = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);

/* ── The bucket ── */

/** One drop. The US Geological Survey measured taps and works with this; real ones are between a fifth and a third of a millilitre. */
export const DROP_ML = 0.25;
export const litresOf = (v: VesselId) => VESSELS.find((x) => x.id === v)?.litres ?? 10;
export const mlPerMinute = (rate: number) => rate * DROP_ML;
/** Minutes until it is full. */
export const lasts = (rate: number, litres: number) => (litres * 1000) / mlPerMinute(rate);
/** Fuller than this fast, and it is no longer something to book a visit for. */
export const RUNS_UNDER = 180;
export const isRunning = (rate: number, litres: number) => lasts(rate, litres) < RUNS_UNDER;

/** After so many minutes: how much is in it, and how often it had to be emptied on the way. */
export function levelAfter(rate: number, litres: number, minutes: number): { total: number; emptied: number; level: number } {
  const total = (mlPerMinute(rate) * Math.max(0, minutes)) / 1000;
  const emptied = Math.floor(total / litres + 1e-9);
  return { total, emptied, level: Math.max(0, total - emptied * litres) };
}

/** Times to write on the side of the bucket: midnights when it lasts for days, else every so many whole hours. */
export function timeTicks(now: Date, minutes: number, zone: string): Date[] {
  const step = [1, 3, 6, 24].find((h) => minutes / 60 / h <= 7 && (h === 24 || minutes <= 2880)) ?? 24;
  const out: Date[] = [];
  const today = dayIn(zone, now);
  const every = step === 24 ? Math.max(1, Math.ceil(minutes / 1440 / 7)) : 1;
  for (let d = 0; d <= minutes / 1440 + 1; d += every)
    for (let h = 0; h < 24; h += step) {
      const t = at(addDays(today, d), `${String(h).padStart(2, "0")}:00`, zone);
      if (t > now && t.getTime() - now.getTime() < minutes * 60000) out.push(t);
    }
  return out;
}

/** Drips a minute from the moments somebody pressed: the middle one of the last gaps, so one late press does not matter. Null before three. */
export function rateFrom(presses: readonly number[]): number | null {
  const gaps = presses.slice(1).map((t, i) => t - presses[i]!).slice(-6).sort((a, b) => a - b);
  if (gaps.length < 2) return null;
  const mid = gaps.length >> 1;
  const gap = gaps.length % 2 ? gaps[mid]! : (gaps[mid - 1]! + gaps[mid]!) / 2;
  return Math.max(1, Math.min(400, Math.round(60000 / gap)));
}
/** A pause this long means that somebody began again. */
export const NEW_COUNT = 40000;

/** How high the water stands (0 to 1) in a bucket that is narrower at the bottom, for a share of its volume. `foot` is the bottom's width over the top's. */
export function heightFor(share: number, foot: number): number {
  const volume = (h: number) => {
    const r = foot + (1 - foot) * h;
    return (h * (foot * foot + foot * r + r * r)) / (foot * foot + foot + 1);
  };
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (volume(mid) < share) lo = mid;
    else hi = mid;
  }
  return Math.min(1, Math.max(0, (lo + hi) / 2));
}
export function spanText(minutes: number): string {
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} minutes`;
  const h = Math.round(minutes / 60);
  if (h < 48) return h === 1 ? "an hour" : `${h} hours`;
  return `${Math.round(h / 24)} days`;
}
export const litresText = (l: number, locale: string) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: l < 10 ? 1 : 0 }).format(l)} ${Math.round(l * 10) === 10 ? "litre" : "litres"}`;

/* ── Visits ── */

function at(day: string, time: string, zone: string): Date {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  return zonedInstant(zone, y, m, d, Number(time.slice(0, 2)), Number(time.slice(3, 5)));
}
export const startOf = (s: Pick<DiarySlot, "day" | "from">, zone: string) => at(s.day, s.from, zone);
export const endOf = (s: Pick<DiarySlot, "day" | "to">, zone: string) => at(s.day, s.to, zone);
export const sameSlot = (a: Pick<DiarySlot, "day" | "from"> | null | undefined, b: Pick<DiarySlot, "day" | "from"> | null | undefined) => !!a && !!b && a.day === b.day && a.from === b.from;

/** The day after so many working days: days with office hours that are not a holiday. */
export function workingDay(c: Pick<Crew, "office" | "holidays">, from: string, n: number): string {
  let day = from;
  for (let left = n, i = 0; left > 0 && i < 60; i++) {
    day = addDays(day, 1);
    if (rangesOn(day, { hours: c.office, holidays: c.holidays }).length && !holidayOn(day, c.holidays)) left--;
  }
  return day;
}

export type SlotState = "open" | "full" | "shut" | "early" | "long";
/** shut: over, or too close to its start. early: the part is not here yet. long: the job may not be done by evening. */
export function slotState(c: Crew, s: DiarySlot, now: Date, p: Problem, minutes: Range): SlotState {
  if (startOf(s, c.timeZone).getTime() - now.getTime() < c.closes * 60000) return "shut";
  if (p.lead && s.day < workingDay(c, dayIn(c.timeZone, now), p.lead)) return "early";
  if (minutes[1] > c.longJob && s.from >= "12:00") return "long";
  return s.left > 0 ? "open" : "full";
}

/** Until when a visit can be cancelled for nothing. */
export const freeUntil = (c: Crew, s: DiarySlot) => at(addDays(s.day, -1), c.cancel.until, c.timeZone);
export function visitState(c: Crew, v: Visit, now: Date): { over: boolean; begun: boolean; fee: number } {
  const begun = now >= startOf(v.slot, c.timeZone);
  return { over: now >= endOf(v.slot, c.timeZone), begun, fee: now < freeUntil(c, v.slot) ? 0 : c.cancel.fee };
}

/** When somebody has looked at the photos: the same day if they come early on a day the office works, else the next one. */
export function photosBy(c: Crew, now: Date): { day: string; time: string } {
  const today = dayIn(c.timeZone, now);
  const open = rangesOn(today, { hours: c.office, holidays: c.holidays }).some((r) => r.end >= c.photos.ready);
  if (open && now < at(today, c.photos.by, c.timeZone)) return { day: today, time: c.photos.ready };
  return { day: workingDay(c, today, 1), time: c.photos.late };
}

/** Who answers the phone. */
export function onThePhone(c: Crew, now: Date): { who: "office" | "late" | "nobody"; until: Date | null; next: Date | null } {
  const office: OpeningSchedule = { hours: c.office, holidays: c.holidays, timeZone: c.timeZone };
  const late: OpeningSchedule = { hours: c.late.hours, holidays: c.holidays?.map((h) => ({ ...h, hours: c.late.onHolidays })), timeZone: c.timeZone };
  const o = openingStatus(now, office);
  if (o.isOpen) return { who: "office", until: o.closes, next: null };
  const l = openingStatus(now, late);
  if (l.isOpen) return { who: "late", until: l.closes, next: null };
  const next = [o.opens, l.opens].filter((x): x is Date => !!x).sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
  return { who: "nobody", until: null, next };
}

/** A UK postcode: the area, then a digit and two letters. */
const UK = /^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/;
/** "NE30 1AB" is in the area when its first half is on the list. Half a code is not enough to find a door. */
export function areaProblem(c: Crew, code: string): "empty" | "short" | "far" | null {
  const bare = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const clean = bare(code);
  if (!clean) return "empty";
  const sample = bare(c.area.example);
  const uk = UK.exec(clean);
  if (UK.test(sample) ? !uk : clean.length < sample.length) return "short";
  // Other codes are matched from the front.
  return (uk ? c.area.codes.includes(uk[1]!) : c.area.codes.some((x) => clean.startsWith(x))) ? null : "far";
}

export const whenText = (d: Date, c: Pick<Crew, "timeZone" | "locale">, now?: Date) => {
  const day = dayIn(c.timeZone, d);
  const today = now && dayIn(c.timeZone, now);
  const name = day === today ? "today" : today && day === addDays(today, 1) ? "tomorrow" : dayText(day, c.locale, { weekday: "long", ...(today && day > addDays(today, 6) ? { day: "numeric", month: "long" } : {}) });
  return `${name} at ${timeText(d, c.timeZone, c.locale, 24)}`;
};

export const visitEvent = (c: Crew, v: Visit, label: string): CalendarEvent => ({
  id: v.reference,
  title: `${c.name}: ${label}`,
  start: `${v.slot.day}T${v.slot.from}`,
  end: `${v.slot.day}T${v.slot.to}`,
  timeZone: c.timeZone,
  location: `${v.address}, ${v.postcode}`,
  description: `We arrive between ${v.slot.from} and ${v.slot.to}, and ring when we set off. ${v.reference}. ${c.contact.phone}`,
  remind: 60,
});
