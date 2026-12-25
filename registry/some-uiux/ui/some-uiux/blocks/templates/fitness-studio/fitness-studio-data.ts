/** @registry part-of="template-fitness-studio" */
/* Everything on the wall, as data: the classes and their paper, the timetable, the passes, the rules, and a made-up front desk. */
import type { Weekday } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import { addDaysIso, chance, sessionsOn, type Session } from "./fitness-studio-utils";

export type Paper = "gold" | "salmon" | "sky" | "mint" | "lilac";
export type Picture = "kettlebell" | "glove" | "ring" | "mat" | "rope";

export interface ClassKind {
  id: string;
  name: string;
  paper: Paper;
  picture: Picture;
  /** One line under the name. */
  line: string;
  /** What it is like, for somebody who has never been. */
  text: string;
  bring: string;
  minutes: number;
  places: number;
}
export interface Slot {
  day: Weekday;
  /** "18:30" */
  time: string;
  kind: string;
  coach: string;
  /** When it differs from the kind's. */
  places?: number;
}
export interface PassKind {
  id: string;
  name: string;
  price: number;
  /** null: as many as you like. */
  classes: number | null;
  /** Days it is good for, the first one included. */
  days: number;
  line: string;
}
export interface Rules {
  /** Cancelling is free until this many hours before the start. */
  freeHours: number;
  /** The waiting list closes this many hours before. */
  listClosesHours: number;
}
export interface Closure {
  from: string;
  to: string;
  label: string;
}
export interface Studio {
  name: string;
  headline: string;
  intro: string;
  timeZone: string;
  locale: string;
  currency: string;
  /** 6:30 pm rather than 18:30. */
  hour12: boolean;
  address: string;
  /** How to find the door. */
  door: string;
  phone: string;
  phoneHref: string;
  kinds: ClassKind[];
  timetable: Slot[];
  /** Parts of the day, by when a class starts. `until` in minutes after midnight. */
  parts: { id: string; label: string; until: number }[];
  passes: PassKind[];
  rules: Rules;
  coaches: { name: string; text: string }[];
  closures?: Closure[];
  questions: { q: string; a: string }[];
}

/** How full one class is. Send counts only, never names. */
export interface Occupancy {
  id: string;
  taken: number;
  waiting: number;
}
export interface Pass {
  id: string;
  kind: string;
  name: string;
  /** Classes on it when it was bought, and left on it now. null: no count. */
  classes: number | null;
  left: number | null;
  /** First and last ISO day it is good for. */
  from: string;
  until: string;
}
export interface Spot {
  session: string;
  state: "in" | "waiting";
  /** Place on the waiting list. */
  place?: number;
  /** Which pass it went on, or will go on. */
  pass: string;
  /** Came off the waiting list since the last visit. */
  movedUp?: boolean;
}
export interface Member {
  name: string;
  email: string;
  passes: Pass[];
  spots: Spot[];
}
/** The studio's side. Every call may reject with an Error, whose message is shown. */
export interface StudioApi {
  week: (from: string, days: number) => Promise<Occupancy[]>;
  buy: (kind: PassKind, who: { name: string; email: string }, from: string) => Promise<Pass>;
  take: (session: Session, pass: Pass) => Promise<void>;
  /** Resolves to the place on the list. `moved` resolves when a place came free and is theirs. */
  wait: (session: Session, pass: Pass) => Promise<{ place: number; moved?: Promise<void> }>;
  /** `passedOn`: somebody on the pencil list takes the place that is given back. */
  cancel: (session: Session, spot: Spot, passedOn: boolean) => Promise<void>;
}

const t = (day: Weekday, time: string, kind: string, coach: string, places?: number): Slot => ({ day, time, kind, coach, places });

