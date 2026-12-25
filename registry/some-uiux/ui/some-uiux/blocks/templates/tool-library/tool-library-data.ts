/** @registry part-of="template-tool-library" */
/* A made-up library of things, and the shape of the data. Money is in whole units of the currency. Days are "YYYY-MM-DD" on the library's clock, and things only change hands on open days. */
import type { HolidayHours } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

/** The things that things.tsx can draw. */
export type ArtId = "drill" | "level" | "finder" | "ladder" | "saw" | "sander" | "tent" | "stove" | "coolbox" | "press" | "crusher" | "pan" | "sewing" | "carpet" | "hedge" | "loppers" | "stand" | "spanners" | "projector" | "lights" | "table" | "washer" | "steamer" | "cutter";

export interface Thing {
  id: string;
  name: string;
  /** What stands on the label under the hook. Default `name`. */
  label?: string;
  art: ArtId;
  text: string;
  /** What to know before it leaves the shed: size, weight, noise. */
  carry: string;
  /** The longest it can stay out, in days. */
  days: number;
  copies: number;
  /** Shown at the counter before it goes out for the first time. */
  showing?: string;
  /** Other words people type for it, and for what it does. */
  words?: string;
}

export interface Job {
  id: string;
  /** After "I want to". */
  name: string;
  things: { id: string; why: string; optional?: boolean }[];
  /** Used up on the way, sold at the counter. */
  buy: { id: string; name: string; price: number }[];
  tip: string;
}

export interface Tier {
  id: string;
  name: string;
  price: number;
  /** How many things at once. */
  atOnce: number;
  note: string;
}

export interface Library {
  name: string;
  what: string;
  locale: string;
  currency: string;
  timeZone: string;
  headline: string;
  lead: string;
  /** Under the search field: words that find something here. */
  tryHint: string;
  hours: WeeklyHoursRange[];
  holidays: HolidayHours[];
  things: Thing[];
  jobs: Job[];
  tiers: Tier[];
  /** For every open day a thing is late, up to `most`. */
  late: { perDay: number; most: number };
  /** How many times one loan can be renewed. */
  renewals: number;
  /** How far ahead a thing can be reserved, in days. */
  ahead: number;
  /** Paint of the outlines, by day and by night. Default a signal red. */
  paint?: { light: string; dark: string };
  rules: { q: string; a: string }[];
  address: string;
  ways: string;
  contact: { phone?: string; phoneHref?: string; email: string };
  /** Shown where somebody signs in to the demo. */
  signInHint?: string;
}

/** Days somebody has one copy, both included. It hangs again on the next open day, after a look over. */
export interface Booking {
  thing: string;
  from: string;
  to: string;
}

export interface Loan {
  id: string;
  thing: string;
  /** The day it is picked up, and the day it is due. */
  from: string;
  to: string;
  state: "reserved" | "out" | "returned";
  renewed: number;
  /** Late, and this is when they said it comes. */
  promised?: string;
  /** Something is wrong with it. */
  broken?: { what: string; note: string };
  /** For late days, once it is back. Paid at the counter. */
  owed?: number;
}

export interface Member {
  name: string;
  email: string;
  number: string;
  tier: string;
}

export interface Account {
  member: Member;
  loans: Loan[];
}

