/** @registry part-of="template-sea-bath" */
/* Everything the page says, and a made-up bath to start from: a sauna on a harbour wall in the west of Scotland, with eleven steps down to the sea. */

/** One part of the tide: it comes back every `hours`, lifts the sea by `lift` metres, and was at its highest `at` (UTC). */
export interface TidePart {
  hours: number;
  lift: number;
  at: string;
}
export interface Tide {
  /** The sea with no tide at all, in metres above the zero of the tables. */
  mean: number;
  parts: TidePart[];
}

/** What the water is like while up to this many steps are under it. In order, the last one with all of them. */
export interface SeaState {
  upTo: number;
  name: string;
  text: string;
  /** People in cold water for the first time may come. */
  first?: boolean;
  /** Nobody is let in, and why: the sea has gone, or it breaks over the wall. */
  shut?: string;
}

export interface Extra {
  id: string;
  name: string;
  detail: string;
  /** For one, in the smallest unit of the currency. */
  price: number;
}

export interface Round {
  kind: "heat" | "sea" | "rest";
  minutes: number;
  name: string;
  text: string;
}

export interface LogEntry {
  id: string;
  name: string;
  /** "Sun 27 Dec, 8 steps". */
  when: string;
  /** 0 to 4, in the words of `moods`. */
  mood: number;
  text: string;
}

export interface Bath {
  name: string;
  what: string;
  /** The headline, line by line, the longest first: the steps come down beside it. */
  headline: string[];
  lead: string;
  address: string;
  /** For the light: where the sun is. */
  at: { lat: number; lon: number };
  timeZone: string;
  locale: string;
  currency: string;
  contact: { phone?: string; email: string };
  /** `foot` is the lowest step in metres on the tables' scale, `rise` the height of one. */
  steps: { count: number; rise: number; foot: number };
  tide: Tide;
  sea: SeaState[];
  /** `inSea` says when people are in the water, in minutes from the start. */
  session: { minutes: number; inSea: [number, number]; places: number };
  /** Start times by weekday, Sunday first. */
  times: string[][];
  closed: { from: string; to: string; why: string }[];
  /** Days that can be booked, today included. */
  ahead: number;
  /** For one person, in the smallest unit of the currency. */
  price: number;
  extras: Extra[];
  /** Hours before the start: cancelling gives everything back until `free`, another session is possible until `move`. */
  terms: { free: number; move: number };
  /** Said beside the card field. */
  cardHint?: string;
  rounds: Round[];
  sauna: { title: string; text: string; facts: { label: string; value: string }[]; photo?: { src: string; alt: string; caption: string } };
  year: { points: string[]; water: number[]; air: number[]; swimmers: number[]; text: string };
  moods: string[];
  log: LogEntry[];
  bring: string[];
  /** Said to somebody who has booked: when to come, which door. */
  arrive?: string;
  /** Said of a session after sunset or before dawn. */
  dark?: string;
  rules: { title: string; text: string }[];
  ways: { how: string; text: string }[];
}

/** Places that are gone in one session. */
export interface Taken {
  day: string;
  time: string;
  places: number;
}

export interface Booking {
  reference: string;
  day: string;
  time: string;
  people: number;
  /** Somebody is in cold water for the first time. */
  first: boolean;
  /** How many of each extra, by its id. */
  extras: Record<string, number>;
  name: string;
  email: string;
  total: number;
  /** Cancelled, with what goes back to the card. */
  cancelled?: { back: number };
}

const ALL_DAY = ["07:00", "08:30", "10:00", "11:30", "13:00", "14:30", "16:00", "17:30", "19:00"];

