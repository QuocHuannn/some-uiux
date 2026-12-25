/** @registry part-of="template-charity" */
/* The charity as data: what one unit costs, where the money goes, when the van runs and who is needed on it. Replace CHARITY with yours. */
import type { Fabric } from "./washing-line";

/** All money is in minor units (cents). */
export interface Charity {
  name: string;
  /** One line under the name in the footer. */
  what: string;
  headline: string;
  lead: string;
  timeZone: string;
  locale: string;
  currency: string;
  contact: { name: string; phone: string; phoneHref: string; phoneCountry: string; email: string };
  /** Registration, as it must be printed. */
  registered: string;
  /** What the charity counts in, and what one of them costs. The costs must add up to it. */
  unit: { one: string; many: string; costs: { what: string; amount: number }[] };
  fabrics: readonly Fabric[];
  gift: {
    once: { amount: number; does: string }[];
    monthly: { amount: number; does: string }[];
    min: number;
    max: number;
    /** What the card company keeps. */
    fee: { rate: number; fixed: number };
    /** A tax receipt needs an address; from this amount. */
    receipt: { from: number; label: string; hint: string };
    /** Shown under the card, for a demo that needs numbers to try. */
    cardHint?: string;
  };
  /** Last year, to check us by. */
  year: { title: string; units: number; served: string; income: { from: string; amount: number }[]; note: string };
  /** Where somebody who needs it finds you. */
  help: { title: string; text: string; stops: Stop[] };
  shifts: {
    title: string;
    lead: string;
    /** Units one shift gets through, with everybody on it. */
    units: number;
    /** Sign-up closes this many minutes before the start. */
    closes: number;
    roles: Role[];
    bring: string;
  };
}

export interface Stop {
  /** 0 is Sunday. */
  weekday: number;
  from: string;
  to: string;
  place: string;
}

export interface Role {
  id: string;
  name: string;
  /** What they do, in a sentence. */
  line: string;
  /** Something that has to be true, asked as a checkbox. */
  needs?: string;
}

export interface Shift {
  id: string;
  /** ISO day and wall clock where the charity is. */
  day: string;
  start: string;
  end: string;
  place: string;
  /** By role. */
  places: Record<string, { total: number; taken: number }>;
}

export interface Gift {
  /** What the giver chose. */
  amount: number;
  /** What the card is charged: more than `amount` when they cover the fee. */
  charge: number;
  often: "once" | "monthly";
  name: string;
  email: string;
  /** Set when they want a tax receipt. */
  address?: string;
}

export interface Monthly {
  amount: number;
  charge: number;
  /** Day of the month it was started on. Shorter months use their last day. */
  dayOfMonth: number;
  last4: string;
  reference: string;
  name: string;
  /** ISO day of the next charge; for a failed one, of the next try. */
  next: string;
  /** Set when the last charge was refused. */
  failed?: { on: string; why: string };
  /** ISO day it was stopped on. */
  stopped?: string;
}

export interface Signup {
  shift: Shift;
  role: string;
  people: number;
  name: string;
  phone: string;
}

export const FABRICS: readonly Fabric[] = [
  { kind: "shirt", main: "#fffdf6", trim: "#9fb6ff" },
  { kind: "trousers", main: "#2a2f55", trim: "#f6c945" },
  { kind: "towel", main: "#ff6b4a", trim: "#ffe3d4" },
  { kind: "tee", main: "#f6c945", trim: "#e4552f" },
  { kind: "socks", main: "#ff9ec0", trim: "#fffdf6" },
  { kind: "jumper", main: "#2fa56f", trim: "#d9f5d0" },
  { kind: "pillowcase", main: "#fffdf6", trim: "#ff9ec0" },
  { kind: "dress", main: "#e23f5d", trim: "#ffd0d6" },
  { kind: "pyjamas", main: "#b9ecd6", trim: "#2fa56f" },
  { kind: "babygrow", main: "#ffd98a", trim: "#e4552f" },
  { kind: "apron", main: "#7d5bd0", trim: "#e2d7ff" },
  { kind: "shorts", main: "#ff8a3c", trim: "#fffdf6" },
  { kind: "tee", main: "#fffdf6", trim: "#e23f5d" },
  { kind: "towel", main: "#8fd3f5", trim: "#fffdf6" },
];