export const STUDIO: Studio = {
  name: "Upstairs",
  headline: "Every tab is a place. Tear one off.",
  intro: "Fourteen people at most, one flight of stairs, no mirrors. If the tab is on the paper, the place is yours.",
  timeZone: "America/Toronto",
  locale: "en-CA",
  currency: "CAD",
  hour12: true,
  address: "214B Lansgrove Avenue, Toronto",
  door: "The door is between the laundromat and the place that fixes phones. Push hard, it is not locked. Warm in winter, because of the dryers.",
  phone: "416 555 0148",
  phoneHref: "tel:+14165550148",
  kinds: [
    { id: "kettle", name: "Kettlebells", paper: "gold", picture: "kettlebell", line: "Heavy things, picked up properly", text: "Ten minutes of learning to hinge, thirty of swinging. You choose the weight, and Marisol will tell you when you chose wrong.", bring: "Flat shoes, or socks.", minutes: 45, places: 14 },
    { id: "box", name: "Boxing, nobody hit", paper: "salmon", picture: "glove", line: "Pads and bags, no sparring", text: "Three-minute rounds with a partner holding pads. Nobody hits a person, including by accident.", bring: "Gloves if you have them. Ours are clean but they are ours.", minutes: 50, places: 12 },
    { id: "slow", name: "Slow stretch", paper: "sky", picture: "mat", line: "An hour on the floor", text: "Long holds, blankets, very little talking. People fall asleep at the end and that is allowed.", bring: "Something warm to put on.", minutes: 60, places: 14 },
    { id: "floor", name: "Floor Pilates", paper: "mint", picture: "ring", line: "Small moves that shake", text: "No machines. A ring, a ball and your own legs, which will be plenty.", bring: "Grippy socks help.", minutes: 50, places: 14 },
    { id: "skip", name: "Skipping", paper: "lilac", picture: "rope", line: "Half an hour, very loud", text: "Rope, floor, music. We start with ten seconds on and twenty off, and most people trip for the first week.", bring: "Running shoes and water. The laundromat knows about the noise.", minutes: 30, places: 12 },
  ],
  timetable: [
    t("mon", "06:45", "kettle", "Marisol"), t("mon", "12:10", "skip", "Dev"), t("mon", "17:30", "floor", "Agnieszka"), t("mon", "18:45", "box", "Dev"), t("mon", "20:00", "slow", "Agnieszka"),
    t("tue", "07:00", "floor", "Agnieszka"), t("tue", "12:10", "slow", "Theo"), t("tue", "17:45", "skip", "Dev"), t("tue", "18:30", "kettle", "Marisol"), t("tue", "19:45", "floor", "Theo"),
    t("wed", "06:45", "box", "Dev"), t("wed", "10:30", "slow", "Theo"), t("wed", "17:30", "kettle", "Marisol"), t("wed", "18:30", "floor", "Agnieszka"), t("wed", "20:00", "slow", "Theo"),
    t("thu", "07:00", "kettle", "Marisol"), t("thu", "12:10", "floor", "Agnieszka"), t("thu", "17:45", "box", "Dev"), t("thu", "19:00", "skip", "Dev"), t("thu", "20:00", "slow", "Theo"),
    t("fri", "06:45", "skip", "Dev"), t("fri", "12:10", "kettle", "Marisol"), t("fri", "17:30", "slow", "Theo"), t("fri", "18:45", "kettle", "Marisol"),
    t("sat", "09:00", "kettle", "Marisol"), t("sat", "10:15", "floor", "Agnieszka"), t("sat", "11:30", "box", "Dev"), t("sat", "16:00", "slow", "Theo"),
    t("sun", "09:30", "slow", "Theo"), t("sun", "11:00", "floor", "Agnieszka"), t("sun", "17:00", "kettle", "Marisol"),
  ],
  parts: [
    { id: "early", label: "Before 9", until: 540 },
    { id: "day", label: "9 to 5", until: 1020 },
    { id: "eve", label: "5 to 7:30", until: 1170 },
    { id: "late", label: "Later", until: 1440 },
  ],
  passes: [
    { id: "one", name: "One class", price: 22, classes: 1, days: 30, line: "Good for a month." },
    { id: "five", name: "Five classes", price: 95, classes: 5, days: 70, line: "Good for ten weeks. $19 a class." },
    { id: "ten", name: "Ten classes", price: 165, classes: 10, days: 150, line: "Good for five months. $16.50 a class." },
    { id: "month", name: "A month of anything", price: 139, classes: null, days: 30, line: "Pays for itself from the seventh class." },
  ],
  rules: { freeHours: 12, listClosesHours: 2 },
  coaches: [
    { name: "Marisol Quispe", text: "Kettlebells. Was a mover for nine years and has opinions about lifting sofas." },
    { name: "Dev Bhatt", text: "Boxing and skipping. Counts out loud. Has never once been on time for coffee." },
    { name: "Agnieszka Wolny", text: "Floor Pilates. Physiotherapist on weekdays, so tell her about the knee." },
    { name: "Theo Lindqvist", text: "Slow stretch. The only person who may touch the thermostat." },
  ],
  questions: [
    { q: "I have never done any of this.", a: "Come to Slow stretch or Floor Pilates first, or just come to what fits. Every class starts from the beginning. Get here ten minutes early the first time." },
    { q: "What if I cannot come after all?", a: "Stick the tab back at least twelve hours before and the class goes back on your pass. Later than that it is used, unless somebody on the pencil list can still take it, and then you get it back too." },
    { q: "How does the pencil list work?", a: "Write your name under a full paper. If a tab comes back you are in, in order, and we email you. The list stops two hours before the start, so nobody is called off the couch, and it costs you nothing." },
    { q: "Is there a shower?", a: "One. It is fine. Lockers are open shelves and nobody has lost anything but a sock." },
    { q: "Can I get up the stairs?", a: "Seventeen steps, one rail, no elevator. If that is no good, ring us: Theo teaches Slow stretch in the community room on Lansgrove on Wednesdays." },
  ],
};

