/** @registry part-of="template-restaurant" */
/* Everything the restaurant page says: one restaurant with its fire, menu, hours, map and long table. Replace RESTAURANT with yours. */
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

export type Diet = "vegan" | "vegetarian";
export type Allergen = "gluten" | "dairy" | "egg" | "nuts" | "fish" | "shellfish" | "sesame" | "soy";

export interface Dish {
  id: string;
  name: string;
  /** What is on the plate, in the kitchen's words. */
  line: string;
  price: number;
  diet?: Diet;
  contains?: Allergen[];
  /** First minute it can leave the kitchen, "HH:MM". Left out: from opening. */
  from?: string;
  /** Last order, "HH:MM". Left out: until the kitchen closes. */
  until?: string;
  soldOut?: boolean;
}

export interface MenuSection {
  id: string;
  title: string;
  /** One line under the title: how this part of the menu is cooked. */
  note: string;
  dishes: Dish[];
}

export interface FireStage {
  name: string;
  /** The stage as it reads after "The hearth is at about 490°C, ": "down to embers". */
  says: string;
  from: string;
  until: string;
}

/** The fire through one service. */
export interface Fire {
  /** Readings as [time, degrees], in order. The page draws a smooth curve through them. */
  readings: [time: string, degrees: number][];
  /** What the cooks call each part of it, left to right. */
  stages: FireStage[];
}

export interface Closure {
  /** ISO days, both included. */
  from: string;
  to: string;
  reason: string;
}

export interface StreetMap {
  viewBox: string;
  /** Filled water, as SVG paths. */
  water?: string[];
  /** Filled parks. */
  green?: string[];
  streets: { d: string; width: number }[];
  labels: { x: number; y: number; text: string; rotate?: number; water?: boolean }[];
  pin: { x: number; y: number };
  /** Said to screen readers in place of the drawing. */
  alt: string;
}

export interface Restaurant {
  name: string;
  headline: string;
  lead: string;
  /** IANA zone of the restaurant. Opening hours, slots and "tonight" are all read on this clock. */
  timeZone: string;
  locale: string;
  currency: string;
  phone: string;
  phoneHref: string;
  /** ISO country the phone field starts on. */
  phoneCountry: string;
  email: string;
  /** What this service is called when it is today: "Tonight", "Today". */
  today: string;
  /** The source of heat, as it reads in a sentence: "The hearth", "The oven". */
  heat: string;
  fire: Fire;
  hours: WeeklyHoursRange[];
  closures?: Closure[];
  /** Start times you can reserve, "HH:MM", in order. Past midnight keep counting, "24:30": it is still that evening's service. The fire and the dishes read times the same way. */
  seatings: string[];
  /** How long after sitting down a table can still order, in minutes. Decides which dishes a start time gets. */
  orderWindow: number;
  /** Largest party the reservation form takes; bigger ones go to the long table. */
  maxParty: number;
  /** How far ahead the book is open, in days. */
  daysAhead: number;
  menu: MenuSection[];
  menuNote: string;
  address: string[];
  directions: { by: string; how: string }[];
  map: StreetMap;
  longTable: {
    title: string;
    text: string;
    facts: [term: string, detail: string][];
    min: number;
    max: number;
    pricePerHead: number;
  };
  smallPrint: string;
  /** The page's own labels and sentences, where yours differ from RESTAURANT_WORDS. */
  words?: Partial<RestaurantWords>;
}

/** One start time on one day. `left` is how many tables are free for that party; 0 is full. */
export interface Seating {
  time: string;
  left: number;
}

export interface Reservation {
  /** ISO day on the restaurant's calendar. */
  day: string;
  time: string;
  party: number;
  name: string;
  /** E.164. */
  phone: string;
  note: string;
}

/** One start time as the page draws it: `past` when it has gone by today, which is not the same as full. */
export interface Slot extends Seating {
  past?: boolean;
}

