/** @registry part-of="template-wedding" */
/* The wedding as data: who gets married, what happens when, who is invited, how to get there. Replace WEDDING and HOUSEHOLDS with yours. */
import type { Dress, Look, Outfit } from "./people";
import type { Scene } from "./picture";

export interface Dish {
  id: string;
  name: string;
  line: string;
  /** Offered to children only. */
  child?: boolean;
  /** Ids from `needs` this plate does not suit. */
  notFor?: string[];
}

export interface WeddingEvent {
  id: string;
  /** Short, for a switch: "Friday". */
  tab: string;
  name: string;
  /** ISO day and wall clock at the venue. An `end` before `start` is after midnight. */
  day: string;
  start: string;
  end: string;
  place: string;
  /** Minutes on foot from where the crossing lands. */
  walk: number;
  about: string;
  /** What to put on, as a sentence. The picture shows the same. */
  wear: string;
  dress: Dress;
  scene: Scene;
  /** Everybody else who has said yes so far: the people in the picture. */
  coming: number;
  /** Set when a plate has to be chosen. */
  dishes?: Dish[];
}

export interface Guest {
  id: string;
  /** As on the envelope. For an unnamed plus-one, what to call them until they have a name. */
  name: string;
  /** What the form calls them. */
  short: string;
  /** Comes only when a grown-up of the household does, and may have the children's plate. */
  child?: boolean;
  /** A plus-one: needs a name when they come. */
  open?: boolean;
  look: Look;
}

export interface Household {
  /** On the back of the card. */
  code: string;
  guests: Guest[];
  /** The events they are asked to. */
  events: string[];
}

export interface Reply {
  /** By guest, then event. */
  answers: Record<string, Record<string, "yes" | "no" | undefined>>;
  /** Dish by guest. */
  dishes: Record<string, string | undefined>;
  /** What each guest cannot eat. */
  needs: Record<string, { tags: string[]; other: string } | undefined>;
  /** Names of plus-ones. */
  names: Record<string, string | undefined>;
  email: string;
  note: string;
}

export type Found = { status: "found"; household: Household; reply?: Reply | null } | { status: "several" } | { status: "none" };

export interface Stay {
  name: string;
  line: string;
  /** Price of a night, in words. */
  price: string;
  /** Distance to the party, in words. */
  far: string;
  /** Rooms put aside for guests, until the end of a day. Leave out when there is no block. */
  held?: { rooms: number; until: string };
  full?: boolean;
  phone: string;
  phoneHref: string;
}

export interface Wedding {
  names: readonly [string, string];
  /** Under the names, such as "18 to 20 June 2027, Hasselø". */
  when: string;
  headline: string;
  lead: string;
  timeZone: string;
  /** "Island time": whose clock the times are on. */
  clock: string;
  locale: string;
  /** Last day to answer. It counts until midnight at the venue. */
  deadline: string;
  contact: { name: string; phone: string; phoneHref: string; email: string };
  couple: readonly [Look, Look];
  events: WeddingEvent[];
  /** Things people cannot eat, offered as chips. */
  needs: { id: string; label: string }[];
  travel: {
    title: string;
    lead: string;
    /** "Boats", for a heading. */
    vehicles: string;
    from: string;
    to: string;
    /** Where it lets you off, inside a sentence: "the landing". */
    landing: string;
    /** What it does there: "Lands". */
    lands: string;
    minutes: number;
    /** Sailings on the day of an event. Times under 05:00 in `back` are after midnight. */
    days: { event: string; out: string[]; back: string[] }[];
    legs: { title: string; text: string }[];
  };
  stays: { title: string; lead: string; say: string; list: Stay[] };
  notes: { title: string; text: string }[];
  /** Shown under the field, for a demo that needs names to try. */
  hint?: string;
  /** Said to a household when nobody can come. */
  missed: string;
}

const wear = (fine: Outfit, warm: Outfit, swim: Outfit): Record<Dress, Outfit> => ({ fine, warm, swim });