export const SECOND_SHED: Library = {
  name: "Second Shed",
  what: "A lending library of things in a former bus garage in Hobart",
  locale: "en-AU",
  currency: "AUD",
  timeZone: "Australia/Hobart",
  headline: "What do you need, just once?",
  lead: "This is our wall. A thing that’s home hangs on its hook; a red shape is a thing that somebody has. Pick another day and the wall changes.",
  tryHint: "Try hole, apples or stain.",
  hours: [
    { day: "wed", start: "16:00", end: "19:00" },
    { day: "sat", start: "09:00", end: "13:00" },
  ],
  holidays: [
    { from: "2026-12-26", name: "Boxing Day" },
    { from: "2027-01-02", name: "The volunteers’ day off" },
    { from: "2027-12-25", name: "Christmas Day" },
  ],
  things: [
    { id: "drill", name: "Hammer drill", art: "drill", text: "Goes into brick and concrete as well as wood. Comes in its case with a side handle, a depth stop and wood bits from 3 to 10 mm.", carry: "Fits in a rucksack. Loud: ear muffs are in the case.", days: 7, copies: 3, words: "hole screw brick wall shelf hang picture" },
    { id: "level", name: "Spirit level, 1.2 m", label: "Level", art: "level", text: "Long enough for a shelf or a door frame. The bubble has been right since we last dropped it.", carry: "Awkward on a bicycle, fine on a bus.", days: 7, copies: 1, words: "straight horizontal shelf" },
    { id: "finder", name: "Wall detector", label: "Detector", art: "finder", text: "Slide it over the wall before you drill. It beeps for pipes, live wires and studs, though never bet your life on a beep: turn the circuit off as well.", carry: "Fits in a pocket.", days: 7, copies: 2, words: "stud pipe wire cable wall" },
    { id: "ladder", name: "Stepladder, five steps", label: "Stepladder", art: "ladder", text: "Gets you to a normal ceiling and to the top of most curtains. Stand no higher than the third step from the top.", carry: "1.7 m long folded, 8 kg. Needs a car or a friend.", days: 7, copies: 2, words: "steps ceiling high reach gutter" },
    { id: "hedge", name: "Hedge trimmer", art: "hedge", text: "Battery, 50 cm blade, cuts twigs as thick as a pencil. Two batteries, about forty minutes each.", carry: "In a sheath, 90 cm long.", days: 4, copies: 1, showing: "Five minutes at the counter: how it stops, and how it doesn’t.", words: "garden bush cut" },
    { id: "loppers", name: "Loppers", art: "loppers", text: "For what the trimmer won’t bite: branches up to 4 cm. Clean the blades with a rag before they come back.", carry: "70 cm long.", days: 7, copies: 2, words: "garden branch cut prune" },
    { id: "sander", name: "Orbital sander", label: "Sander", art: "sander", text: "For table tops, doors and floors in very small rooms. The dust goes into a bag, most of it.", carry: "Fits in a shopping bag.", days: 7, copies: 1, words: "wood paint smooth table" },
    { id: "washer", name: "Pressure washer", art: "washer", text: "Paths, bins, boats. Not cars with loose paint and not old brick: it takes the face off.", carry: "24 kg on two wheels. Goes in a boot lying down.", days: 4, copies: 1, showing: "Ten minutes at the counter. It bites.", words: "clean path moss boat driveway" },
    { id: "press", name: "Cider press", art: "press", text: "Beech staves, iron screw, twelve litres of pulp at a time. A wheelbarrow of apples is an afternoon and about forty bottles of juice.", carry: "Two people and a car with folding seats.", days: 4, copies: 1, words: "apple juice fruit autumn" },
    { id: "crusher", name: "Apple crusher", label: "Crusher", art: "crusher", text: "Turns apples into pulp, which is what the press wants. The person who turns the handle gets the first glass.", carry: "Sits on top of the press, 9 kg.", days: 4, copies: 1, words: "apple juice fruit mill" },
    { id: "pan", name: "Preserving pan", label: "Big pan", art: "pan", text: "Nine litres, thick base. Jam, chutney, or forty people’s soup.", carry: "Wear it as a hat on the way home.", days: 7, copies: 1, words: "jam cook soup pot" },
    { id: "tent", name: "Tent for four", art: "tent", text: "For four who like each other, or two and a dog. Twenty minutes to put up, eight once you’ve done it. Bring it back dry: that’s the only thing we ask twice.", carry: "Rucksack size, 6 kg.", days: 14, copies: 2, words: "camp camping sleep holiday" },
    { id: "stove", name: "Camp stove", art: "stove", text: "Two rings, wind guard, folds into a case. Outdoors only, never in the tent.", carry: "Like a laptop, but thicker.", days: 14, copies: 2, words: "camp camping gas cook" },
    { id: "coolbox", name: "Cool box, 32 litres", label: "Cool box", art: "coolbox", text: "Keeps ice until the second evening if you leave it shut. You won’t leave it shut.", carry: "One person empty, two people full.", days: 14, copies: 2, words: "ice camp party picnic esky eski cold" },
    { id: "projector", name: "Projector", art: "projector", text: "For a bed sheet and a dark evening. Has a speaker of its own and one HDMI lead. Waits for no one: start after the sun has gone.", carry: "In a padded bag.", days: 4, copies: 1, words: "film movie party screen" },
    { id: "lights", name: "Festoon lights, 20 m", label: "Festoon", art: "lights", text: "Forty bulbs on one cable, safe in the rain. Six hooks in the bag.", carry: "One crate.", days: 7, copies: 1, words: "party garden string wedding" },
    { id: "table", name: "Trestle table", label: "Trestle", art: "table", text: "1.8 metres, seats eight, folds flat. We have four, and people always want five.", carry: "11 kg each. Roof rack or van.", days: 7, copies: 4, words: "party market seat" },
    { id: "carpet", name: "Carpet cleaner", art: "carpet", text: "Wets, scrubs and sucks it up again. One room takes an hour and has to dry until the evening. Empty the dirty tank outside, not in the sink.", carry: "18 kg on wheels, takes the bus.", days: 4, copies: 1, words: "stain rug clean dog wine" },
    { id: "steamer", name: "Wallpaper steamer", label: "Steamer", art: "steamer", text: "Hold the plate on the paper, count to ten, scrape. The seventies come off in sheets.", carry: "Fits in a bucket, and comes in one.", days: 7, copies: 1, words: "wall strip paper decorate" },
    { id: "cutter", name: "Tile cutter", art: "cutter", text: "Straight cuts in tiles up to 60 cm. Score once, press once. Practise on one you hate.", carry: "80 cm long, 7 kg.", days: 7, copies: 1, words: "bathroom kitchen floor" },
    { id: "sewing", name: "Sewing machine", label: "Sewing", art: "sewing", text: "Straight, zigzag, buttonholes. Threaded in blue; please leave it threaded for the next person.", carry: "9 kg with a handle. Set it down gently.", days: 14, copies: 2, showing: "Ten minutes at the counter if you’ve never threaded one.", words: "curtain hem clothes mend fabric" },
    { id: "stand", name: "Bike repair stand", label: "Bike stand", art: "stand", text: "Holds the bike at the height of your hands and not of your shoes.", carry: "Folds to 1 m, 5 kg.", days: 7, copies: 1, words: "bicycle gears brakes repair" },
    { id: "spanners", name: "Bike tool roll", label: "Bike tools", art: "spanners", text: "Hex keys, cone spanners, chain tool, tyre levers. Eighteen pieces, and there’s a drawing of what goes where, because we’ve met people.", carry: "Rolls up like a sleeping cat.", days: 7, copies: 2, words: "bicycle chain spanner wrench tyre repair" },
    { id: "saw", name: "Panel saw", art: "saw", text: "The one your grandfather had, only sharp. Cuts on the push.", carry: "In a cardboard sleeve.", days: 7, copies: 2, words: "wood cut board" },
  ],
  jobs: [
    {
      id: "shelf",
      name: "put up a shelf",
      things: [
        { id: "drill", why: "For the holes" },
        { id: "finder", why: "So that you don’t drill into a pipe" },
        { id: "level", why: "So that the marbles stay on it" },
        { id: "ladder", why: "If it goes above your head", optional: true },
      ],
      buy: [{ id: "bit", name: "Masonry bit, 6 mm", price: 3 }, { id: "plugs", name: "Ten wall plugs and screws", price: 2 }],
      tip: "Knock on the wall first. Hollow wants a different plug from brick, and we have both.",
    },
    {
      id: "apples",
      name: "press apples",
      things: [
        { id: "crusher", why: "Whole apples don’t press" },
        { id: "press", why: "Twelve litres of pulp at a time" },
        { id: "pan", why: "To catch the juice, and to heat it", optional: true },
      ],
      buy: [{ id: "bag", name: "Pressing bag", price: 6 }],
      tip: "Leave out the ones with mould. Juice keeps three days in the fridge unless you heat it to 75°C.",
    },
    {
      id: "camping",
      name: "go camping",
      things: [
        { id: "tent", why: "For up to four" },
        { id: "stove", why: "Two rings, outdoors" },
        { id: "coolbox", why: "Ice until the second evening" },
      ],
      buy: [{ id: "gas", name: "Gas cartridge", price: 9 }],
      tip: "Put the tent up once in the park. It’s a bad thing to learn at night.",
    },
    {
      id: "hedge",
      name: "tame a hedge",
      things: [
        { id: "hedge", why: "For everything thin" },
        { id: "loppers", why: "For everything thick" },
        { id: "ladder", why: "For everything high", optional: true },
      ],
      buy: [],
      tip: "Look for nests first. If there’s one, the hedge can wait until autumn.",
    },
    {
      id: "carpet",
      name: "save a carpet",
      things: [{ id: "carpet", why: "Wets, scrubs and sucks it up" }],
      buy: [{ id: "soap", name: "Carpet shampoo, one room", price: 8 }],
      tip: "Try a corner that nobody sees, and open the windows before you start.",
    },
    {
      id: "wallpaper",
      name: "strip wallpaper",
      things: [
        { id: "steamer", why: "Steam does the work" },
        { id: "ladder", why: "The top strip comes first" },
        { id: "sander", why: "For the woodwork, while you’re at it", optional: true },
      ],
      buy: [{ id: "scraper", name: "Scraper blade", price: 4 }],
      tip: "Houses from before 1970 may have lead in the paint. Don’t sand it dry; ask us for a test strip.",
    },
    {
      id: "party",
      name: "have forty people round",
      things: [
        { id: "table", why: "Seats eight" },
        { id: "lights", why: "Twenty metres" },
        { id: "coolbox", why: "The fridge is full already" },
        { id: "projector", why: "For the late ones", optional: true },
      ],
      buy: [],
      tip: "Tell the neighbours, or better, invite them.",
    },
    {
      id: "bike",
      name: "fix a bike",
      things: [
        { id: "stand", why: "Saves your back" },
        { id: "spanners", why: "Eighteen pieces, all of them" },
      ],
      buy: [{ id: "lube", name: "Chain oil, small bottle", price: 5 }],
      tip: "On Saturdays at ten somebody at the shed knows about gears.",
    },
    {
      id: "curtains",
      name: "sew curtains",
      things: [
        { id: "sewing", why: "Goes through two layers of canvas" },
        { id: "ladder", why: "To hang them", optional: true },
      ],
      buy: [{ id: "needles", name: "Five needles", price: 4 }],
      tip: "Wash the cloth before you cut it. It shrinks once, and it should do it now.",
    },
  ],
  tiers: [
    { id: "low", name: "Low income", price: 20, atOnce: 4, note: "We don’t ask for proof." },
    { id: "house", name: "One household", price: 60, atOnce: 4, note: "Everybody at your address." },
    { id: "more", name: "Household and a bit", price: 90, atOnce: 8, note: "Pays for a low-income card as well." },
  ],
  late: { perDay: 2, most: 20 },
  renewals: 2,
  ahead: 84,
  rules: [
    { q: "Picking up", a: "Come when we’re open, take it off its hook and tell the person at the counter. We hold it until closing on the day you chose." },
    { q: "Bringing back", a: "Clean, dry, and on any open day up to the date on the slip. It’s back on the hook the next open day, once somebody has looked it over." },
    { q: "Keeping it longer", a: "Renew twice for nothing, as long as nobody has asked for it after you. The page tells you at once." },
    { q: "Late", a: "$2 for every day we’re open and it isn’t here, never more than $20. Nothing else goes out on your card until it’s back. Tell us when it’s coming, because somebody may be standing here for it." },
    { q: "Broken", a: "Things wear out, and that’s our cost. Stop using it, tell us what happened, bring all the pieces. If you ran it over, we’ll talk." },
    { q: "Never used one?", a: "Things that bite come with a few minutes at the counter the first time. They say so on the label." },
  ],
  address: "Bay 4, the old bus garage, Tannery Lane, Hobart",
  ways: "Through the blue door beside the bicycle racks. Park in the lane while you load; the neighbours are used to it.",
  contact: { phone: "(03) 5550 0126", phoneHref: "tel:+61355500126", email: "hello@secondshed.example" },
  signInHint: "This is a demo: card 2208 with ines@mail.example has three things on it.",
};