/** Every label, sentence and message the page adds around your data. Set the ones you want to change in `restaurant.words`. */
export interface RestaurantWords {
  nav: string;
  navMenu: string;
  navReserve: string;
  navFindUs: string;
  openUntil: (time: string) => string;
  closedNow: string;
  opens: (when: string, time: string) => string;
  whenToday: string;
  whenTomorrow: string;
  degrees: (n: number) => string;
  sitDownAt: string;
  earlier: string;
  later: string;
  stageUntil: (time: string | null) => string;
  fireLine: (heat: string, degrees: string, says: string) => string;
  dishCount: (on: number, of: number, filtered: boolean) => string;
  dishCountShort: (on: number, of: number) => string;
  timeFull: (time: string, instead: string | null) => string;
  timePast: (time: string, instead: string | null) => string;
  moveTo: (time: string) => string;
  reserveTime: (time: string) => string;
  reserveOtherDay: string;
  seeMenu: string;
  menuTitle: (day: string, isToday: boolean) => string;
  /** Under the menu's title. `written` is false for days after the next service. */
  menuDay: (day: string, written: boolean) => string;
  diet: string;
  everything: string;
  vegetarian: string;
  vegan: string;
  leaveOut: string;
  allergens: Record<Allergen, string>;
  contains: (allergens: string[]) => string;
  containsNone: string;
  soldOut: (day: string) => string;
  lastOrder: (time: string) => string;
  readyFrom: (time: string) => string;
  sitDownFor: (time: string) => string;
  nothingTitle: string;
  nothingText: (phone: string) => string;
  wholeMenu: string;
  reserveTitle: string;
  changeTitle: string;
  closedOn: (weekdays: string[]) => string;
  closure: (reason: string, from: string, to: string | null) => string;
  people: string;
  fewerPeople: string;
  morePeople: string;
  moreThan: (max: number) => string;
  takeLongTable: (title: string) => string;
  startTimes: string;
  full: string;
  past: string;
  yours: string;
  oneLeft: string;
  readingBook: string;
  bookError: string;
  tryAgain: string;
  dayFull: (party: number) => string;
  /** After looking ahead: how the search for a free day ended. */
  noFreeDay: (days: number, phone: string) => string;
  findError: string;
  findDay: string;
  noDays: (phone: string) => string;
  name: string;
  phone: string;
  phoneHint: string;
  note: string;
  notePlaceholder: string;
  needTime: string;
  needName: string;
  needPhone: string;
  shortPhone: string;
  summary: (party: number, day: string, time: string) => string;
  noSummary: string;
  refused: (phone: string) => string;
  submit: string;
  save: string;
  keep: string;
  bookedTitle: (day: string, firstName: string) => string;
  bookedText: (time: string, heat: string, degrees: string) => string;
  change: string;
  cancel: string;
  cancelTitle: string;
  cancelText: (day: string, time: string) => string;
  cancelConfirm: string;
  cancelKeep: string;
  cancelling: string;
  cancelled: string;
  docketLabel: string;
  docket: { table: string; day: string; time: string; fire: string; name: string; phone: string; note: string };
  docketTable: (party: number) => string;
  cancelledTitle: string;
  cancelledText: string;
  again: string;
  copyAddress: string;
  hours: string;
  hoursToday: string;
  closed: string;
  range: (start: string, end: string) => string;
  ring: string;
  gettingHere: string;
  places: string;
  fewerPlaces: string;
  morePlaces: string;
  tableLaid: (guests: number) => string;
  perHead: string;
  totalFor: (guests: number) => string;
  askDate: string;
  mailSubject: (title: string, guests: number) => string;
  mailBody: (title: string, guests: number) => string;
}

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