export const CHARITY: Charity = {
  name: "Monday Line",
  what: "A van with four washing machines in it, for homes that have none. Cobequid Harbour, Nova Scotia.",
  headline: "$3.40 washes one load of somebody’s laundry.",
  lead: "We drive four washing machines around Cobequid Harbour, three days a week. People bring a bag and take it home clean and folded. It costs them nothing.",
  timeZone: "America/Halifax",
  locale: "en-CA",
  currency: "CAD",
  contact: { name: "Nadia", phone: "902 555 0163", phoneHref: "tel:+19025550163", phoneCountry: "CA", email: "nadia@mondayline.example" },
  registered: "Registered charity 00000 5550 RR0001",
  unit: {
    one: "load",
    many: "loads",
    costs: [
      { what: "Water, power and soap", amount: 118 },
      { what: "The van: insurance, repairs, tyres", amount: 96 },
      { what: "Diesel", amount: 71 },
      { what: "Nadia’s wages, ten hours a month", amount: 55 },
    ],
  },
  fabrics: FABRICS,
  gift: {
    once: [
      { amount: 400, does: "A school uniform by Monday" },
      { amount: 1800, does: "One family’s week" },
      { amount: 5000, does: "A whole shift at one stop" },
      { amount: 10000, does: "The van, out for a whole day" },
    ],
    monthly: [
      { amount: 400, does: "Somebody’s work clothes" },
      { amount: 1100, does: "One person’s month" },
      { amount: 1800, does: "A family, one week in four" },
      { amount: 7200, does: "A family, every week" },
    ],
    min: 200,
    max: 500000,
    fee: { rate: 0.022, fixed: 30 },
    receipt: { from: 2000, label: "Send me a tax receipt", hint: "It has to carry your address." },
    cardHint: "This is a demo, and no card is charged. 4242 4242 4242 4242 works; 4000 0000 0000 0002 is refused.",
  },
  year: {
    title: "Last year on the line",
    units: 4212,
    served: "61 homes, 3 shelters and one volunteer fire brigade",
    income: [
      { from: "31 people who give monthly", amount: 590000 },
      { from: "The town and St. Brendan’s hall", amount: 500000 },
      { from: "Gifts given once", amount: 342080 },
    ],
    note: "It came out even, which is luck. The full accounts are on paper in the van, and Nadia will email them to anyone.",
  },
  help: {
    title: "Need a wash?",
    text: "Turn up with a bag. Nobody asks why, and there’s no form. A load takes about seventy minutes; we fold it, or you can.",
    stops: [
      { weekday: 1, from: "09:00", to: "16:00", place: "Behind St. Brendan’s hall" },
      { weekday: 3, from: "12:00", to: "19:00", place: "Harbour Street, by the bus shelter" },
      { weekday: 6, from: "09:00", to: "14:30", place: "Lawlor Road ball field" },
    ],
  },
  shifts: {
    title: "Give half a day",
    lead: "Six of us make a shift, and a shift gets through 14 loads. You need no experience. You do need to be able to fold a fitted sheet, or be willing to learn.",
    units: 14,
    closes: 120,
    roles: [
      { id: "drive", name: "Driving", line: "Bring the van, park it level, plug it in.", needs: "I’m over 21 and have a full licence" },
      { id: "wash", name: "Washing", line: "Load, unload, write names on bags." },
      { id: "fold", name: "Folding", line: "Fold, chat, hand over. You can sit down." },
    ],
    bring: "Wear shoes that can get wet. There’s tea in the van.",
  },
};

/** A made-up rota: three weeks of shifts from `today`, steady for the same day. */
export function demoShifts(c: Charity, today: string): Shift[] {
  const out: Shift[] = [];
  for (let i = 0; i < 21; i++) {
    const at = new Date(`${today}T12:00:00Z`);
    at.setUTCDate(at.getUTCDate() + i);
    const day = at.toISOString().slice(0, 10);
    const stop = c.help.stops.find((s) => s.weekday === at.getUTCDay());
    if (!stop) continue;
    const n = Math.floor(at.getTime() / 86400000);
    // Half an hour to set up, half an hour to pack; two crews meet in the middle, and overlap for half an hour on Saturdays.
    const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    const at24 = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const [from, to] = [min(stop.from) - 30, min(stop.to) + 30];
    const middle = Math.round((from + to) / 60) * 30;
    const halves: [string, string][] = [
      [at24(from), at24(middle)],
      [at24(stop.weekday === 6 ? middle - 30 : middle), at24(to)],
    ];
    halves.forEach(([start, end], k) => {
      const m = (Math.imul(n * 2 + k + 5, 2654435761) >>> 14) & 0xfff;
      const near = i < 5 ? 2 : i < 11 ? 1 : 0;
      const places = Object.fromEntries(
        c.shifts.roles.map((r, x) => {
          const total = x === 0 ? 1 : x === 1 ? 2 : 3;
          return [r.id, { total, taken: Math.min(total, Math.max(0, ((m >> (x * 3)) % (total + 1)) + (near === 2 && x > 0 ? 1 : 0) - (near === 0 && x > 0 ? 1 : 0))) }];
        }),
      );
      out.push({ id: `${day}-${start}`, day, start, end, place: stop.place, places });
    });
  }
  return out;
}