/** A second studio: six reformers in Lisbon, 24-hour clock, euros, stricter rules. */
export const REFORMER: Studio = {
  name: "Seis Camas",
  headline: "Six beds. Six tabs.",
  intro: "A reformer studio in an old pharmacy. Six places a class, which is why the tabs go fast and why you should put them back.",
  timeZone: "Europe/Lisbon",
  locale: "en-GB",
  currency: "EUR",
  hour12: false,
  address: "Travessa do Forno 11, Lisbon",
  door: "The green door with the mortar over it. Ring twice, because the first ring is always the neighbour’s.",
  phone: "+351 555 010 662",
  phoneHref: "tel:+351555010662",
  kinds: [
    { id: "base", name: "First bed", paper: "mint", picture: "ring", line: "For your first ten times", text: "How the carriage moves and how not to be moved by it. Slow, and quiet enough to ask things.", bring: "Socks with grips. We sell them, but bring them.", minutes: 50, places: 6 },
    { id: "flow", name: "Without stopping", paper: "sky", picture: "mat", line: "You know the springs already", text: "The same moves joined up, so there is no rest you did not take yourself.", bring: "Socks with grips, and water.", minutes: 50, places: 6 },
    { id: "back", name: "Backs", paper: "salmon", picture: "mat", line: "For people who sit", text: "Led by a physiotherapist. Tell us before the class if you have had an operation.", bring: "Any scans you want us to look at.", minutes: 45, places: 6 },
  ],
  timetable: [
    ...(["mon", "wed", "fri"] as const).flatMap((d) => [t(d, "07:30", "flow", "Leonor"), t(d, "09:00", "base", "Yara"), t(d, "13:00", "back", "Yara"), t(d, "18:00", "base", "Leonor"), t(d, "19:15", "flow", "Leonor")]),
    ...(["tue", "thu"] as const).flatMap((d) => [t(d, "08:00", "back", "Yara"), t(d, "13:00", "flow", "Leonor"), t(d, "18:30", "back", "Yara"), t(d, "19:30", "base", "Yara")]),
    t("sat", "09:30", "base", "Yara"), t("sat", "10:45", "flow", "Leonor"),
  ],
  parts: [
    { id: "early", label: "Before 9", until: 540 },
    { id: "day", label: "9 to 17", until: 1020 },
    { id: "eve", label: "After 17", until: 1440 },
  ],
  passes: [
    { id: "one", name: "One class", price: 28, classes: 1, days: 30, line: "Good for a month." },
    { id: "four", name: "Four classes", price: 96, classes: 4, days: 35, line: "Good for five weeks. €24 a class." },
    { id: "eight", name: "Eight classes", price: 176, classes: 8, days: 63, line: "Good for nine weeks. €22 a class." },
  ],
  rules: { freeHours: 24, listClosesHours: 3 },
  coaches: [
    { name: "Leonor Sampaio", text: "Danced until her knees disagreed. Teaches like she is counting for an orchestra." },
    { name: "Yara Teles", text: "Physiotherapist. Will ask about your chair at work." },
  ],
  questions: [
    { q: "Can I start with “Without stopping”?", a: "Not the first time. Come to First bed until the springs make sense, which is about four classes." },
    { q: "Why twenty-four hours?", a: "Because there are six beds. One empty one is a sixth of the room. If somebody on the list can still take yours, you get the class back." },
    { q: "Are you open on Sundays?", a: "No. The neighbours have been very patient with us." },
  ],
};