export const ELEVEN: Bath = {
  name: "Eleven Steps",
  what: "Sea bath and sauna on the harbour wall at Port Skerrow",
  headline: ["Eleven steps", "down to", "the sea."],
  lead: "A wood-fired sauna on the harbour wall, and a stone stair straight into the water. The tide decides how much of the stair you get, so we sell the sessions by it.",
  address: "The Ice House, North Quay, Port Skerrow",
  at: { lat: 55.4, lon: -5.1 },
  timeZone: "Europe/London",
  locale: "en-GB",
  currency: "GBP",
  contact: { phone: "01632 960 411", email: "wall@elevensteps.example" },
  steps: { count: 11, rise: 0.28, foot: 0.6 },
  tide: {
    mean: 2,
    parts: [
      { hours: 12.4206, lift: 1.15, at: "2027-01-09T12:40:00Z" },
      { hours: 12, lift: 0.32, at: "2027-01-09T12:40:00Z" },
      { hours: 12.6583, lift: 0.18, at: "2027-01-09T12:40:00Z" },
    ],
  },
  sea: [
    { upTo: 0, name: "The sea is out", text: "From the foot of it, it’s thirty metres over wet sand to your knees. A walk, a splash and back up to the heat.", first: true },
    { upTo: 2, name: "Knee water", text: "On the last step the sea is between your shins and your knees. Sit down on it and it’s round your middle, which is plenty in winter.", first: true },
    { upTo: 5, name: "Waist water", text: "You can stand on the last step with the sea at your waist or your chest. Nobody has to swim.", first: true },
    { upTo: 8, name: "Swimming water", text: "Walk in as far as you like and swim off from there. The last steps can be over your head.", first: true },
    { upTo: 11, name: "Deep water", text: "Most of the stair is under, and the last step is well over two metres down. For people who swim well.", first: false },
  ],
  session: { minutes: 75, inSea: [25, 50], places: 10 },
  // Mondays start late: somebody has to scrub the benches.
  times: [ALL_DAY, ALL_DAY.slice(5), ALL_DAY, ALL_DAY, ALL_DAY, ALL_DAY, ALL_DAY],
  closed: [{ from: "2026-12-25", to: "2026-12-26", why: "Shut for Christmas. The steps are still there." }],
  ahead: 14,
  price: 1400,
  extras: [
    { id: "robe", name: "Changing robe", detail: "Fleece-lined, and dry", price: 500 },
    { id: "boots", name: "Boots and gloves", detail: "Neoprene, for the first weeks", price: 400 },
  ],
  terms: { free: 12, move: 2 },
  cardHint: "This is a demo: no card is charged. 4242 4242 4242 4242 is a number that works.",
  rounds: [
    { kind: "rest", minutes: 10, name: "Change", text: "A warm shower, a hook with your name on it." },
    { kind: "heat", minutes: 15, name: "Heat", text: "First round, low bench if you’re new." },
    { kind: "sea", minutes: 5, name: "Sea", text: "Down the stair, with one of us beside you." },
    { kind: "heat", minutes: 15, name: "Heat", text: "Second round. It feels different now." },
    { kind: "sea", minutes: 5, name: "Sea", text: "As long as you like, up to about five minutes." },
    { kind: "heat", minutes: 10, name: "Heat", text: "Last ten, with birch if you want it." },
    { kind: "rest", minutes: 15, name: "Tea", text: "Get dressed before you feel cold, not after." },
  ],
  sauna: {
    title: "One window, and you’ll want to wipe it.",
    text: "Ten people fit on two benches, facing the harbour. The stove burns ash and birch from up the road, and somebody feeds it from half past five in the morning.",
    facts: [
      { label: "Top bench", value: "88°C" },
      { label: "Low bench", value: "64°C" },
      { label: "Door to first step", value: "9 paces" },
    ],
    photo: { src: "/demo/workspace/harbour-morning.webp", alt: "Old wooden boats tied up along a stone quay, with mist on the harbour", caption: "From the top bench, a little after eight." },
  },
  year: {
    points: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    water: [7.6, 6.9, 7.1, 8.2, 10.1, 12.4, 13.9, 14.6, 13.8, 12.2, 10.3, 8.7],
    air: [5.1, 5.3, 6.6, 8.6, 11.4, 13.7, 15.2, 15.1, 13.3, 10.4, 7.5, 5.6],
    swimmers: [61, 58, 49, 44, 41, 38, 43, 47, 45, 52, 57, 66],
    text: "We hang a thermometer off the ninth step and read it at noon. More people come in the dark months, and nobody has ever explained that to us.",
  },
  moods: ["Never again", "Bracing", "Good", "Very good", "One more round"],
  log: [
    { id: "l1", name: "Oona", when: "Wed 30 Dec, 7 steps", mood: 4, text: "Went in swearing, came out singing. The seal was not impressed by either." },
    { id: "l2", name: "Callum and Bas", when: "Tue 29 Dec, 3 steps", mood: 3, text: "Bas can’t swim. He sat on the last step like a king for four minutes." },
    { id: "l3", name: "Rukhsana", when: "Sun 27 Dec, 10 steps", mood: 1, text: "Swell at the wall and I only did one round. The tea was the best part, honestly." },
  ],
  bring: ["Swimming things", "Two towels: one to sit on, one for after", "A hat that can get wet"],
  arrive: "Come ten minutes early; the door is the blue one.",
  dark: "It’s dark then; the lamps on the wall are lit.",
  rules: [
    { title: "Somebody is always on the stair", text: "With a throw line and a flask. If they say out, it’s out." },
    { title: "Not for everybody", text: "If you’re pregnant, or your heart or blood pressure is being treated, ask your doctor first. Nobody goes in after a drink." },
    { title: "From sixteen", text: "Younger ones come on Sundays at 11:30, with a grown-up each, when there are three to eight steps." },
    { title: "Without the stair", text: "The sauna has no threshold and a bench at chair height. There’s a hoist by the slip; ring the day before and we’ll have it out." },
  ],
  ways: [
    { how: "Train", text: "Port Skerrow is the end of the line. Walk towards the masts for six minutes." },
    { how: "Car", text: "Park at the fish market, free after two. The quay itself is for boats." },
    { how: "Bike", text: "There are rings in the wall behind the ice house, out of the spray." },
  ],
};

/** A made-up book for `bath`: the same day always has the same places taken, weekends and lunch more of them. */
export function demoTaken(bath: Bath, days: readonly string[]): Taken[] {
  return days.flatMap((day) => {
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
    return (bath.times[weekday] ?? []).flatMap((time) => {
      let n = 2166136261;
      for (const c of `${bath.name}${day}${time}`) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
      n = Math.imul(n ^ (n >>> 13), 0x5bd1e995);
      const roll = ((n ^ (n >>> 15)) >>> 0) / 4294967296;
      const busy = weekday === 0 || weekday === 6 ? 0.45 : 0.1;
      const places = Math.min(bath.session.places, Math.floor((roll * 0.85 + busy * roll + 0.05) * bath.session.places));
      return places ? [{ day, time, places }] : [];
    });
  });
}
