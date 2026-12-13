/** @registry part-of="schedule-assistant" */
/* Pure helpers of the schedule assistant: clock and day text of instants in a zone, the picked day's events and
   findSlots, which ranks meeting times across time zones. The event shape is the day agenda's (schedule-utils). No React. */
import { dayKey } from "@/components/ui/some-uiux/calendar/calendar-utils";
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import type { AgendaEvent } from "@/components/ui/some-uiux/blocks/schedule/schedule-utils";

export type HourCycle = "12" | "24";

/* ── Clock and day text ── */

/** The viewer's clock when none is asked for: "12" or "24". */
export function localHourCycle(locale?: string): HourCycle {
  const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  return cycle === "h11" || cycle === "h12" ? "12" : "24";
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Minutes after midnight as "9:00 AM" or, on a 24 hour clock, "9:00". */
export function clockText(minutes: number, hc: HourCycle): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  if (hc === "24") return `${h}:${pad(m)}`;
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
}

/** "9:00 to 11:00 AM", or "9:00 AM to 12:00 PM" when the two sides differ in AM/PM. 24 hour: "9:00 to 11:00". */
export function rangeText(from: number, to: number, hc: HourCycle): string {
  if (hc === "24") return `${clockText(from, hc)} to ${clockText(to, hc)}`;
  const sameHalf = Math.floor(from / 60) % 24 < 12 === Math.floor(to / 60) % 24 < 12;
  const a = clockText(from, hc);
  return sameHalf ? `${a.replace(/ [AP]M$/, "")} to ${clockText(to, hc)}` : `${a} to ${clockText(to, hc)}`;
}

/** Minutes after midnight of an instant on the clock of `timeZone`. */
export function minutesOf(t: Date | number, timeZone: string): number {
  const w = wallTime(t, timeZone);
  return w.hour * 60 + w.minute;
}

/** "10:30 to 11:15 AM" for two instants in a zone. */
export function instantRange(start: Date, end: Date, timeZone: string, hc: HourCycle): string {
  const from = minutesOf(start, timeZone);
  let to = minutesOf(end, timeZone);
  if (to < from) to += 1440;
  return rangeText(from, to, hc);
}

/** "10:30 AM" for an instant in a zone. */
export const instantClock = (t: Date, timeZone: string, hc: HourCycle) => clockText(minutesOf(t, timeZone), hc);

const dayFmt = new Map<string, Intl.DateTimeFormat>();
function dayFormat(timeZone: string, kind: "short" | "long"): Intl.DateTimeFormat {
  const key = `${timeZone}|${kind}`;
  let f = dayFmt.get(key);
  if (!f) {
    const o: Intl.DateTimeFormatOptions = kind === "short" ? { weekday: "short", month: "short", day: "numeric" } : { weekday: "long", month: "long", day: "numeric" };
    f = new Intl.DateTimeFormat("en-US", { timeZone, ...o });
    dayFmt.set(key, f);
  }
  return f;
}

/** "Thu, Dec 3" for an instant in a zone. */
export const shortDay = (t: Date, timeZone: string) => dayFormat(timeZone, "short").format(t);
/** "Thursday, December 3". */
export const longDay = (t: Date, timeZone: string) => dayFormat(timeZone, "long").format(t);

/** The calendar day (local midnight) of an instant as read in `timeZone`. */
export function dayOf(t: Date | number, timeZone: string): Date {
  const w = wallTime(t, timeZone);
  return new Date(w.year, w.month - 1, w.day);
}

/** The events that start on a calendar day of `timeZone`, in time order. */
export function eventsOn(events: readonly AgendaEvent[], day: Date, timeZone: string): AgendaEvent[] {
  const key = dayKey(day);
  return events.filter((e) => dayKey(dayOf(e.start, timeZone)) === key).sort((a, b) => a.start.getTime() - b.start.getTime());
}

/* ── findSlots ── */

export interface BusyBlock {
  start: Date;
  end: Date;
  /** Names the block in a reason: "Quarterly planning", "out of office". */
  title?: string;
}

export interface Participant {
  id: string;
  name: string;
  /** IANA zone of their clock. */
  timeZone: string;
  /** Working hours on their clock, "HH:MM". Default 09:00 to 17:00. */
  workingHours?: { from: string; to: string };
  busy?: readonly BusyBlock[];
  /** The asker. Reasons say "You have ...", and the slot's local times leave them out. */
  self?: boolean;
}

export interface SlotProposal {
  id: string;
  start: Date;
  end: Date;
  /** One line: why this slot is where it is. */
  reason: string;
  /** Each other person's local time of the slot. */
  local?: { name: string; timeZone: string }[];
}