export const WEDDING: Wedding = {
  names: ["Marit", "Kofi"],
  when: "18 to 20 June 2027, Hasselø",
  headline: "There’s a hole in our picture, and it’s your size.",
  lead: "Everyone in this photograph has said yes. Find your invitation and step in.",
  timeZone: "Europe/Copenhagen",
  clock: "island time",
  locale: "en-GB",
  deadline: "2027-04-30",
  contact: { name: "Marit’s sister Sunniva", phone: "+45 55 50 14 27", phoneHref: "tel:+4555501427", email: "sunniva@maritogkofi.example" },
  couple: [
    { skin: "#f0c6a6", hair: "bob", hairColor: "#c98f3c", pose: "flowers", height: 0.98, wear: wear({ cut: "suit", main: "#fffdf8", second: "#fffdf8" }, { cut: "raincoat", main: "#d9412a", second: "#fffdf8" }, { cut: "bathrobe", main: "#fffdf8", second: "#d9412a" }) },
    { skin: "#6b4129", hair: "crop", hairColor: "#1d1a24", pose: "wave", beard: true, height: 1.05, wear: wear({ cut: "robe", main: "#f0a92b", second: "#2f7a52" }, { cut: "jumper", main: "#fffdf8", second: "#d9412a", hat: "beanie" }, { cut: "trunks", main: "#d9412a", second: "#f0a92b" }) },
  ],
  events: [
    { id: "supper", tab: "Friday", name: "Supper on the quay", day: "2027-06-18", start: "18:30", end: "22:30", place: "The old fish quay", walk: 4, about: "Long tables, smoked mackerel, new potatoes and whoever has a guitar. Nobody makes a speech.", wear: "Warm things. It’s outdoors, on the water, until late.", dress: "warm", scene: "quay", coming: 41 },
    {
      id: "wedding",
      tab: "Saturday",
      name: "The wedding",
      day: "2027-06-19",
      start: "14:00",
      end: "01:00",
      place: "The meadow behind the boathouse",
      walk: 15,
      about: "We say yes at two. Dinner at five in the boathouse, dancing from eight, and a boat home for those who need one.",
      wear: "Your best, whatever that is. The meadow eats thin heels.",
      dress: "fine",
      scene: "meadow",
      coming: 74,
      dishes: [
        { id: "cod", name: "Baked cod", line: "Brown butter, capers, peas from the garden", notFor: ["vegetarian", "vegan", "milk", "fish"] },
        { id: "lamb", name: "Island lamb", line: "Six hours in the pit, with mint and barley", notFor: ["vegetarian", "vegan", "gluten"] },
        { id: "jollof", name: "Jollof and plantain", line: "Kofi’s aunt’s recipe. Vegan, and not shy" },
        { id: "small", name: "The small plate", line: "Meatballs, plain potatoes, cucumber", child: true, notFor: ["vegetarian", "vegan", "gluten", "egg", "milk"] },
      ],
    },
    { id: "swim", tab: "Sunday", name: "Swim and leftovers", day: "2027-06-20", start: "10:30", end: "13:00", place: "The bathing jetty", walk: 9, about: "The water is fourteen degrees. Afterwards there’s coffee, and everything we didn’t finish on Saturday.", wear: "Something to swim in and something to get warm in.", dress: "swim", scene: "jetty", coming: 27 },
  ],
  needs: [
    { id: "vegetarian", label: "Vegetarian" },
    { id: "vegan", label: "Vegan" },
    { id: "gluten", label: "Gluten" },
    { id: "milk", label: "Milk" },
    { id: "egg", label: "Egg" },
    { id: "nuts", label: "Nuts" },
    { id: "fish", label: "Fish" },
    { id: "shellfish", label: "Shellfish" },
  ],
  travel: {
    title: "The boat you need",
    lead: "Hasselø has one ferry and no bridge. The crossing from Sundby takes 35 minutes; you don’t book, you turn up and pay on board.",
    vehicles: "Boats",
    from: "Sundby",
    to: "Hasselø",
    landing: "the landing",
    lands: "Lands",
    minutes: 35,
    days: [
      { event: "supper", out: ["11:10", "14:10", "16:10", "17:20", "18:10"], back: ["19:45", "22:55"] },
      { event: "wedding", out: ["09:40", "11:10", "12:20", "13:10", "15:10"], back: ["18:20", "22:55", "01:20"] },
      { event: "swim", out: ["08:10", "09:20", "10:10"], back: ["12:10", "13:40", "15:40", "17:40"] },
    ],
    legs: [
      { title: "By train", text: "Copenhagen to Sundby takes an hour and fifty, with one change. The platform and the ferry are two minutes apart." },
      { title: "By car", text: "Leave it in Sundby. The harbour car park is free all weekend and the island has eleven parking spaces." },
      { title: "If walking is hard", text: "Tell us in the note. Nils meets every boat with the electric cart, and there’s a ramp to the boathouse." },
    ],
  },
  stays: {
    title: "Where to sleep",
    lead: "The island has 58 beds and we asked for most of them. Book directly with the house.",
    say: "Marit and Kofi’s wedding",
    list: [
      { name: "Hasselø Kro", line: "The inn by the ferry. Breakfast until eleven on Sunday.", price: "1,150 kr a room", far: "12 minutes on foot", held: { rooms: 14, until: "2027-04-01" }, phone: "+45 55 50 11 90", phoneHref: "tel:+4555501190" },
      { name: "The pilots’ house", line: "Bunks, a shared kitchen and the best view. Good with children.", price: "320 kr a bed", far: "6 minutes on foot", held: { rooms: 18, until: "2027-05-15" }, phone: "+45 55 50 12 08", phoneHref: "tel:+4555501208" },
      { name: "The meadow", line: "Bring a tent. There’s a tap, two toilets and no light at all.", price: "Free", far: "You’re already there", phone: "+45 55 50 14 27", phoneHref: "tel:+4555501427" },
      { name: "Lighthouse rooms", line: "Three rooms, taken by the grandparents.", price: "1,400 kr a room", far: "25 minutes on foot", full: true, phone: "+45 55 50 13 33", phoneHref: "tel:+4555501333" },
    ],
  },
  notes: [
    { title: "Children", text: "Come, all of you. There’s a tent with mattresses from seven, and two people we trust in it until midnight." },
    { title: "Presents", text: "We have a kettle. If you want to give something, there’s a jar at the bar for the island’s rescue boat." },
    { title: "Photographs", text: "Not during the ceremony, please. After that, take hundreds and send us the bad ones too." },
    { title: "If it rains", text: "The boathouse holds everybody. Bring the raincoat anyway." },
  ],
  hint: "This is a demo. Try Temi Adebayo, Priya Raman, Hedda Brandt, or Sam Okafor, who shares a name with another guest.",
  missed: "We’ll miss you. Somebody will hold your picture up.",
};

