/** @registry part-of="template-museum" */
/* Everything the page says, and the shapes it is said in. Money is in minor units; days are ISO strings on the museum's own calendar. */
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import type { HolidayHours } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import { addDays, slotsOn, weekdayOf } from "./museum-utils";

export interface TicketType {
  id: string;
  name: string;
  /** Who it is for, in a few words. */
  note: string;
  price: number;
  /** Needs a grown-up in the party. */
  child?: boolean;
  /** Uses the places kept for members first, and asks for a membership number. */
  member?: boolean;
  /** What to show at the door. */
  bring?: string;
}

export interface Event {
  id: string;
  title: string;
  line: string;
  /** Where in the building. */
  room: string;
  time: string;
  minutes: number;
  /** 0 Sunday to 6 Saturday. */
  weekdays: number[];
  /** Only the first, second... of that weekday in a month. */
  nth?: number[];
}

export interface Exhibition {
  title: string;
  line: string;
  room: string;
  /** ISO days, or "MM-DD" for one that comes back every year. */
  from: string;
  to: string;
}

export interface LockObject {
  /** Which working drawing it gets: `pins`, `letters` or `wards` in mechanisms.tsx. */
  kind: "pins" | "letters" | "wards";
  title: string;
  made: string;
  text: string;
  /** Size, material and number, as on the label. */
  label: string;
  room: string;
  /** The word that opens a letter lock. */
  word?: string;
}

export interface Museum {
  name: string;
  what: string;
  headline: string;
  lead: string;
  timeZone: string;
  locale: string;
  currency: string;
  hours: readonly WeeklyHoursRange[];
  holidays: readonly HolidayHours[];
  entry: {
    /** Minutes in which one ticket time lets people in. */
    every: number;
    /** No way in this many minutes before the doors shut. */
    last: number;
    /** Days ahead that can be booked, today included. */
    ahead: number;
    /** Most people in one booking. */
    party: number;
    /** Usual length of a visit, in minutes. */
    stay: number;
  };
  tickets: readonly TicketType[];
  /** The nth weekday of a month on which nobody pays. */
  free?: { weekday: number; nth: number; why: string };
  events: readonly Event[];
  exhibitions: readonly Exhibition[];
  objects: readonly LockObject[];
  objectsLead: string;
  visit: { address: string; ways: { how: string; text: string }[]; good: { q: string; a: string }[] };
  contact: { phone: string; phoneHref: string; email: string };
  /** The small print at the card field. */
  cardHint: string;
}

export interface Slot {
  time: string;
  total: number;
  /** Places anybody can take. */
  left: number;
  /** Places kept for members on top of `left`. */
  held: number;
}
export interface DayPlaces {
  day: string;
  slots: Slot[];
}
/** How many of each ticket, by id. */
export type Party = Record<string, number>;

export interface Visit {
  day: string;
  time: string;
  party: Party;
  name: string;
  email: string;
  memberNumber?: string;
  paid: number;
  reference: string;
  cancelled?: { refunded: number };
}

/** The bank holidays of a few years, so the demo never runs out of Christmases. */
const CLOSED: HolidayHours[] = [2026, 2027, 2028, 2029, 2030].flatMap((y) => [
  { from: `${y}-01-01`, name: "New Year’s Day" },
  { from: `${y}-12-24`, name: "Christmas Eve", hours: [{ start: "10:00", end: "14:00" }] },
  { from: `${y}-12-25`, to: `${y}-12-26`, name: "Christmas" },
  { from: `${y}-12-31`, name: "New Year’s Eve", hours: [{ start: "10:00", end: "15:00" }] },
]);

