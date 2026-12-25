/** @registry part-of="template-band" */
/* Everything the page says and plays, and the shapes it is said in. Money is in cents; days are ISO strings in the town of the show; rooms are in metres. */
import type { Part, Song } from "./music";
import { addDays, weekdayOf } from "./band-utils";

export interface Member {
  id: string;
  name: string;
  /** Which part of the songs is theirs. */
  part: Part;
  plays: string;
  /** Where they stand: across the stage from 0 left to 1 right, and back from 0 at the wall to 1 at the edge. */
  at: [number, number];
}

export interface Room {
  /** Wall to wall, and stage wall to back wall. */
  width: number;
  depth: number;
  /** Width and depth of the stage, which stands in the middle of the far wall. */
  stage: [number, number];
  /** Left, top, width and height of the bar. */
  bar?: [number, number, number, number];
  /** Middle and radius of each. */
  pillars?: [number, number, number][];
  /** How far along the back wall the door is. */
  door: number;
  /** What it sounds like, in seconds a clap takes to die. */
  tail: number;
  /** One line about it. */
  note: string;
}

export interface Town {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

export interface Show {
  id: string;
  day: string;
  doors: string;
  /** When the band starts. */
  on: string;
  town: Town;
  timeZone: string;
  venue: string;
  address: string;
  room: Room;
  capacity: number;
  /** Tickets gone. */
  sold: number;
  price: number;
  /** A moment, with its offset, before which nothing is sold. */
  saleFrom?: string;
  /** Called off, and what happens now. */
  cancelled?: string;
  /** People on the waiting list of a full show. */
  waiting?: number;
  support?: string;
}

export interface Variant {
  id: string;
  name: string;
  stock: number;
}
export interface Item {
  id: string;
  name: string;
  /** Which drawing lies on the table. */
  picture: "record" | "shirt" | "whistle" | "cassette";
  line: string;
  price: number;
  variants: Variant[];
  /** What the variants are: "Size", "Vinyl". */
  choose?: string;
  most: number;
}

export interface Band {
  name: string;
  what: string;
  headline: string;
  lead: string;
  locale: string;
  currency: string;
  /** Where they live, for the shows of somebody who has not said where they are. */
  home: Town;
  members: readonly Member[];
  record: { title: string; year: number; text: string; made: string };
  songs: readonly Song[];
  shows: readonly Show[];
  /** Towns a visitor can pick, besides the ones on tour. */
  towns: readonly Town[];
  items: readonly Item[];
  itemsLead: string;
  tickets: { perOrder: number; fee: string };
  post: { id: string; name: string; price: number }[];
  about: { text: string; facts: { q: string; a: string }[] };
  contact: { booking: string; email: string };
  cardHint: string;
  /** Paper and ink of the page, light and dark. */
  paper?: { light: string; lightInk: string; dark: string; darkInk: string };
}

export interface Line {
  /** `show:<id>` or `<item>:<variant>`. */
  id: string;
  count: number;
}
export interface Order {
  lines: Line[];
  name: string;
  email: string;
  /** A posting region, "collect" at a show in the basket, or null when it is tickets only. */
  delivery: string | null;
  address?: string;
  total: number;
}

const T = (name: string, country: string, lat: number, lon: number): Town => ({ name, country, lat, lon });

export const TOWNS: Town[] = [
  T("Amsterdam", "Netherlands", 52.37, 4.9),
  T("Barcelona", "Spain", 41.39, 2.17),
  T("Belgrade", "Serbia", 44.79, 20.45),
  T("Berlin", "Germany", 52.52, 13.41),
  T("Bratislava", "Slovakia", 48.15, 17.11),
  T("Brussels", "Belgium", 50.85, 4.35),
  T("Budapest", "Hungary", 47.5, 19.04),
  T("Copenhagen", "Denmark", 55.68, 12.57),
  T("Dublin", "Ireland", 53.35, -6.26),
  T("Hamburg", "Germany", 53.55, 9.99),
  T("Lisbon", "Portugal", 38.72, -9.14),
  T("London", "United Kingdom", 51.51, -0.13),
  T("Lyon", "France", 45.76, 4.84),
  T("Milan", "Italy", 45.46, 9.19),
  T("Munich", "Germany", 48.14, 11.58),
  T("Olomouc", "Czechia", 49.59, 17.25),
  T("Oslo", "Norway", 59.91, 10.75),
  T("Paris", "France", 48.86, 2.35),
  T("Prague", "Czechia", 50.08, 14.44),
  T("Split", "Croatia", 43.51, 16.44),
  T("Stockholm", "Sweden", 59.33, 18.07),
  T("Warsaw", "Poland", 52.23, 21.01),
  T("Zurich", "Switzerland", 47.37, 8.54),
];

/* ── The record ── */

const SURF = {
  verse: { kick: "x.......x.x.....", snare: "....x.x.....x...", hat: "x.x.x.x.x.x.x.x." },
  drive: { kick: "x.......x.x.....", snare: "....x.x.....x.oo", hat: "x.x.x.x.x.x.x.x." },
  roll: { kick: "x.......x.......", snare: "x.xxx.xxoooooxxx", tom: "........x.x.x.x.", hat: "" },
  crash: { kick: "x.......x.x.....", snare: "....x.x.....x...", hat: "..x.x.x.x.x.x.x.", crash: "x..............." },
  toms: { kick: "x...x...x...x...", tom: "x..x..x.x..x..x.", hat: "" },
};

const LONG_WAY: Song = {
  id: "long-way",
  title: "Five Hundred Kilometres to Rijeka",
  note: "Where the van always ends up. We timed it.",
  bpm: 166,
  beats: SURF,
  sections: {
    in: { chords: "Em Em Em Em", drums: "toms toms toms roll", bass: "11111111", guitar: "r:16|r:16|e3:2 g3:2 a3:2 b3:2 d4:2 b3:2 a3:2 g3:2|e4:16!" },
    a: {
      chords: "Em Em Am Em Am Em B7 Em",
      drums: "crash verse verse drive",
      bass: "11551188|11551176",
      organ: "..x...x...x...x.",
      guitar: "e4:4! g4:4! b4:4! a4:2! g4:2!|f#4:4! e4:4! d4:2! e4:6!|a4:4! c5:4! b4:4! a4:4!|g4:4! f#4:2! g4:2! e4:8!|a4:4! c5:4! e5:4! d5:2! c5:2!|b4:4! g4:4! e4:8!|d#4:4! f#4:4! a4:4! c5:4!|b4:4! a4:2! f#4:2! e4:8!",
    },
    b: {
      chords: "C D Em Em C D B7 B7",
      drums: "verse verse verse drive",
      bass: "1.1.5.8.|1.1.5.5.",
      organ: "e5:8 g5:8|f#5:8 a5:8|g5:12 f#5:4|e5:16|e5:8 g5:8|a5:8 f#5:8|d#5:8 f#5:8|a5:4 f#5:4 d#5:8",
      guitar: "c4:2 e4:2 g4:2 e4:2 c4:2 e4:2 g4:2 e4:2|d4:2 f#4:2 a4:2 f#4:2 d4:2 f#4:2 a4:2 f#4:2|e4:2 g4:2 b4:2 g4:2 e4:2 g4:2 b4:2 g4:2|e4:2 g4:2 b4:2 g4:2 e5:8|c4:2 e4:2 g4:2 e4:2 c4:2 e4:2 g4:2 e4:2|d4:2 f#4:2 a4:2 f#4:2 d4:2 f#4:2 a4:2 f#4:2|b3:2 d#4:2 f#4:2 d#4:2 b3:2 d#4:2 f#4:2 a4:2|b4:16!",
    },
    out: { chords: "Am B7 Em Em", drums: "verse roll crash", bass: "11551188|1.1.1.1.|1-------", organ: "................", guitar: "a4:4! c5:4! e5:4! c5:4!|b4:4! a4:4! f#4:4! d#4:4!|e4:16|e3:16" },
  },
  form: "in a a b a b a out",
};

const CHLORINE: Song = {
  id: "chlorine",
  title: "Chlorine",
  note: "For the last dance, or the first cold morning at the lido.",
  bpm: 84,
  beats: {
    slow: { kick: "x.....x.x.......", rim: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },
    turn: { kick: "x.....x.x.....x.", rim: "....x.......x..x", hat: "x.x.x.x.x.xxx.x." },
    fill: { kick: "x.......x.......", rim: "....x...", tom: "..........x.x.xx", hat: "x.x.x.x." },
  },
  sections: {
    in: { chords: "Am F", drums: "slow", bass: "1---5-8-", organ: "================" },
    a: {
      chords: "Am F C G Am F E E",
      drums: "slow slow slow turn",
      bass: "1---5-8-|1---1-5-",
      organ: "================",
      guitar: "e5:10 d5:2 c5:2 b4:2|c5:12 a4:4|g4:8 c5:4 e5:4|d5:14 r:2|e5:10 d5:2 c5:2 b4:2|a4:8 c5:4 f5:4|e5:12 d5:2 c5:2|b4:12 r:4",
    },
    b: {
      chords: "F G C Am Dm Am B7 E",
      drums: "slow turn slow fill",
      bass: "1---5---|1-5-8-5-",
      organ: "a5:12 c6:4|b5:12 g5:4|g5:8 e5:8|c5:12 r:4|f5:8 a5:8|e5:12 c5:4|d#5:8 f#5:8|g#5:16",
      guitar: "a3:2 c4:2 f4:2 a4:6 r:4|b3:2 d4:2 g4:2 b4:6 r:4|c4:2 e4:2 g4:2 c5:6 r:4|a3:2 c4:2 e4:2 a4:6 r:4|d4:2 f4:2 a4:2 d5:6 r:4|a3:2 c4:2 e4:2 a4:6 r:4|b3:2 d#4:2 f#4:2 a4:6 r:4|e4:2 g#4:2 b4:2 e5:10",
    },
    out: { chords: "Am F Am", drums: "slow fill none", bass: "1---5-8-|1---5---|1-------", organ: "================", guitar: "e5:12 c5:4|a4:16|a3:2 c4:2 e4:2 a4:2 e5:8" },
  },
  form: "in a b a out",
};

const ON_DUTY: Song = {
  id: "on-duty",
  title: "Nobody Drowned on Tuesday",
  note: "Irena wrote it in the staff room of a pool with eleven visitors.",
  bpm: 140,
  beats: {
    sneak: { kick: "x.....x.........", rim: "....x.......x...", hat: "x.xxx.xxx.xxx.xx" },
    walk: { kick: "x.....x...x.....", snare: "....x.......x...", hat: "x.xxx.xxx.xxx.xx" },
    push: { kick: "x.....x...x...x.", snare: "....x..o.o..x...", hat: "x.xxx.xxx.xxx.xx" },
    stop: { kick: "x...............", snare: "..........x.xxxx", hat: "" },
  },
  sections: {
    in: { chords: "Dm Dm Dm Dm", drums: "sneak", bass: "1-8-7-5-|1-8-7-3-" },
    a: {
      chords: "Dm Dm Dm Dm Gm Gm Dm A7",
      drums: "walk walk walk push",
      bass: "1-8-7-5-|1-8-7-3-",
      organ: "d5:3 f5:3 a5:2 g#5:6 r:2|a5:3 g5:3 f5:2 d5:6 r:2|d5:3 f5:3 a5:2 c6:6 r:2|a5:3 g5:3 f5:2 d5:6 r:2|g5:3 a#5:3 d6:2 c6:6 r:2|a#5:3 a5:3 g5:2 f5:6 r:2|d5:3 f5:3 a5:2 d6:6 r:2|c#6:4 a5:4 g5:4 e5:4",
    },
    b: {
      chords: "A# F Gm Dm A# F A7 A7",
      drums: "push walk push walk push walk push stop",
      bass: "1.5.8.5.|1.5.8.5.",
      organ: "..x..x....x..x..",
      guitar: "a#4:4! d5:4! f5:6 r:2|c5:4! a4:4! f4:6 r:2|g4:4! a#4:4! d5:6 r:2|a4:4! f4:4! d4:6 r:2|a#4:4! d5:4! f5:4 g5:4|a5:4! f5:4! c5:6 r:2|a4:2 c#5:2 e5:2 g5:2 a5:8!|a4:8! r:8",
    },
    out: { chords: "Dm Dm Dm Dm", drums: "walk walk push stop", bass: "1-8-7-5-|1-8-7-3-|1-8-7-5-|1-------", organ: "r:16|r:16|d5:3 f5:3 a5:2 d6:8|d6:16", guitar: "d4:3 f4:3 a4:2 g#4:8|a4:3 g4:3 f4:2 d4:8|r:16|d4:16" },
  },
  form: "in a b a b out",
};

const LAST_LENGTH: Song = {
  id: "last-length",
  title: "Last Length",
  note: "Everybody out of the water, please. Major key, for once.",
  bpm: 178,
  beats: SURF,
  sections: {
    in: { chords: "C C", drums: "toms roll", bass: "11111111" },
    a: {
      chords: "C Am F G C Am F G",
      drums: "crash verse verse drive verse verse verse drive",
      bass: "11335566|11335588",
      organ: "..x...x...x...x.",
      guitar: "g4:2 e5:4 d5:2 c5:4 g4:4|a4:2 c5:4 b4:2 a4:4 e4:4|f4:2 a4:4 g4:2 f4:4 a4:4|g4:8! b4:4! d5:4!|g4:2 e5:4 d5:2 c5:4 g4:4|a4:2 c5:4 b4:2 a4:4 e5:4|f5:4 e5:4 d5:4 c5:4|b4:4! d5:4! g5:8!",
    },
    b: {
      chords: "F G Em Am F G C C7",
      drums: "verse verse verse drive",
      bass: "1.1.5.8.",
      organ: "c6:6 a5:2 f5:8|d6:6 b5:2 g5:8|b5:6 g5:2 e5:8|c6:8 e6:8|c6:6 a5:2 f5:8|d6:6 b5:2 g5:8|e6:12 d6:4|c6:16",
      guitar: "f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:2 a4:2|g4:2 b4:2 d5:2 b4:2 g4:2 b4:2 d5:2 b4:2|e4:2 g4:2 b4:2 g4:2 e4:2 g4:2 b4:2 g4:2|a4:2 c5:2 e5:2 c5:2 a4:2 c5:2 e5:2 c5:2|f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:2 a4:2|g4:2 b4:2 d5:2 b4:2 g4:2 b4:2 d5:2 b4:2|c5:16!|c5:8! e5:8!",
    },
    out: { chords: "F G C C", drums: "drive roll crash none", bass: "11335566|11111111|1-------|1-------", organ: "................", guitar: "f5:4! e5:4! d5:4! c5:4!|b4:4! d5:4! g5:8!|c5:16|c4:2 e4:2 g4:2 c5:10" },
  },
  form: "in a b a b a out",
};

/* ── The rooms ── */

const CELLAR: Room = { width: 7.5, depth: 13, stage: [4.6, 2.6], bar: [0, 8.4, 1.1, 3.4], pillars: [[5.6, 5.6, 0.28], [5.6, 9.4, 0.28]], door: 0.72, tail: 0.45, note: "A brick cellar. The pillars are load-bearing, so are the regulars." };
const HALL: Room = { width: 13.5, depth: 19, stage: [8.4, 4], bar: [12.3, 8, 1.2, 7], door: 0.5, tail: 1.1, note: "A gymnasium with the ropes still up." };
const BIG: Room = { width: 17, depth: 20.4, stage: [10.5, 4.6], bar: [0, 11, 1.3, 7], pillars: [[4, 8, 0.4], [13, 8, 0.4], [4, 14, 0.4], [13, 14, 0.4]], door: 0.3, tail: 1.5, note: "The old engine shed. Everything rings, including your ears." };
const BACK: Room = { width: 10, depth: 11.5, stage: [6, 2.8], bar: [8.9, 5, 1.1, 5], door: 0.24, tail: 0.6, note: "The back room of a bar, wider than it is deep. Everybody is near." };
const POOL: Room = { width: 12, depth: 20.4, stage: [7.6, 3.6], door: 0.62, tail: 2, note: "A drained swimming pool. We play in the deep end." };

type Night = Omit<Show, "id" | "day" | "town" | "timeZone"> & { town: string; country: string; lat: number; lon: number; zone: string; in: number; weekday: number };
const NIGHTS: Night[] = [
  { in: 4, weekday: 5, town: "Vienna", country: "Austria", lat: 48.21, lon: 16.37, zone: "Europe/Vienna", venue: "Kohlenkeller Nord", address: "Nordbahnzeile 118", doors: "19:30", on: "21:00", room: CELLAR, capacity: 110, sold: 110, waiting: 14, price: 1600, support: "Tante Hydrant" },
  { in: 5, weekday: 6, town: "Brno", country: "Czechia", lat: 49.2, lon: 16.61, zone: "Europe/Prague", venue: "Sokolovna Husovice Two", address: "Dukelská 700", doors: "19:00", on: "20:30", room: HALL, capacity: 320, sold: 301, price: 1200, support: "The brass band of the 14th primary school" },
  { in: 11, weekday: 4, town: "Dresden", country: "Germany", lat: 51.05, lon: 13.74, zone: "Europe/Berlin", venue: "Bar Hinterland", address: "Kamenzer Hof 61", doors: "20:00", on: "21:00", room: BACK, capacity: 140, sold: 62, price: 1500 },
  { in: 12, weekday: 5, town: "Leipzig", country: "Germany", lat: 51.34, lon: 12.37, zone: "Europe/Berlin", venue: "Halle Siebzehn", address: "Gießerstraße 217", doors: "19:00", on: "20:30", room: BIG, capacity: 480, sold: 233, price: 1800, support: "Mole People’s Choir" },
  { in: 13, weekday: 6, town: "Rotterdam", country: "Netherlands", lat: 51.92, lon: 4.48, zone: "Europe/Amsterdam", venue: "De Droogte", address: "Keilestraat 409", doors: "19:30", on: "20:45", room: POOL, capacity: 260, sold: 118, price: 1700 },
  { in: 19, weekday: 5, town: "Kraków", country: "Poland", lat: 50.06, lon: 19.94, zone: "Europe/Warsaw", venue: "Piwnica pod Suwnicą", address: "Zabłocie 302", doors: "19:00", on: "20:30", room: CELLAR, capacity: 110, sold: 40, price: 1200, cancelled: "The cellar flooded on Sunday, which we know is funny. Every ticket is paid back by itself within five days. We’re looking for a drier room in the spring." },
  { in: 20, weekday: 6, town: "Budapest", country: "Hungary", lat: 47.5, lon: 19.04, zone: "Europe/Budapest", venue: "Kazánház 9", address: "Soroksári út 330", doors: "19:00", on: "20:30", room: BIG, capacity: 480, sold: 466, price: 1500, support: "Tante Hydrant" },
  { in: 27, weekday: 6, town: "Ljubljana", country: "Slovenia", lat: 46.06, lon: 14.51, zone: "Europe/Ljubljana", venue: "Gostilna pri Žagi", address: "Ob Ljubljanici 208", doors: "20:00", on: "21:00", room: BACK, capacity: 140, sold: 77, price: 1400 },
  { in: 28, weekday: 0, town: "Rijeka", country: "Croatia", lat: 45.33, lon: 14.44, zone: "Europe/Zagreb", venue: "Suhi Dok", address: "Molo longo, last door", doors: "18:00", on: "19:30", room: HALL, capacity: 320, sold: 0, price: 1500, saleFrom: "+3T10:00" },
];

/** The dates run from today, so the demo is always on tour: each show is on the first right weekday after so many days. */
export function demoShows(today: string): Show[] {
  return NIGHTS.map(({ in: days, weekday, town, country, lat, lon, zone, saleFrom, ...n }) => {
    // Whole weeks are counted from a Monday, so the shows keep their order and their gaps.
    const monday = addDays(today, -((weekdayOf(today) + 6) % 7));
    const at = addDays(monday, 7 + Math.floor(days / 7) * 7 + ((weekday + 6) % 7));
    return { ...n, id: `${town.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "")}-${at.slice(5)}`, day: at, town: { name: town, country, lat, lon }, timeZone: zone, saleFrom: saleFrom && `${addDays(today, Number(saleFrom.slice(1, 2)))}${saleFrom.slice(2)}:00Z` };
  });
}

export const BAND: Band = {
  name: "Dry Lifeguards",
  what: "Surf music without words, from a town without a sea. Brno.",
  headline: "Stand wherever you like.",
  lead: "This is a room on the tour, seen from the lights. The cross is you. Start the record, drag yourself about, and hear what we sound like from there.",
  locale: "en-GB",
  currency: "EUR",
  home: T("Brno", "Czechia", 49.2, 16.61),
  members: [
    { id: "irena", name: "Irena", part: "organ", plays: "Organ", at: [0.14, 0.56] },
    { id: "milos", name: "Miloš", part: "drums", plays: "Drums", at: [0.5, 0.34] },
    { id: "thu", name: "Thu", part: "bass", plays: "Bass", at: [0.68, 0.74] },
    { id: "radek", name: "Radek", part: "guitar", plays: "Guitar", at: [0.9, 0.6] },
  ],
  record: { title: "Shallow End", year: 2026, text: "Four songs, recorded in two nights in the changing room of a closed pool, because of the tiles.", made: "Ten-inch, 45 rpm. Second pressing of 500, because the first went to our mothers." },
  songs: [LONG_WAY, CHLORINE, ON_DUTY, LAST_LENGTH],
  shows: [],
  towns: TOWNS,
  items: [
    { id: "record", name: "Shallow End", picture: "record", line: "The ten-inch with all four songs, in a sleeve we screen-printed ourselves.", price: 1800, choose: "Vinyl", variants: [{ id: "orange", name: "Orange", stock: 37 }, { id: "black", name: "Black", stock: 120 }], most: 5 },
    { id: "shirt", name: "Off duty shirt", picture: "shirt", line: "Heavy cotton, orange on black. Runs small: Radek wears L, and Radek is not L.", price: 2500, choose: "Size", variants: [{ id: "s", name: "S", stock: 9 }, { id: "m", name: "M", stock: 0 }, { id: "l", name: "L", stock: 14 }, { id: "xl", name: "XL", stock: 3 }, { id: "xxl", name: "XXL", stock: 6 }], most: 5 },
    { id: "whistle", name: "Whistle", picture: "whistle", line: "Works. Please not during Chlorine.", price: 500, variants: [{ id: "one", name: "Whistle", stock: 60 }], most: 10 },
  ],
  itemsLead: "Same prices as on the night. Order with a ticket and pick it up from the table, and nobody pays for post.",
  tickets: { perOrder: 4, fee: "No booking fee. At the door it costs the same, if there’s one left." },
  post: [
    { id: "cz", name: "Czechia and Slovakia", price: 400 },
    { id: "eu", name: "Rest of Europe", price: 900 },
    { id: "far", name: "Everywhere else", price: 1700 },
  ],
  about: {
    text: "We met as actual lifeguards, at an indoor pool that has since been turned into offices. Nobody sings, because Irena says you never hear the singer from the back anyway. We drive ourselves, in a van that used to deliver bread and still smells like it did.",
    facts: [
      { q: "How loud?", a: "About 98 dB at the front. Free earplugs at the table, and we mean it about the front." },
      { q: "Under 16?", a: "Come with somebody older, except in Leipzig, where it’s 18." },
      { q: "Wheelchair?", a: "Level everywhere but Vienna, with a ramp down into the pool in Rotterdam. Write to us and we keep a place with a view." },
      { q: "Can’t make it?", a: "Send the ticket back until noon on the day. It goes to the waiting list, and you get your money." },
    ],
  },
  contact: { booking: "Lenka at Bread Van Booking", email: "van@drylifeguards.example" },
  cardHint: "This is a demo, and no card is charged. 4242 4242 4242 4242 works; 4000 0000 0000 0002 is refused.",
};
