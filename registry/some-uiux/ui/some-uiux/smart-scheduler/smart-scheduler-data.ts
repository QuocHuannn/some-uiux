/** @registry part-of="smart-scheduler" */
/*
 * Types, the reference parser and slot finder, and the sample calendars for SmartScheduler. Pure: no React, no clock.
 * Times are minutes from midnight on the organizer's clock; each person may carry an offset for their local time.
 */

export interface SchedulerPerson {
  id: string;
  name: string;
  avatar?: string;
  /** Their clock against the organizer's: { label: "Oslo", offset: 60 } reads one hour ahead. */
  zone?: { label: string; offset: number };
}

export interface CalendarEvent {
  start: number;
  end: number;
  title: string;
  /** Pencilled in, not firm: dashed in the rows and ranked as a soft clash. */
  hold?: boolean;
}

export interface ScheduleDay {
  id: string;
  /** "Thu, Mar 11". */
  label: string;
}

export interface ScheduleRequest {
  /** How long, in minutes. */
  minutes: number;
  /** Ids of the guests; the organizer comes along without being listed. */
  guests: string[];
  /** Which days to look at, plus the words for their chip: { label: "Thu or Fri", note: "Mar 11 to 12", list }. */
  days: { label: string; note?: string; list: ScheduleDay[] };
  /** The part of the day: { label: "Afternoons", from: 780, to: 1080 }. */
  hours: { label: string; from: number; to: number };
}

export interface SlotClash {
  /** Whose calendar it is on. */
  who: string;
  event: string;
  hold?: boolean;
}

export interface SlotOption {
  id: string;
  day: ScheduleDay;
  start: number;
  end: number;
  /** One short line on why it ranks where it does. */
  why: string;
  clashes: SlotClash[];
  /** Everyone's events that day (organizer included, under their id), for the availability rows. */
  calendars: Record<string, CalendarEvent[]>;
}

export interface InvitePayload {
  title: string;
  slot: SlotOption;
  organizer: SchedulerPerson;
  guests: SchedulerPerson[];
  videoLink: string;
  note: string;
}

/** "2:30 PM", "2:30" when `bare` (the period is written once at the end of a range). */
export function clock(min: number, bare = false): string {
  const m = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return bare ? `${h12}:${mm}` : `${h12}:${mm} ${h < 12 ? "AM" : "PM"}`;
}

/** "2:30–3:15 PM", "11:30 AM–12:15 PM". */
export function clockRange(start: number, end: number): string {
  const pm = (m: number) => ((m % 1440) + 1440) % 1440 >= 720;
  return pm(start) === pm(end) ? `${clock(start, true)}\u2013${clock(end)}` : `${clock(start)}\u2013${clock(end)}`;
}