export const MUSEUM: Museum = {
  name: "Wardhouse",
  what: "The museum of locks and keys, in the old Pell & Daughters works. Sheffield.",
  headline: "Every day here has its own key.",
  lead: "A long key is a late night, a steel one is a free day, and a bare hook means we’re shut. Every tooth is a time to come in: the longer it is, the more room there is.",
  timeZone: "Europe/London",
  locale: "en-GB",
  currency: "GBP",
  hours: [
    { day: "tue", start: "10:00", end: "17:00" },
    { day: "wed", start: "10:00", end: "17:00" },
    { day: "thu", start: "10:00", end: "20:00" },
    { day: "fri", start: "10:00", end: "17:00" },
    { day: "sat", start: "10:00", end: "18:00" },
    { day: "sun", start: "11:00", end: "17:00" },
  ],
  holidays: CLOSED,
  entry: { every: 30, last: 60, ahead: 28, party: 8, stay: 90 },
  tickets: [
    { id: "adult", name: "Adult", note: "16 and over", price: 1150 },
    { id: "concession", name: "Concession", note: "Student, over 65, on benefits", price: 700, bring: "a card or letter for each concession" },
    { id: "child", name: "Under 16", note: "Free, with a grown-up", price: 0, child: true },
    { id: "member", name: "Member", note: "Free, any day", price: 0, member: true, bring: "your membership card" },
  ],
  free: { weekday: 0, nth: 1, why: "The first Sunday of the month is free for everybody." },
  events: [
    { id: "forge", title: "Cutting a key by hand", line: "Marguerite files a blank to fit a lock she has never seen. It takes her nineteen minutes.", room: "Workshop", time: "11:30", minutes: 40, weekdays: [2, 4, 6] },
    { id: "handle", title: "Please touch", line: "Forty locks on a table and somebody to ask. Bring the one from your shed.", room: "Bench room", time: "14:00", minutes: 90, weekdays: [3, 6, 0] },
    { id: "pick", title: "Pick your first lock", line: "One pin, then two, then five. Picks lent, sense of triumph kept.", room: "Bench room", time: "17:30", minutes: 75, weekdays: [4] },
    { id: "small", title: "Small hands", line: "A treasure chest with six locks, for under-eights and whoever brought them.", room: "Yard", time: "11:15", minutes: 45, weekdays: [6, 0] },
    { id: "tour", title: "The works, before it was a museum", line: "Round the building with Desmond, who swept it for thirty-one years.", room: "Meet at the time clock", time: "13:00", minutes: 50, weekdays: [5, 0] },
  ],
  exhibitions: [
    { title: "Locked out", line: "Ninety things people used instead of the key, each with the story of the evening.", room: "First floor", from: "10-17", to: "04-12" },
    { title: "The honest thief", line: "The locksmiths who offered a prize to anybody who could open their lock, and the people who tried.", room: "First floor", from: "05-02", to: "09-27" },
  ],
  objectsLead: "We sawed these in half, or drew them as if we had. Open them yourself.",
  objects: [
    {
      kind: "pins",
      title: "Salesman’s half lock",
      made: "Pell & Daughters, 1934",
      text: "A front-door lock with one side cut away, carried in a coat pocket from shop to shop. Each pin is in two pieces. The right key lifts all five breaks to the same line, and then the barrel turns.",
      label: "Brass, steel springs. 62 mm. WH 1934.7",
      room: "Room 2, by the window",
    },
    {
      kind: "letters",
      title: "Letter lock for a tea caddy",
      made: "Maker unknown, about 1790",
      text: "No key at all, only a word. Behind each ring is a notch; when the four notches line up, the rod slides out. The owner scratched a hint under the handle: what the kettle does.",
      label: "Iron and brass. 48 mm. WH 1961.112",
      room: "Room 1, first case",
      word: "SING",
    },
    {
      kind: "wards",
      title: "Vestry chest lock",
      made: "Derbyshire, about 1610",
      text: "The curved fins are wards: they stand in the way of any key without a slot in the same place. Of the three keys that came in the chest, one works. Nobody knows what the others were for.",
      label: "Wrought iron. 310 mm. WH 1958.3",
      room: "Room 1, on the floor",
    },
  ],
  visit: {
    address: "Pell Works, 40 Scoria Street, Sheffield",
    ways: [
      { how: "Tram", text: "Shalesmoor, then six minutes on foot along the river side." },
      { how: "Bike", text: "Stands in the yard. We do lend locks." },
      { how: "Car", text: "Two spaces for blue badges at the gate. Nothing else within ten minutes." },
    ],
    good: [
      { q: "Steps and lifts", a: "One lift, to every floor. The threshold at the yard gate is 4 cm; ring and we put the ramp down." },
      { q: "Quiet hour", a: "Wednesdays from 10:00. No demonstrations, and the time clock is stopped." },
      { q: "Carers", a: "Come in free. Book the person you’re with, and tell us at the door." },
      { q: "Tea", a: "The canteen shuts half an hour before we do. The parkin goes first." },
    ],
  },
  contact: { phone: "0114 496 0162", phoneHref: "tel:+441144960162", email: "door@wardhouse.example" },
  cardHint: "This is a demo, and no card is charged. 4242 4242 4242 4242 works; 4000 0000 0000 0002 is refused.",
};

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** A made-up ticket office: the same answer for the same day, busier at weekends, around midday and close to today. */
export function demoDays(m: Museum, from: string, to: string, total = 24, held = 4): DayPlaces[] {
  const out: DayPlaces[] = [];
  for (let day = from, i = 0; day <= to; day = addDays(day, 1), i++) {
    const weekend = weekdayOf(day) === 0 || weekdayOf(day) === 6;
    const slots = slotsOn(m, day).map((time, n, all) => {
      const middle = 1 - Math.abs(n / Math.max(1, all.length - 1) - 0.42) * 1.5;
      const busy = (weekend ? 0.68 : 0.3) + middle * 0.42 - i * 0.017 + (hash(day + time) - 0.5) * 0.62;
      return { time, total, left: Math.max(0, Math.min(total, Math.round(total * (1 - busy)))), held: busy > 0.85 ? Math.round(hash(`${time}${day}m`) * held) : held };
    });
    out.push({ day, slots });
  }
  return out;
}