/** Who is invited. Keep a list like this on your server and answer `find` from there; it is here only so the demo works. */
export const HOUSEHOLDS: Household[] = [
  {
    code: "BOAT 417",
    events: ["supper", "wedding", "swim"],
    guests: [
      { id: "temi", name: "Temi Adebayo", short: "Temi", look: { skin: "#7d4e33", hair: "afro", hairColor: "#1d1a24", pose: "wave", wear: wear({ cut: "gown", main: "#1f7a72", second: "#f0c24a" }, { cut: "raincoat", main: "#f0b32e", second: "#2c3350" }, { cut: "swimsuit", main: "#c2417a", second: "#f0c24a" }) } },
      { id: "jonas", name: "Jonas Lind", short: "Jonas", look: { skin: "#f3cdb0", hair: "short", hairColor: "#a5401f", beard: true, glasses: true, pose: "down", height: 1.04, wear: wear({ cut: "suit", main: "#3c4f8f", second: "#3c4f8f" }, { cut: "jumper", main: "#3f7d63", second: "#f1e7d2", hat: "beanie" }, { cut: "towel", main: "#4f78b8", second: "#2c3350" }) } },
      { id: "arlo", name: "Arlo Adebayo Lind", short: "Arlo", child: true, look: { skin: "#a86f49", hair: "curls", hairColor: "#4b2f20", child: true, pose: "wave", height: 1.02, wear: wear({ cut: "shirt", main: "#f3efe6", second: "#b5402c" }, { cut: "dungarees", main: "#d9512f", second: "#9cc3df" }, { cut: "bathrobe", main: "#f0b32e", second: "#b5402c" }) } },
    ],
  },
  {
    code: "BOAT 052",
    events: ["supper", "wedding", "swim"],
    guests: [
      { id: "priya", name: "Priya Raman", short: "Priya", look: { skin: "#a86f49", hair: "long", hairColor: "#1d1a24", pose: "hip", wear: wear({ cut: "drape", main: "#c2417a", second: "#f0b32e" }, { cut: "jumper", main: "#5a4a86", second: "#f0b32e" }, { cut: "bathrobe", main: "#8fb7c9", second: "#fffdf8" }) } },
      { id: "priya-guest", name: "Priya’s guest", short: "Your guest", open: true, look: { skin: "#e8b48f", hair: "fringe", hairColor: "#4b2f20", pose: "down", wear: wear({ cut: "suit", main: "#4c6b4a", second: "#4c6b4a" }, { cut: "raincoat", main: "#d7dbe6", second: "#c4371c" }, { cut: "trunks", main: "#2f5f8a", second: "#f3efe6" }) } },
    ],
  },
  {
    code: "BOAT 208",
    events: ["wedding"],
    guests: [{ id: "hedda", name: "Hedda Brandt", short: "Hedda", look: { skin: "#f3cdb0", hair: "bun", hairColor: "#b9b3b0", glasses: true, pose: "clasp", wear: wear({ cut: "dress", main: "#7d4fa0", second: "#f3cf6b" }, { cut: "jumper", main: "#8a3440", second: "#e9b9a0" }, { cut: "bathrobe", main: "#f1ece2", second: "#4f78b8" }) } }],
  },
  {
    code: "BOAT 331",
    events: ["supper", "wedding", "swim"],
    guests: [{ id: "sam", name: "Sam Okafor", short: "Sam", look: { skin: "#5b3724", hair: "bald", hairColor: "#1d1a24", beard: true, pose: "wave", height: 1.04, wear: wear({ cut: "suit", main: "#8a3440", second: "#8a3440" }, { cut: "dungarees", main: "#3b5a86", second: "#f1e7d2", hat: "cap" }, { cut: "trunks", main: "#e7a52c", second: "#b5402c" }) } }],
  },
  {
    code: "BOAT 340",
    events: ["wedding", "swim"],
    guests: [
      { id: "sam-k", name: "Sam Okafor", short: "Sam", look: { skin: "#7d4e33", hair: "braids", hairColor: "#1d1a24", pose: "hip", wear: wear({ cut: "dress", main: "#e7a52c", second: "#b5402c" }, { cut: "raincoat", main: "#3f7d63", second: "#f0e2b8" }, { cut: "swimsuit", main: "#2f5f8a", second: "#f0b32e", hat: "swimcap" }) } },
      { id: "ruben", name: "Ruben Castellanos", short: "Ruben", look: { skin: "#c98d63", hair: "short", hairColor: "#2a1d1a", pose: "down", wear: wear({ cut: "shirt", main: "#9cc3df", second: "#2c3350" }, { cut: "jumper", main: "#efe6d3", second: "#b5402c" }, { cut: "towel", main: "#d9512f", second: "#2c3350" }) } },
    ],
  },
];
