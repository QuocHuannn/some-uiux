/** @registry part-of="template-parcel-tracking" */
/* The courier, its types and a demo depot that remembers what you ask of it. A made-up company; replace COURIER with yours and the demo with your API. */
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { addDays, checkDigit, clockIn, customsSum, deliveryDays, fits, instructionText, locked, readyAt } from "./parcel-tracking-utils";

/** The rooms of the drawing, left to right. */
export type Place = "customs" | "depot" | "van" | "point" | "neighbour" | "door";
export type ParcelSize = "small" | "medium" | "large";

export interface PickupPoint {
  id: string;
  name: string;
  /** Street and town. */
  line: string;
  /** From the person's door, as text: "1.2 km away". */
  away: string;
  /** Opening hours by weekday, 0 is Sunday. A missing day is closed. */
  hours: Partial<Record<number, [string, string]>>;
  /** The largest parcel it has room for. */
  max: ParcelSize;
  /** It is the depot itself, so a parcel on the shelf there can be handed over without a van. */
  depot?: boolean;
  note?: string;
}

export interface Courier {
  name: string;
  /** One line about the company, for the footer. */
  what: string;
  headline: string;
  lead: string;
  timeZone: string;
  locale: string;
  currency: string;
  /** The letters in front of every tracking number. */
  prefix: string;
  phone: { label: string; href: string; hours: string; note?: string };
  /** What is on the label next to the address, asked for before anything can be changed. */
  door: { label: string; length: number; hint: string };
  van: {
    /** Minutes from one door to the next, on average. */
    perStop: number;
    /** With fewer doors than this ahead of yours, the driver can no longer be told anything. */
    lock: number;
  };
  /** `hours` is when the vans leave and when they are back, as "08:00". */
  delivery: { weekdays: number[]; hours: [string, string]; closed: { day: string; why: string }[] };
  /** Days a parcel waits at a collection point. */
  keeps: number;
  points: PickupPoint[];
  /** Rates in hundredths of a percent, amounts in minor units. */
  customs: { taxName: string; taxRate: number; dutyRate: number; dutyFrom: number; fee: number };
  /** Working days a search takes, and who does it. */
  search: { days: number; name: string };
  answers: { q: string; a: string }[];
  /** Numbers, a code and a note about test cards, offered on the page. Leave it out of a real one. */
  demo?: { numbers?: { label: string; number: string }[]; code?: string; card?: string };
  /** The van's colour and what goes with it, per theme. */
  livery?: { light: Record<`--${string}`, string>; dark: Record<`--${string}`, string> };
}

export type Instruction = { kind: "door" } | { kind: "day"; day: string } | { kind: "neighbour"; name: string; line: string } | { kind: "point"; point: string };

export interface ParcelEvent {
  /** An instant, ISO. */
  at: string;
  place: Place;
  text: string;
}

export interface Parcel {
  number: string;
  from: string;
  size: ParcelSize;
  /** `code` is the end of the postal code. Leave it out in a real answer and check it on your server with onVerify. */
  to: { name: string; house: string; line: string; town: string; code?: string };
  /** Where it is now. */
  place: Place;
  /** The day it is meant to arrive. */
  day: string;
  /** What was last asked for. */
  plan: Instruction;
  van?: { no: number; driver: string; stops: number; done: number; yours: number };
  /** Newest first. */
  events: ParcelEvent[];
  /** Somebody has to sign, so it cannot go to a neighbour. */
  signature?: boolean;
  missed?: { at: string; driver: string; note: string };
  customs?: { since: string; from: string; what: string; goods: number; postage: number };
  /** At a collection point: the code to show, and the last day. */
  collect?: { point: string; code: string; until: string };
  handed?: { at: string; to: string; note: string };
  search?: { ref: string; answerBy: string };
  /** The last day before it goes back to the sender. */
  until: string;
}

export interface MissingReport {
  what: "gone" | "damaged" | "wrong";
  looked: boolean;
  phone: string;
  note: string;
}

/** The demo's clock starts here: a Tuesday, eight minutes to twelve in Donegal. */
export const DEMO_NOW = "2027-03-09T11:52:00Z";

const withCheck = (prefix: string, digits: string) => `${prefix}${digits}${checkDigit(digits)}`;