/** "1 PM", "1:30 PM": a short label for axis ticks and windows. */
export function hourLabel(min: number): string {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

/** "45 min", "1 hour", "2 hours", "1 h 30 min". */
export function durationLabel(min: number): string {
  if (min < 60) return `${min} min`;
  if (min % 60 === 0) return min === 60 ? "1 hour" : `${min / 60} hours`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

export const firstName = (p: Pick<SchedulerPerson, "name">) => p.name.split(/\s+/)[0] ?? p.name;

/** "Kofi", "Kofi and Ingrid", "Kofi, Ingrid and Wen". */
export function nameList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/* ── Sample calendars: a design interview between Lisbon, Oslo and Johannesburg ── */

export const SAMPLE_ORGANIZER: SchedulerPerson = { id: "me", name: "Rosa Delgado" };

export const SAMPLE_DIRECTORY: SchedulerPerson[] = [
  { id: "kofi", name: "Kofi Mensah", zone: { label: "Johannesburg", offset: 120 } },
  { id: "ingrid", name: "Ingrid Solberg", zone: { label: "Oslo", offset: 60 } },
  { id: "wen", name: "Wen Zhou" },
  { id: "tariq", name: "Tariq Aziz", zone: { label: "Oslo", offset: 60 } },
];

const WEEK: ScheduleDay[] = [
  { id: "2027-03-08", label: "Mon, Mar 8" },
  { id: "2027-03-09", label: "Tue, Mar 9" },
  { id: "2027-03-10", label: "Wed, Mar 10" },
  { id: "2027-03-11", label: "Thu, Mar 11" },
  { id: "2027-03-12", label: "Fri, Mar 12" },
];

/** Busy blocks by day, then by person id. Days or people missing here are free. */
export const SAMPLE_CALENDARS: Record<string, Record<string, CalendarEvent[]>> = {
  "2027-03-10": {
    me: [{ start: 600, end: 690, title: "Quarterly planning" }, { start: 840, end: 900, title: "Vendor call" }],
    kofi: [{ start: 960, end: 1440, title: "After his working hours" }],
    ingrid: [{ start: 780, end: 840, title: "Lunch and learn" }],
    wen: [{ start: 720, end: 780, title: "Gym", hold: true }],
  },
  "2027-03-11": {
    me: [{ start: 780, end: 825, title: "Lunch" }, { start: 930, end: 975, title: "Roadmap review" }],
    kofi: [{ start: 810, end: 840, title: "Team standup" }, { start: 960, end: 1440, title: "After his working hours" }],
    ingrid: [{ start: 840, end: 870, title: "Dentist", hold: true }, { start: 990, end: 1050, title: "Team retro" }],
    wen: [{ start: 900, end: 960, title: "Customer call" }],
  },
  "2027-03-12": {
    me: [{ start: 870, end: 930, title: "Hiring sync" }],
    kofi: [{ start: 780, end: 810, title: "Lunch" }, { start: 960, end: 1440, title: "After his working hours" }],
    ingrid: [{ start: 780, end: 810, title: "Workshop prep", hold: true }, { start: 1020, end: 1080, title: "School pickup" }],
    tariq: [{ start: 600, end: 1080, title: "Out of office" }],
  },
};

export const SAMPLE_QUERY = "45 min with Kofi and Ingrid on Thursday or Friday afternoon";
export const SAMPLE_VIDEO_LINK = "call.example.com/rosa/k7d-2mq";

const DAY_WORDS: [RegExp, number][] = [
  [/\bmon(day)?s?\b/, 0],
  [/\btue(s|sday)?s?\b/, 1],
  [/\bwed(nesday)?s?\b/, 2],
  [/\bthu(rs|rsday)?s?\b/, 3],
  [/\bfri(day)?s?\b/, 4],
];
const WINDOWS: [RegExp, ScheduleRequest["hours"]][] = [
  [/\bmornings?\b/, { label: "Mornings", from: 540, to: 720 }],
  [/\b(afternoons?|after lunch)\b/, { label: "Afternoons", from: 780, to: 1080 }],
  [/\b(evenings?|late)\b/, { label: "Late day", from: 960, to: 1140 }],
];

/**
 * The reference parser: a duration ("45 min", "1 hour", "half an hour"), first names from the directory, weekdays of
 * the sample week ("Thursday or Friday", "midweek", "this week") and a part of the day. With nobody to invite it
 * throws an Error whose message says so. Swap it for a model call with structured output.
 */
export function readSampleRequest(query: string, directory: readonly SchedulerPerson[] = SAMPLE_DIRECTORY): ScheduleRequest {
  const q = query.toLowerCase();
  const guests = directory.filter((p) => new RegExp(`\\b${firstName(p).toLowerCase()}\\b`).test(q)).map((p) => p.id);
  if (guests.length === 0) throw new Error("Name at least one person to invite, like “with Kofi”.");
  let minutes = 30;
  const num = q.match(/(\d+(?:\.\d+)?)\s*(min(?:ute)?s?|m\b|h(?:ou)?rs?|h\b)/);
  if (num) minutes = Math.round(Number(num[1]) * (num[2]!.startsWith("h") ? 60 : 1));
  else if (/\bhalf an hour\b/.test(q)) minutes = 30;
  else if (/\b(an|one) hour\b/.test(q)) minutes = 60;
  minutes = Math.min(240, Math.max(15, Math.round(minutes / 15) * 15));
  let idx = DAY_WORDS.filter(([re]) => re.test(q)).map(([, i]) => i);
  if (idx.length === 0) idx = /\bmidweek\b/.test(q) ? [1, 2, 3] : [0, 1, 2, 3, 4];
  const days = idx.map((i) => WEEK[i]!).filter(Boolean);
  const first = days[0]!;
  const last = days[days.length - 1]!;
  const short = (d: ScheduleDay) => d.label.split(",")[0]!;
  const span =
    days.length === WEEK.length
      ? { label: "This week", note: "Mar 8 to 12", list: days }
      : days.length === 1
        ? { label: short(first), note: first.label.split(", ")[1], list: days }
        : { label: days.length === 2 ? `${short(first)} or ${short(last)}` : `${short(first)} to ${short(last)}`, note: `Mar ${first.id.slice(-2).replace(/^0/, "")} to ${last.id.slice(-2).replace(/^0/, "")}`, list: days };
  const hours = WINDOWS.find(([re]) => re.test(q))?.[1] ?? { label: "Working hours", from: 540, to: 1080 };
  return { minutes, guests, days: span, hours };
}

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;

/**
 * The reference slot finder over the sample calendars: every 15 minutes inside the window, skipping any time someone
 * is firmly busy, ranking times with no conflict first, then fewer tentative minutes, then earlier. Alternatives start
 * at least 30 minutes apart. Returns up to three.
 */
export function rankSampleTimes(
  request: ScheduleRequest,
  { calendars = SAMPLE_CALENDARS, organizerId = SAMPLE_ORGANIZER.id, directory = SAMPLE_DIRECTORY }: { calendars?: Record<string, Record<string, CalendarEvent[]>>; organizerId?: string; directory?: readonly SchedulerPerson[] } = {},
): SlotOption[] {
  const who = [organizerId, ...request.guests];
  const name = (id: string) => (id === organizerId ? "your" : `${firstName(directory.find((p) => p.id === id) ?? { name: id })}’s`);
  const candidates: { slot: SlotOption; soft: number; order: number }[] = [];
  request.days.list.forEach((day, d) => {
    const cal = calendars[day.id] ?? {};
    const busy = Object.fromEntries(who.map((id) => [id, cal[id] ?? []]));
    for (let t = request.hours.from; t + request.minutes <= request.hours.to; t += 15) {
      const slot = { start: t, end: t + request.minutes };
      const clashes: SlotClash[] = [];
      let hard = false;
      let soft = 0;
      for (const id of who)
        for (const b of busy[id]!) {
          if (!overlaps(slot, b)) continue;
          if (!b.hold) hard = true;
          else {
            soft += Math.min(b.end, slot.end) - Math.max(b.start, slot.start);
            clashes.push({ who: id, event: b.title, hold: true });
          }
        }
      if (hard) continue;
      const first = clashes[0];
      const why = first ? `Overlaps ${name(first.who)} ${first.event.toLowerCase()} hold (tentative)` : who.length > 2 ? "Everyone is free" : "You are both free";
      candidates.push({ slot: { id: `${day.id}-${t}`, day, ...slot, why, clashes, calendars: busy }, soft, order: d * 1440 + t });
    }
  });
  candidates.sort((a, b) => Math.sign(a.slot.clashes.length) - Math.sign(b.slot.clashes.length) || a.soft - b.soft || a.order - b.order);
  const picked: SlotOption[] = [];
  for (const { slot } of candidates) {
    if (picked.some((p) => p.day.id === slot.day.id && Math.abs(p.start - slot.start) < 30)) continue;
    picked.push(slot);
    if (picked.length === 3) break;
  }
  return picked;
}