export const RESTAURANT_WORDS: RestaurantWords = {
  nav: "Main",
  navMenu: "Menu",
  navReserve: "Reserve",
  navFindUs: "Find us",
  openUntil: (time) => `Open now, until ${time}`,
  closedNow: "Closed for now",
  opens: (when, time) => `Closed now. Opens ${when} at ${time}`,
  whenToday: "today",
  whenTomorrow: "tomorrow",
  degrees: (n) => `${n}°C`,
  sitDownAt: "Sit down at",
  earlier: "Earlier",
  later: "Later",
  stageUntil: (time) => (time ? `until ${time}` : "until we close"),
  fireLine: (heat, degrees, says) => `${heat} is at about ${degrees}${says && `, ${says}`}.`,
  dishCount: (on, of, filtered) => (of === 0 ? "No dish fits what you left out." : `${on} of ${of} ${filtered ? "matching " : ""}${of === 1 ? "dish" : "dishes"} ${on === 1 ? "is" : "are"} on for a table that sits down then.`),
  dishCountShort: (on, of) => `${on} of ${of} on`,
  timeFull: (time, instead) => `${time} is fully booked${instead ? `; ${instead} has room` : " and so is the rest of the day"}.`,
  timePast: (time, instead) => `${time} has gone by${instead ? `; ${instead} has room` : " and nothing later is free"}.`,
  moveTo: (time) => `Move to ${time}`,
  reserveTime: (time) => `Reserve ${time}`,
  reserveOtherDay: "Reserve another day",
  seeMenu: "See the menu",
  menuTitle: (day, isToday) => (isToday ? `${day}’s menu` : `The menu, ${day}`),
  menuDay: (day, written) => (written ? `${day}.` : `${day}. The menu may change by a dish or two before then.`),
  diet: "Diet",
  everything: "Everything",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  leaveOut: "Leave out",
  allergens: { gluten: "Gluten", dairy: "Dairy", egg: "Egg", nuts: "Nuts", fish: "Fish", shellfish: "Shellfish", sesame: "Sesame", soy: "Soy" },
  contains: (allergens) => `Contains ${allergens.join(", ").toLowerCase()}.`,
  containsNone: "None of the listed allergens.",
  soldOut: (day) => `Sold out ${day}.`,
  lastOrder: (time) => `Last order is ${time}.`,
  readyFrom: (time) => `Ready from ${time}.`,
  sitDownFor: (time) => `Sit down at ${time} for it`,
  nothingTitle: "Nothing on this menu fits all of that.",
  nothingText: (phone) => `Ring us on ${phone} and ask what the kitchen can do.`,
  wholeMenu: "Show the whole menu",
  reserveTitle: "Reserve a table",
  changeTitle: "Change your table",
  closedOn: (weekdays) => `Closed ${list(weekdays.map((d) => `${d}s`))}.`,
  closure: (reason, from, to) => `${reason}, ${from}${to ? ` to ${to}` : ""}.`,
  people: "People",
  fewerPeople: "One person fewer",
  morePeople: "One person more",
  moreThan: (max) => `${max + 1} or more?`,
  takeLongTable: (title) => `Take ${title.toLowerCase()}`,
  startTimes: "Start times",
  full: "full",
  past: "gone",
  yours: "yours",
  oneLeft: "1 left",
  readingBook: "Reading the book for this day",
  bookError: "We could not read the book for this day. Your details are still here.",
  tryAgain: "Try again",
  dayFull: (party) => `Every table for ${party} is taken that day.`,
  noFreeDay: (days, phone) => `Nothing in the next ${days} days either. Ring ${phone} and we will look with you.`,
  findError: "We could not read the days after it. Try again in a moment.",
  findDay: "Find the next free day",
  noDays: (phone) => `There is no open day in the book right now. Ring ${phone} to hear when we are back.`,
  name: "Name",
  phone: "Phone",
  phoneHint: "We only ring if something changes.",
  note: "Anything we should know",
  notePlaceholder: "An allergy, a pram, a birthday",
  needTime: "Choose a time that still has a table.",
  needName: "We need a name to put on the table.",
  needPhone: "We need a number, in case something changes.",
  shortPhone: "That number looks too short.",
  summary: (party, day, time) => `Table for ${party}, ${day} at ${time}.`,
  noSummary: "Choose a day and a time that still has a table.",
  refused: (phone) => `The book did not answer. Try again, or ring ${phone}.`,
  submit: "Reserve the table",
  save: "Save the change",
  keep: "Keep it as it was",
  bookedTitle: (day, firstName) => `See you ${day}, ${firstName}.`,
  bookedText: (time, heat, degrees) => `Come at ${time}. ${heat} will be at about ${degrees} by then.`,
  change: "Change it",
  cancel: "Cancel it",
  cancelTitle: "Give the table back?",
  cancelText: (day, time) => `${day} at ${time} goes to the next person who asks.`,
  cancelConfirm: "Cancel the table",
  cancelKeep: "Keep it",
  cancelling: "Cancelling",
  cancelled: "Cancelled",
  docketLabel: "Your reservation",
  docket: { table: "Table", day: "Day", time: "Time", fire: "Fire", name: "Name", phone: "Phone", note: "Note" },
  docketTable: (party) => `for ${party}`,
  cancelledTitle: "Cancelled. Thank you for saying.",
  cancelledText: "The table is back in the book.",
  again: "Reserve another day",
  copyAddress: "Copy address",
  hours: "Hours",
  hoursToday: "(today)",
  closed: "Closed",
  range: (start, end) => `${start} to ${end}`,
  ring: "Ring",
  gettingHere: "Getting here",
  places: "Places to lay",
  fewerPlaces: "One place fewer",
  morePlaces: "One place more",
  tableLaid: (guests) => `The table laid for ${guests}`,
  perHead: "a head",
  totalFor: (guests) => `for ${guests}`,
  askDate: "Ask for a date",
  mailSubject: (title, guests) => `${title} for ${guests}`,
  mailBody: (title, guests) => `Hello,\n\nWe would like ${title.toLowerCase()} for ${guests} people.\n\nDate:\nAllergies:\nPhone:\n`,
};

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};