/** Parcels the demo knows, by what they show. */
export function demoNumbers(c: Pick<Courier, "prefix">) {
  return {
    van: withCheck(c.prefix, "44172086"),
    missed: withCheck(c.prefix, "44168830"),
    customs: withCheck(c.prefix, "44159217"),
    delivered: withCheck(c.prefix, "44170355"),
    collect: withCheck(c.prefix, "44161174"),
    /** Announced by the sender, never scanned. */
    unseen: withCheck(c.prefix, "44180021"),
  };
}

const KNOWN = demoNumbers({ prefix: "FV" });

export const COURIER: Courier = {
  name: "Fourteen Vans",
  what: "Parcels for the whole of north-west Donegal, islands on Tuesdays and Fridays.",
  headline: "One of these boxes is yours.",
  lead: "Put in the number from your text or your card. We’ll show you which van it’s in, how many doors come before yours, and what you can still change.",
  timeZone: "Europe/Dublin",
  locale: "en-IE",
  currency: "EUR",
  prefix: "FV",
  phone: { label: "074 555 0114", href: "tel:+353745550114", hours: "Monday to Saturday, 7:30 to 18:30", note: "You get a person, usually one with a sandwich." },
  door: { label: "Last three characters of your Eircode", length: 3, hint: "It’s on the label, after your address." },
  van: { perStop: 6, lock: 3 },
  delivery: { weekdays: [1, 2, 3, 4, 5, 6], hours: ["08:00", "18:00"], closed: [{ day: "2027-03-17", why: "St Patrick’s Day" }] },
  keeps: 7,
  points: [
    { id: "gallagher", name: "Gallagher’s Hardware", line: "Main Street, Portnaglass", away: "1.2 km from you", hours: { 1: ["09:00", "18:00"], 2: ["09:00", "18:00"], 3: ["09:00", "18:00"], 4: ["09:00", "18:00"], 5: ["09:00", "20:00"], 6: ["09:00", "17:00"] }, max: "large" },
    { id: "slip", name: "The Slip Café", line: "The Pier, Portnaglass", away: "1.9 km from you", hours: { 0: ["10:00", "16:00"], 2: ["08:30", "16:30"], 3: ["08:30", "16:30"], 4: ["08:30", "16:30"], 5: ["08:30", "16:30"], 6: ["08:30", "17:00"] }, max: "small", note: "Small parcels only: they go behind the cake counter." },
    { id: "depot", name: "Our depot", line: "Unit 6, Ballyraine Road", away: "23 km from you", hours: { 1: ["07:30", "18:30"], 2: ["07:30", "18:30"], 3: ["07:30", "18:30"], 4: ["07:30", "18:30"], 5: ["07:30", "18:30"], 6: ["07:30", "13:00"] }, max: "large", depot: true },
  ],
  customs: { taxName: "VAT", taxRate: 2300, dutyRate: 470, dutyFrom: 15000, fee: 650 },
  search: { days: 3, name: "Assumpta" },
  answers: [
    { q: "Why can’t I see the van on a map?", a: "Because the driver is a person, and some of them live on their own round. The number of doors before yours tells you more anyway: a pin that’s 800 metres away can still have eleven doors to do." },
    { q: "It says it’s on the van, but I’ll be out", a: "Change it above while there are still three doors before yours. After that the driver has your parcel in hand and won’t see a message. If nobody’s in, we leave a card." },
    { q: "How often do you try?", a: "Twice. The second time is two days after the card, so you have a day to tell us something better. After that it waits a week at the collection point nearest to you, and then it goes back to whoever sent it." },
    { q: "Something has to be paid. Is that text really from you?", a: "We never send a link that asks for a card straight away. Put the number in here yourself: if there’s something to pay, this page says what for, line by line." },
  ],
  demo: {
    code: "K7P",
    card: "This is a demo and no card is charged. 4242 4242 4242 4242 works, 4000 0000 0000 0002 is refused.",
    numbers: [
      { label: "on the van", number: KNOWN.van },
      { label: "missed", number: KNOWN.missed },
      { label: "at customs", number: KNOWN.customs },
      { label: "handed over", number: KNOWN.delivered },
      { label: "to collect", number: KNOWN.collect },
      { label: "not here yet", number: KNOWN.unseen },
    ],
  },
};