export interface SlotConflict {
  start: Date;
  end: Date;
  reason: string;
}

export interface FindSlotsOptions {
  participants: readonly Participant[];
  /** The days to look at, read in `timeZone`. */
  days: readonly Date[];
  timeZone: string;
  /** Minutes. */
  duration: number;
  /** Minutes between candidate starts. Default 15. */
  step?: number;
  /** Slots to offer, one per day. Default 3. */
  limit?: number;
  /** A meeting this soon after a slot makes it back to back, which ranks it lower. Default 30. */
  buffer?: number;
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":");
  return Number(h) * 60 + Number(m ?? 0);
};

const hoursOf = (p: Participant) => ({ from: toMin(p.workingHours?.from ?? "09:00"), to: toMin(p.workingHours?.to ?? "17:00") });
const overlaps = (b: BusyBlock, start: number, end: number) => b.start.getTime() < end && b.end.getTime() > start;
const inHours = (p: Participant, start: Date, duration: number) => {
  const { from, to } = hoursOf(p);
  const m = minutesOf(start, p.timeZone);
  return m >= from && m + duration <= to;
};
const who = (p: Participant) => (p.self ? "You" : p.name);
const blockName = (b: BusyBlock) => b.title ?? "a meeting";

function conflictReason(p: Participant, b: BusyBlock) {
  const t = blockName(b);
  if (/^out of office/i.test(t)) return `${who(p)} ${p.self ? "are" : "is"} out of office`;
  return `${who(p)} ${p.self ? "have" : "has"} ${t}`;
}

/**
 * Ranks start times across time zones: for each day, the earliest start that is free for everyone inside everyone's
 * working hours. One that runs straight into someone's next meeting ranks lower. A day with no such start is ruled out
 * with the reason. Nothing is read or sent: it only computes.
 */
export function findSlots(o: FindSlotsOptions): { proposals: SlotProposal[]; conflicts: SlotConflict[] } {
  const step = Math.max(1, o.step ?? 15);
  const limit = o.limit ?? 3;
  const buffer = o.buffer ?? 30;
  const others = o.participants.filter((p) => !p.self).map((p) => ({ name: p.name, timeZone: p.timeZone }));
  const found: { day: Date; start: Date; end: Date; penalty: string | null }[] = [];
  const conflicts: SlotConflict[] = [];

  for (const day of o.days) {
    const y = day.getFullYear();
    const mo = day.getMonth() + 1;
    const d = day.getDate();
    let best: (typeof found)[number] | null = null;
    let firstInHours: { start: Date; end: Date } | null = null;
    for (let m = 0; m + o.duration <= 1440; m += step) {
      const start = zonedInstant(o.timeZone, y, mo, d, Math.floor(m / 60), m % 60);
      const end = new Date(start.getTime() + o.duration * 60000);
      if (!o.participants.every((p) => inHours(p, start, o.duration))) continue;
      firstInHours ??= { start, end };
      if (o.participants.some((p) => p.busy?.some((b) => overlaps(b, start.getTime(), end.getTime())))) continue;
      let penalty: string | null = null;
      for (const p of o.participants) {
        const next = p.busy?.find((b) => b.start.getTime() >= end.getTime() && b.start.getTime() < end.getTime() + buffer * 60000);
        if (next) {
          penalty = `${p.self ? "You have" : `${p.name} has`} ${blockName(next)} right after`;
          break;
        }
      }
      if (!best || (best.penalty && !penalty)) best = { day, start, end, penalty };
      if (!penalty) break;
    }
    if (best) found.push(best);
    else if (firstInHours) {
      for (const p of o.participants) {
        const b = p.busy?.find((x) => overlaps(x, firstInHours!.start.getTime(), firstInHours!.end.getTime()));
        if (b) {
          conflicts.push({ ...firstInHours, reason: conflictReason(p, b) });
          break;
        }
      }
    }
  }

  const ranked = found
    .map((f, i) => ({ f, i }))
    .sort((a, b) => Number(!!a.f.penalty) - Number(!!b.f.penalty) || a.i - b.i)
    .slice(0, limit)
    .map(({ f }) => f)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const proposals: SlotProposal[] = ranked.map((f) => ({
    id: `slot-${f.start.getTime()}`,
    start: f.start,
    end: f.end,
    reason: f.penalty ? `Free, but ${f.penalty}` : "Everyone is free, inside everyone's working hours",
    local: others,
  }));
  return { proposals, conflicts };
}