/* ── The demo's book ── */

/** The card that opens in the demo: one thing out, one late, one on hold. `days` are open days around today, `before` it and `from` it. */
export const demoAccount = (before: readonly string[], from: readonly string[]): Account => ({
  member: { name: "Ines Farrugia", email: "ines@mail.example", number: "2208", tier: "house" },
  loans: [
    { id: "L-3391", thing: "sewing", from: before.at(-5) ?? before[0]!, to: before.at(-2) ?? before[0]!, state: "out", renewed: 0 },
    { id: "L-3406", thing: "drill", from: before.at(-1)!, to: from[1]!, state: "out", renewed: 0 },
    { id: "L-3412", thing: "tent", from: from[2]!, to: from[5]!, state: "reserved", renewed: 0 },
  ],
});


/** What other people have and have asked for: the same for the same dates, whatever day you look. `opens` are the open days since DEMO_START, and what ended before `from` is left out. */
export const DEMO_START = "2026-06-01";
export function demoBookings(lib: Pick<Library, "things">, opens: readonly string[], from: string): Booking[] {
  return lib.things.flatMap((thing, t) =>
    Array.from({ length: thing.copies }, (_, copy) => copy).flatMap((copy) => {
      const out: Booking[] = [];
      const reach = Math.max(1, Math.min(4, Math.round(thing.days / 3.5)));
      let last = -1;
      for (const [i, day] of opens.entries()) {
        if (i <= last || i === opens.length - 1) continue;
        const n = Math.imul(Number(day.replaceAll("-", "")) + t * 7717 + copy * 104729, 2654435761) >>> 16;
        if (n % 100 >= 15) continue;
        last = Math.min(opens.length - 1, i + 1 + (n % reach));
        if (opens[last]! >= from) out.push({ thing: thing.id, from: day, to: opens[last]! });
      }
      return out;
    }),
  );
}
