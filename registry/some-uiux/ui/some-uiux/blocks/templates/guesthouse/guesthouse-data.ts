/** @registry part-of="template-guesthouse" */
/* A made-up guesthouse, and the shape of the data. Money is in whole units of the currency, tax included unless `tax` says so. Days are "YYYY-MM-DD" on the house's clock, and a night carries the day it starts on. */
import type { Review } from "@/components/ui/some-uiux/product-reviews/product-reviews-utils";

/** The quilt blocks that quilt.tsx can draw. */
export type BlockId = "geese" | "pinwheel" | "cabin" | "star" | "petals" | "nine" | "diamond" | "steps";

export interface Room {
  id: string;
  name: string;
  /** One word or two that fit on a pillow. Default `name`. */
  short?: string;
  /** Where it is in the house, and who can get to it. */
  where: string;
  text: string;
  beds: string;
  bath: string;
  sleeps: number;
  /** Per night for the whole room. `weekend` is Friday and Saturday. */
  rate: { week: number; weekend: number };
  /** The fewest nights, outside a season that asks for more. */
  min: number;
  /** Latest arrival, "22:00", for a room where late feet wake somebody. */
  latest?: string;
  latestWhy?: string;
  noStairs?: boolean;
  dog?: boolean;
  photo?: { src: string; alt: string };
  /** The block, and four cloths: two for the ground (weekday, weekend) and two for the pieces on it. */
  quilt: { block: BlockId; ground: [string, string]; pieces: [string, string] };
}

export interface Season {
  name: string;
  /** "MM-DD", both included; may run across New Year. */
  from: string;
  to: string;
  /** 1.2 is a fifth more. */
  times: number;
  /** The fewest nights in every room. */
  min?: number;
}

export interface House {
  name: string;
  what: string;
  locale: string;
  currency: string;
  timeZone: string;
  headline: string;
  lead: string;
  rooms: Room[];
  seasons: Season[];
  /** Nights the house is shut, both included. */
  closed: { from: string; to: string; why: string }[];
  arrive: { from: string; staffed: string; last: string; early: string; late: string };
  leave: string;
  /** Per stay. Left out: no dogs. */
  dogFee?: number;
  /** From so many nights on, a share of the nights comes off. */
  long?: { nights: number; off: number };
  /** Per grown-up and night, collected for the town. */
  tax?: { name: string; each: number };
  taxNote: string;
  /** Free to change or cancel until `time`, so many days before arrival. */
  free: { days: number; time: string };
  /** How far ahead the book is open, in nights. */
  ahead: number;
  party: number;
  included: { q: string; a: string }[];
  ways: { how: string; text: string }[];
  address: string;
  contact: { phone?: string; phoneHref?: string; email: string; host: string };
  reviews: Review[];
  /** Shown beside the card field in the demo. */
  cardHint?: string;
}

/** Nights somebody has, from the first to the day they leave. */
export interface Taken {
  room: string;
  from: string;
  to: string;
}

export interface Party {
  adults: number;
  children: number;
  dog: boolean;
  noStairs: boolean;
}

/** One room for some nights. `to` is the day of leaving. */
export interface Piece {
  room: string;
  from: string;
  to: string;
}

export interface Stay {
  reference: string;
  pieces: Piece[];
  party: Party;
  name: string;
  email: string;
  /** "18:30" */
  arrival: string;
  note: string;
  total: number;
  deposit: number;
  /** Set once it is cancelled: what went back to the card. */
  cancelled?: { back: number };
}