/* ── The made-up front desk ── */

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** How full a class is before anybody here touches it: evenings go first, and about one in four is full. */
export function demoOccupancy(x: Session, today: string): Occupancy {
  const luck = chance(x.id);
  const soon = x.day <= addDaysIso(today, 3);
  const evening = x.time >= "17:00" && x.time < "20:00";
  if (luck < (evening ? 0.36 : 0.1) && x.day > today) return { id: x.id, taken: x.places, waiting: Math.floor(luck * 100) % 4 };
  const share = (soon ? 0.45 : 0.15) + luck * (evening ? 0.45 : 0.35);
  return { id: x.id, taken: Math.min(x.places - 1, Math.floor(x.places * share)), waiting: 0 };
}

/**
 * A front desk that lives in the page, so the demo adds up: it remembers what you took, and the first person on a
 * waiting list gets in a few seconds later. Pass the member it starts with, so their places are counted.
 */
export function demoApi(s: Studio): StudioApi {
  const extra = new Map<string, number>();
  const queue = new Map<string, number>();
  const mine = new Set<string>();
  const add = (to: Map<string, number>, id: string, n: number) => to.set(id, (to.get(id) ?? 0) + n);
  let sold = 0;
  return {
    async week(from, days) {
      await wait(500);
      return Array.from({ length: days }, (_, i) => sessionsOn(s, addDaysIso(from, i)))
        .flat()
        .map((x) => {
          const o = demoOccupancy(x, from);
          return { ...o, taken: Math.max(0, Math.min(x.places, o.taken + (extra.get(x.id) ?? 0))), waiting: Math.max(0, o.waiting + (queue.get(x.id) ?? 0)) };
        });
    },
    async buy(kind, _who, from) {
      await wait(1100);
      sold += 1;
      return { id: `pass-${sold}`, kind: kind.id, name: kind.name, classes: kind.classes, left: kind.classes, from, until: addDaysIso(from, kind.days - 1) };
    },
    async take(x) {
      await wait(500);
      add(extra, x.id, 1);
    },
    async wait(x) {
      await wait(600);
      const ahead = (Math.floor(chance(x.id) * 100) % 4) + (queue.get(x.id) ?? 0);
      add(queue, x.id, 1);
      mine.add(x.id);
      // Somebody gives a place back and it is yours: one fewer waiting, and the class as full as before.
      const moved = async () => {
        await wait(6000);
        if (mine.delete(x.id)) add(queue, x.id, -1);
      };
      return { place: ahead + 1, moved: ahead === 0 ? moved() : undefined };
    },
    async cancel(x, spot, passedOn) {
      await wait(700);
      mine.delete(x.id);
      // With somebody waiting the place changes hands, so the class stays full and the list gets shorter.
      if (spot.state === "waiting" || passedOn) add(queue, x.id, -1);
      else add(extra, x.id, -1);
    },
  };
}

/** A regular with a half-used pass: one class soon enough that cancelling is late, one far enough, and a name on a full paper. */
export function demoMember(s: Studio, from: { day: string; at: number }, name = "Ottoline Reyes"): Member {
  const all = Array.from({ length: 7 }, (_, i) => sessionsOn(s, addDaysIso(from.day, i))).flat().filter((x) => x.starts > from.at + 1800000);
  const occ = new Map(all.map((x) => [x.id, demoOccupancy(x, from.day)]));
  const open = all.filter((x) => (occ.get(x.id)?.taken ?? 0) < x.places);
  const late = open.find((x) => x.starts - from.at < s.rules.freeHours * 3600000);
  const early = open.find((x) => x.starts - from.at > (s.rules.freeHours + 20) * 3600000 && x.id !== late?.id);
  const full = all.find((x) => occ.get(x.id)?.taken === x.places && x.starts - from.at > (s.rules.listClosesHours + 1) * 3600000);
  const kind = s.passes[1] ?? s.passes[0]!;
  const classes = kind.classes ?? 5;
  const pass: Pass = { id: "pass-mine", kind: kind.id, name: kind.name, classes, left: Math.max(1, classes - 3), from: addDaysIso(from.day, -20), until: addDaysIso(from.day, kind.days - 21) };
  return {
    name,
    email: "ottoline@post.example",
    passes: [pass],
    spots: [...[late, early].flatMap((x) => (x ? [{ session: x.id, state: "in" as const, pass: pass.id }] : [])), ...(full ? [{ session: full.id, state: "waiting" as const, place: (occ.get(full.id)?.waiting ?? 0) + 1, pass: pass.id }] : [])],
  };
}