/** Six parcels around one address, dated from `now`. */
export function demoParcels(c: Courier, now: number): Record<string, Parcel> {
  const n = demoNumbers(c);
  const today = clockIn(c.timeZone, now).day;
  const at = (days: number, time: string) => {
    const [y = 0, m = 1, d = 1] = addDays(today, days).split("-").map(Number);
    return zonedInstant(c.timeZone, y, m, d, Number(time.slice(0, 2)), Number(time.slice(3, 5))).toISOString();
  };
  const ago = (minutes: number) => new Date(now - minutes * 60000).toISOString();
  const to = { name: "Róisín Mac Giolla", house: "2 Quay Row", line: "2 Quay Row", town: "Portnaglass", code: "K7P" };
  const next = deliveryDays(today, addDays(today, 14), c, 1)[0] ?? addDays(today, 1);
  const base = { to, plan: { kind: "door" } as Instruction, until: addDays(today, 9) };
  return {
    [n.van]: {
      ...base,
      number: n.van,
      from: "Ó Briain Bicycles, Galway",
      size: "medium",
      place: "van",
      day: today,
      van: { no: 9, driver: "Dara", stops: 38, done: 19, yours: 31 },
      events: [
        { at: at(0, "08:04"), place: "van", text: "On van 9 with Dara, 31st of 38 doors" },
        { at: at(0, "05:41"), place: "depot", text: "On the shelf for today, at the depot" },
        { at: at(-1, "17:20"), place: "depot", text: "Collected from Ó Briain Bicycles" },
      ],
    },
    [n.missed]: {
      ...base,
      number: n.missed,
      from: "Nettle & Rye, Cork",
      size: "small",
      place: "depot",
      day: next,
      missed: { at: at(-1, "16:40"), driver: "Dara", note: "She rang twice. There was a dog, but the dog didn’t open." },
      events: [
        { at: at(-1, "18:25"), place: "depot", text: "Back on the shelf at the depot" },
        { at: at(-1, "16:40"), place: "door", text: "Nobody in. Dara left a card" },
        { at: at(-1, "08:09"), place: "van", text: "On van 9 with Dara" },
      ],
    },
    [n.customs]: {
      ...base,
      number: n.customs,
      from: "Harrow Wool Mill, Leeds",
      size: "medium",
      place: "customs",
      day: next,
      customs: { since: at(-1, "14:10"), from: "outside the EU", what: "A wool blanket", goods: 16400, postage: 1250 },
      events: [
        { at: at(-1, "14:10"), place: "customs", text: "Held: tax and duty to pay" },
        { at: at(-2, "22:35"), place: "customs", text: "Arrived from Leeds" },
      ],
      until: addDays(today, 13),
    },
    [n.delivered]: {
      ...base,
      number: n.delivered,
      from: "Lough Swilly Seeds",
      size: "small",
      place: "neighbour",
      day: today,
      plan: { kind: "neighbour", name: "Nuala", line: "4 Quay Row" },
      handed: { at: ago(47), to: "Nuala at 4 Quay Row", note: "She says to come over any time, she’s in all day." },
      events: [
        { at: ago(47), place: "neighbour", text: "Left with Nuala at 4 Quay Row" },
        { at: at(0, "08:04"), place: "van", text: "On van 9 with Dara" },
        { at: at(-1, "18:02"), place: "depot", text: "At the depot" },
      ],
    },
    [n.collect]: {
      ...base,
      number: n.collect,
      from: "Bramble Yarns, Sligo",
      size: "small",
      place: "point",
      day: addDays(today, -1),
      plan: { kind: "point", point: c.points[0]?.id ?? "" },
      collect: { point: c.points[0]?.id ?? "", code: "4 0 7 2", until: addDays(today, c.keeps - 1) },
      events: [
        { at: at(-1, "16:48"), place: "point", text: `Brought to ${c.points[0]?.name ?? "the shop"}` },
        { at: at(-1, "08:10"), place: "van", text: "On van 3 with Oisín" },
      ],
    },
  };
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** A clock that starts at a given moment and runs on from the first time it is read. */
export function clockFrom(start: number): () => number {
  let first: number | null = null;
  return () => {
    const t = Date.now();
    first ??= t;
    return start + t - first;
  };
}

export interface CourierApi {
  /** The parcel with this number, or null when it has never been scanned. Reject when the answer could not be had. */
  find: (number: string) => Promise<Parcel | null>;
  /** Whether these are the last characters of the postal code on the label. */
  verify: (parcel: Parcel, code: string) => Promise<boolean>;
  /** Passes on where it should go. Returns the parcel as it now stands. Reject with an Error when it is too late. */
  change: (parcel: Parcel, plan: Instruction) => Promise<Parcel>;
  /** Pays what customs asks for and lets it go. */
  release: (parcel: Parcel, paid: number, card: { digits: string }) => Promise<Parcel>;
  report: (parcel: Parcel, report: MissingReport) => Promise<Parcel>;
}

/** A depot in the browser: it knows the demo's parcels, moves the van on with the clock, and keeps what you change. */
export function createDemoCourier(c: Courier, now: () => number, known?: Record<string, Parcel>): CourierApi {
  const start = now();
  const parcels = { ...(known ?? demoParcels(c, start)) };
  const later = (p: Parcel, change: Partial<Parcel>, text: string): Parcel => {
    const next = { ...p, ...change, events: [{ at: new Date(now()).toISOString(), place: change.place ?? p.place, text }, ...p.events] };
    parcels[p.number] = next;
    return next;
  };
  const fresh = (p: Parcel): Parcel => {
    if (!p.van || p.place !== "van") return p;
    const done = Math.min(p.van.yours - 1, p.van.done + Math.floor((now() - start) / 60000 / c.van.perStop));
    return { ...p, van: { ...p.van, done } };
  };
  return {
    async find(number) {
      await wait(700);
      const p = parcels[number];
      return p ? fresh(p) : null;
    },
    async verify(p, code) {
      await wait(450);
      return code.replace(/\s/g, "").toUpperCase() === (parcels[p.number]?.to.code ?? "").toUpperCase();
    },
    async change(p, plan) {
      await wait(900);
      const today = clockIn(c.timeZone, now()).day;
      // The page may be half a minute behind the van: what counts is where the parcel is now.
      if (locked(fresh(p), c)) throw new Error(`${p.van?.driver ?? "The driver"} has got too close in the meantime, so this came too late. Nothing has changed.`);
      if (plan.kind === "day" && !deliveryDays(today, p.until, c, 14).includes(plan.day)) throw new Error("The vans don’t go out that day. Choose another one.");
      if (plan.kind === "point" && !c.points.some((x) => x.id === plan.point && fits(p, x))) throw new Error("That place has no room for it. Choose another one.");
      const usual = deliveryDays(today, addDays(today, 14), c, 1)[0] ?? p.day;
      const day = plan.kind === "day" ? plan.day : plan.kind === "point" ? (readyAt(p, c.points.find((x) => x.id === plan.point) ?? c.points[0]!, clockIn(c.timeZone, now()), c)?.day ?? p.day) : p.place === "van" ? today : usual;
      return later(p, { plan, day }, `You asked: ${instructionText(plan, p, c, today).replace(/^[TW]/, (x) => x.toLowerCase())}`);
    },
    async release(p, paid, card) {
      await wait(1100);
      if (card.digits === "4000000000000002") throw new Error("The bank said no to this card. Nothing was taken, and your parcel stays where it is. Try another card.");
      const today = clockIn(c.timeZone, now()).day;
      const day = deliveryDays(today, p.until, c, 1)[0] ?? p.day;
      if (p.customs && paid !== customsSum(p.customs.goods, p.customs.postage, c).total) throw new Error("The amount has changed. Load the page again to see the new one.");
      return later(p, { place: "depot", day, customs: undefined }, "Paid. Out of customs, and on the shelf at the depot");
    },
    async report(p, r) {
      await wait(900);
      const today = clockIn(c.timeZone, now()).day;
      const answerBy = deliveryDays(today, addDays(today, 21), c, c.search.days).at(-1) ?? addDays(today, c.search.days);
      return later(p, { search: { ref: `S-${(Number(p.number.slice(-6)) % 9000) + 1000}`, answerBy } }, r.what === "gone" ? "You told us it isn’t there" : r.what === "damaged" ? "You told us it arrived damaged" : "You told us it’s the wrong parcel");
    },
  };
}