export const COUNTERPANE: House = {
  name: "Counterpane",
  what: "Five rooms in a yellow house at Tern Harbour, Nova Scotia",
  locale: "en-CA",
  currency: "CAD",
  timeZone: "America/Halifax",
  headline: "Pick your nights off the quilt.",
  lead: "Every strip is one of our five rooms, and every patch is a night. Where a patch is missing, somebody is already asleep under it.",
  rooms: [
    {
      id: "loft",
      name: "The Net Loft",
      short: "Net Loft",
      where: "Top floor, two flights up",
      text: "Under the roof, where the nets used to hang. The ceiling comes down to your ears on both sides and you hear every bit of weather. The window looks at the wharf and nothing else.",
      beds: "One double bed",
      bath: "Shower room on the landing below, yours alone",
      sleeps: 2,
      rate: { week: 165, weekend: 195 },
      min: 2,
      quilt: { block: "geese", ground: ["#f3eee2", "#e9b7b0"], pieces: ["#22305e", "#c22a2f"] },
      photo: { src: "/demo/guesthouse/loft.webp", alt: "An attic bedroom under white boards. A double bed with a quilt of blue and white triangles, a window over a wharf." },
    },
    {
      id: "pantry",
      name: "The Pantry",
      short: "Pantry",
      where: "Ground floor, off the kitchen, no steps",
      text: "Small, pink and warm, because the stove is on the other side of the wall. You smell the bread from half past six and you hear us being quiet about it. The shelves are still ours; the jars are empty.",
      beds: "One narrow double bed",
      bath: "Shower room across the hall, flat floor, grab rail",
      sleeps: 2,
      rate: { week: 110, weekend: 130 },
      min: 1,
      noStairs: true,
      dog: true,
      quilt: { block: "pinwheel", ground: ["#f7c9d0", "#ee94a6"], pieces: ["#cf1f2f", "#a80f2c"] },
      photo: { src: "/demo/guesthouse/pantry.webp", alt: "A small pink bedroom with shelves of jars and towels. A bed with a red and pink pinwheel quilt, the door open to a kitchen stove." },
    },
    {
      id: "bay",
      name: "The Bay Room",
      short: "Bay Room",
      where: "One flight up, at the front",
      text: "The big one, with the three-sided window that the house is known for in the harbour. A chess board that is short of one bishop. Families sleep here, or two people who like to walk about.",
      beds: "One queen bed, two single beds",
      bath: "Bath and shower, through the white door",
      sleeps: 4,
      rate: { week: 210, weekend: 250 },
      min: 2,
      latest: "22:00",
      latestWhy: "It is over our own bedroom, and the floor talks.",
      quilt: { block: "cabin", ground: ["#f2b632", "#d98a1f"], pieces: ["#1f4a37", "#b0232c"] },
      photo: { src: "/demo/guesthouse/bay.webp", alt: "A large green bedroom with a bay window over a harbour with two boats. A queen bed and two single beds, all with green and yellow quilts." },
    },
    {
      id: "twins",
      name: "The Twins",
      short: "Twins",
      where: "One flight up, across the landing from the Bay Room",
      text: "Two single beds that have not been moved since two sisters shared the room. The lamp between them is the only thing they ever argued about. Its door faces the Bay Room’s, so both can stay open.",
      beds: "Two single beds",
      bath: "Shower room next door, yours alone",
      sleeps: 2,
      rate: { week: 135, weekend: 155 },
      min: 1,
      latest: "22:00",
      latestWhy: "The landing creaks for everybody on that floor.",
      quilt: { block: "star", ground: ["#ffd23f", "#8fb4e8"], pieces: ["#263a86", "#1b2a66"] },
      photo: { src: "/demo/guesthouse/twins.webp", alt: "Two single beds with yellow quilts and blue stars, a lamp on a small table between them, a blue floor and a braided rug." },
    },
    {
      id: "shed",
      name: "The Boat Shed",
      short: "Boat Shed",
      where: "Across the yard, own door, no steps",
      text: "A dory was built in here and the doors are still as wide as one. There is a wood stove, a kettle and two gas rings. Come at midnight if you have to: there is nobody to wake but the gulls.",
      beds: "One double bed, one single bed",
      bath: "Shower room behind the stove",
      sleeps: 3,
      rate: { week: 185, weekend: 220 },
      min: 3,
      noStairs: true,
      dog: true,
      quilt: { block: "petals", ground: ["#f4ecd9", "#f3bd8c"], pieces: ["#1f6a66", "#dd6420"] },
      photo: { src: "/demo/guesthouse/shed.webp", alt: "A wooden shed with a lit stove, an oar on the wall and wide doors open to a pebble shore. A double bed with a quilt of teal and orange petals." },
    },
  ],
  seasons: [
    { name: "summer", from: "06-20", to: "09-07", times: 1.2, min: 2 },
    { name: "New Year", from: "12-30", to: "01-01", times: 1.2, min: 2 },
  ],
  closed: [
    { from: "2026-12-24", to: "2026-12-26", why: "We’re closed for Christmas." },
    { from: "2027-12-24", to: "2027-12-26", why: "We’re closed for Christmas." },
  ],
  arrive: {
    from: "15:00",
    staffed: "20:00",
    last: "24:00",
    early: "Your room is ready at 15:00. Leave the bags in the hall and the car in the yard, and go and look at the boats.",
    late: "We’ll be in bed or close to it. The code for the yard door is in your booking mail, and there’s soup in the blue pot.",
  },
  leave: "11:00",
  dogFee: 25,
  long: { nights: 6, off: 0.1 },
  taxNote: "Tax and breakfast are in every price. There is no cleaning fee.",
  free: { days: 7, time: "18:00" },
  ahead: 112,
  party: 8,
  included: [
    { q: "Breakfast", a: "Bread, eggs and whatever the boats brought, from 7:30 to 9:30 at the one long table. Tell us the evening before if you leave earlier, and it goes in a bag." },
    { q: "Children", a: "Welcome in every room. Under two they sleep in our cot and don’t count. Up to twelve, a grown-up sleeps in the same room." },
    { q: "Dogs", a: "In the Pantry and the Boat Shed, $25 for the whole stay. Our own dog is old and doesn’t mind." },
    { q: "Stairs", a: "The Pantry and the Boat Shed have none. The rest of the house was built by people with short legs and steep ideas." },
  ],
  ways: [
    { how: "By car", text: "Leave the highway at the sign for the wharf and keep the water on your right. The house is the yellow one. Park in the yard." },
    { how: "By bus", text: "The coast bus stops at the general store on weekdays. Ring from the store and one of us walks down for the bags." },
  ],
  address: "8 Wharf Lane, Tern Harbour, Nova Scotia",
  contact: { phone: "902 555 0148", phoneHref: "tel:+19025550148", email: "stay@counterpane.example", host: "Odile" },
  cardHint: "This is a demo: no card is charged. 4242 4242 4242 4242 goes through, 4000 0000 0000 0002 is turned down.",
  reviews: [
    { id: "r1", author: "Priya N.", score: 5, title: "The children asked to stay in the yellow beds", body: "We had the Bay Room and the Twins with both doors open, and for the first time on a holiday everybody slept. Our youngest has decided the missing bishop is on a fishing boat.", date: "2026-10-18", verified: true, variant: "Bay Room and Twins, 3 nights", helpful: 14 },
    { id: "r2", author: "Gordon A.", score: 3, title: "Lovely, but mind your head", body: "Good bed, very good bread. I am six foot three and I hit the beam in the Net Loft every single morning. They do say so on the page. Take the Boat Shed if you’re tall.", date: "2026-11-02", verified: true, variant: "Net Loft, 2 nights", helpful: 21, reply: { from: "Odile", date: "2026-11-03", body: "We’ve hung a tea towel on it since. Sorry about your forehead." } },
    { id: "r3", author: "Mireille T.", score: 5, title: "Came at half past eleven at night", body: "Our flight was four hours late. There was a code, a lamp, a warm stove and soup, and nobody made us feel bad about it in the morning.", date: "2026-11-21", verified: true, variant: "Boat Shed, 3 nights", helpful: 9 },
    { id: "r4", author: "Sam O.", score: 4, body: "You do hear the kitchen from the Pantry, exactly as they tell you. It also costs a third less than anywhere else we looked, and the dog was given a sausage.", date: "2026-12-06", verified: true, variant: "Pantry, 1 night", helpful: 6 },
  ],
};

/* ── The demo's book ── */

const DAY = 86400000;
const iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
/** Stays that other people have: the same ones for the same dates, whatever day you look. */
export function demoTaken(h: Pick<House, "rooms" | "closed">, from: string, to: string): Taken[] {
  const first = Date.parse(from) / DAY;
  const last = Date.parse(to) / DAY;
  const start = Date.parse("2026-01-01") / DAY;
  const shut = (n: number) => h.closed.some((c) => iso(n) >= c.from && iso(n) <= c.to);
  return h.rooms.flatMap((room, r) => {
    let seed = 7919 * (r + 3) + room.id.length * 131;
    const next = (n: number) => {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      return (seed >>> 8) % n;
    };
    const out: Taken[] = [];
    let at = start + next(5);
    while (at < last) {
      const nights = Math.max(room.min, 1 + next(3));
      let end = at;
      while (end < at + nights && !shut(end)) end++;
      if (end > at && end > first) out.push({ room: room.id, from: iso(Math.max(at, first)), to: iso(Math.min(end, last)) });
      at = Math.max(end, at + 1) + [1, 3, 4, 5, 6, 7, 9][next(7)]!;
    }
    return out;
  });
}