/** A made-up reservation book: the same answer for the same day, busier at eight and at weekends. Replace it with a call to yours. */
export async function demoSeatings(day: string, party: number, times: readonly string[]): Promise<Seating[]> {
  await new Promise((r) => setTimeout(r, 380));
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  const weekend = weekday === 5 || weekday === 6;
  const middle = (times.length - 1) / 2;
  return times.map((time, i) => {
    const rush = 1 - Math.abs(i - middle) / (middle + 1);
    const free = 4.6 * hash(`${day} ${time}`) - rush * (weekend ? 2.6 : 1.3) - Math.max(0, party - 4) * 0.45 + 0.4;
    return { time, left: Math.max(0, Math.min(4, Math.round(free))) };
  });
}

export const RESTAURANT: Restaurant = {
  name: "Rescaldo",
  headline: "One fire a night. What you eat depends on when you sit down.",
  lead: "We light a single load of oak at five and never add to it. Squid and steak go over the flame, turbot waits for the embers, and the best thing we do with a celeriac needs the ash at ten.",
  timeZone: "Europe/Lisbon",
  locale: "en-GB",
  currency: "EUR",
  phone: "+351 220 555 148",
  phoneHref: "tel:+351220555148",
  phoneCountry: "PT",
  email: "mesa@rescaldo.example",
  today: "Tonight",
  heat: "The hearth",
  fire: {
    readings: [
      ["17:00", 40],
      ["17:25", 360],
      ["17:50", 610],
      ["18:20", 650],
      ["19:00", 570],
      ["19:45", 455],
      ["20:30", 370],
      ["21:15", 300],
      ["22:00", 235],
      ["23:00", 170],
      ["23:30", 145],
    ],
    stages: [
      { name: "Flame", says: "all flame", from: "17:50", until: "19:30" },
      { name: "Embers", says: "down to embers", from: "19:30", until: "21:30" },
      { name: "Ash", says: "down to ash", from: "21:30", until: "23:30" },
    ],
  },
  hours: [
    { day: "wed", start: "18:00", end: "23:30" },
    { day: "thu", start: "18:00", end: "23:30" },
    { day: "fri", start: "18:00", end: "00:30" },
    { day: "sat", start: "18:00", end: "00:30" },
    { day: "sun", start: "18:00", end: "23:30" },
  ],
  closures: [
    { from: "2026-12-24", to: "2026-12-25", reason: "Closed for Christmas" },
    { from: "2027-01-01", to: "2027-01-01", reason: "Closed on New Year’s Day" },
  ],
  seatings: ["18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30", "22:00"],
  orderWindow: 60,
  maxParty: 8,
  daysAhead: 60,
  menu: [
    {
      id: "cold",
      title: "While it catches",
      note: "Nothing here has been near the fire tonight, except the bread.",
      dishes: [
        { id: "bread", name: "Hearth bread", line: "Baked in last night’s ash, with smoked butter", price: 4.5, diet: "vegetarian", contains: ["gluten", "dairy"] },
        { id: "oysters", name: "Three oysters", line: "From the Ria, green apple and cider vinegar", price: 12, contains: ["shellfish"] },
        { id: "mackerel", name: "Cured mackerel", line: "Cucumber, dill oil, rye crumbs", price: 11, contains: ["fish", "gluten"] },
        { id: "beetroot", name: "Beetroot and blood orange", line: "Toasted hazelnuts, sherry vinegar", price: 9.5, diet: "vegan", contains: ["nuts"] },
      ],
    },
    {
      id: "flame",
      title: "Over the flame",
      note: "Fast and very hot. These stop when the logs fall in.",
      dishes: [
        { id: "squid", name: "Squid, seared on the bars", line: "Its ink, lemon, nothing else", price: 14, contains: ["shellfish"], until: "20:00" },
        { id: "calcots", name: "Calçots, burnt black", line: "You peel them. Almond romesco for dipping", price: 11, diet: "vegan", contains: ["nuts"], until: "20:30" },
        { id: "skirt", name: "Skirt steak", line: "Ninety seconds a side, green sauce with anchovy", price: 21, contains: ["fish"], until: "20:30" },
        { id: "langoustine", name: "Split langoustines", line: "Seaweed butter, eaten with your hands", price: 24, contains: ["shellfish", "dairy"], until: "20:00", soldOut: true },
      ],
    },
    {
      id: "embers",
      title: "On the embers",
      note: "Steady heat, a hand’s width above the coals.",
      dishes: [
        { id: "turbot", name: "Turbot on the bone, for two", line: "Brushed with its own stock until it shines", price: 58, contains: ["fish", "dairy"], from: "19:30", until: "22:00" },
        { id: "octopus", name: "Octopus", line: "Smoked potato, sweet paprika, a lot of oil", price: 22, contains: ["shellfish"], from: "19:30", until: "22:00" },
        { id: "chicken", name: "Half chicken in buttermilk", line: "Lemon turned on the coals until it caramelises", price: 19, contains: ["dairy"], from: "19:30", until: "22:00" },
        { id: "cabbage", name: "Pointed cabbage", line: "Left until the outside gives up. Almond cream, chilli", price: 15, diet: "vegan", contains: ["nuts"], from: "19:00", until: "22:30" },
        { id: "pork", name: "Pork shoulder chop", line: "Quince, mustard leaf", price: 20, from: "19:30", until: "21:30" },
      ],
    },
    {
      id: "ash",
      title: "Buried in the ash",
      note: "Four hours under, dug out at the table. Worth sitting down late for.",
      dishes: [
        { id: "celeriac", name: "Whole celeriac", line: "Cracked open, hay cream, a spoon each", price: 16, diet: "vegetarian", contains: ["dairy"], from: "21:30" },
        { id: "sweet-potato", name: "Sweet potato", line: "Black garlic, sesame, burnt lime", price: 13, diet: "vegan", contains: ["sesame"], from: "21:00" },
        { id: "lamb", name: "Lamb neck", line: "Wrapped in fig leaves, white beans under it", price: 24, from: "21:00" },
        { id: "eggs", name: "Two eggs in the ash", line: "Rolled out when you hear them crack, grated truffle", price: 14, diet: "vegetarian", contains: ["egg"], from: "22:00" },
      ],
    },
    {
      id: "after",
      title: "Last of the heat",
      note: "For the table that is still talking.",
      dishes: [
        { id: "cream", name: "Bay leaf cream", line: "Burnt with a shovel from the fire", price: 8, diet: "vegetarian", contains: ["dairy", "egg"] },
        { id: "pears", name: "Pears", line: "Slumped in the ash with heather honey", price: 8, diet: "vegetarian", from: "21:00" },
        { id: "chocolate", name: "Chocolate, oil and salt", line: "Three things on a plate", price: 7, diet: "vegan" },
        { id: "cheese", name: "Mountain sheep’s cheese", line: "Runny in the middle, quince paste", price: 10, diet: "vegetarian", contains: ["dairy"] },
      ],
    },
  ],
  menuNote: "Prices include VAT. Tell us about an allergy when you sit down as well: everything here is cooked over one fire, and we cannot promise no traces.",
  address: ["Rua do Carvoeiro 41", "4050-162 Porto"],
  directions: [
    { by: "Metro", how: "São Bento, line D. Leave by the lower exit and walk downhill for six minutes." },
    { by: "Tram 1", how: "Get off at Alfândega and take the steps up beside the chapel. There are 68 of them." },
    { by: "Car", how: "Do not try the street itself. The car park at Cordoaria is open until 02:00." },
  ],
  map: {
    viewBox: "0 0 640 420",
    water: ["M0 352 C120 330 210 372 330 356 S540 318 640 338 V420 H0Z"],
    green: ["M50 40h118l14 66-116 30z"],
    streets: [
      { d: "M-10 318 C130 298 230 338 340 322 S540 286 650 304", width: 12 },
      { d: "M-10 160 C120 176 220 150 330 168 S520 214 650 196", width: 12 },
      { d: "M206 -10 C214 80 240 160 262 330", width: 9 },
      { d: "M452 -10 C440 90 470 200 456 316", width: 14 },
      { d: "M330 168 C346 220 352 268 344 322", width: 7 },
      { d: "M236 98 C320 84 390 92 452 74", width: 7 },
      { d: "M250 246 C290 236 320 238 350 244", width: 5 },
      { d: "M456 250 C520 236 580 244 650 232", width: 7 },
      { d: "M56 132 C70 200 74 250 66 312", width: 6 },
      { d: "M560 206 C566 240 570 270 564 296", width: 5 },
    ],
    labels: [
      { x: 92, y: 394, text: "Douro", water: true },
      { x: 86, y: 94, text: "Cordoaria" },
      { x: 480, y: 128, text: "São Bento" },
      { x: 92, y: 296, text: "Alfândega" },
      { x: 349, y: 178, text: "Rua do Carvoeiro", rotate: 84 },
    ],
    pin: { x: 346, y: 304 },
    alt: "Map: Rua do Carvoeiro runs downhill towards the river, between São Bento station and the Alfândega tram stop.",
  },
  longTable: {
    title: "The long table",
    text: "One table in the old coal store, behind the hearth, with a door of its own. Everyone eats the same menu, in the order the fire allows, starting at half past seven.",
    facts: [
      ["When", "Wednesday to Sunday, from 19:30 until you leave"],
      ["What", "Seven courses, one from each stage of the fire"],
      ["Notice", "Four days, and a deposit of a fifth"],
    ],
    min: 9,
    max: 18,
    pricePerHead: 62,
  },
  smallPrint: "Rescaldo is what is left when the flames go: the heat in the ash.",
  words: {
    menuDay: (day, written) => `${day}. Written fresh for every service, ${written ? "once we have seen the deliveries" : "so expect this one with a dish or two changed"}.`,
    nothingText: (phone) => `Ring us on ${phone}. With a few hours’ warning the kitchen can usually cook you something that does.`,
    dayFull: (party) => `Every table for ${party} is taken that day. Tables do come back on the day, so it is worth ringing.`,
    bookedText: (time, heat, degrees) => `Come at ${time}. We hold the table for fifteen minutes, then ring you. By then ${heat.toLowerCase()} will be at about ${degrees}.`,
    cancelledText: "The table is back in the book, and nobody will ring you.",
    again: "Reserve another evening",
  },
};
