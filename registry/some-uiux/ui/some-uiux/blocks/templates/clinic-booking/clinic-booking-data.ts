/** @registry part-of="template-clinic-booking" */
/* The practice as data: who works when, what a visit costs and how long it takes, what the page says. Replace PRACTICE with yours. */
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import type { Sitter } from "./animals";
import { addDaysIso, benchesOn, clock, closureOn } from "./clinic-booking-utils";

/** A kind of patient: what the visitor says they bring, and what the others see on the bench. */
export interface Kind {
  id: string;
  /** On the switch: "Dog". */
  label: string;
  /** In a sentence: "a dog". */
  a: string;
  /** Drawings used for this kind on the bench. The first one is the visitor's own. */
  sitters: Sitter[];
  /** What to bring for this kind, on top of the practice's own list. */
  bring: string[];
}

export interface Service {
  id: string;
  name: string;
  /** What happens, in one line. */
  line: string;
  minutes: number;
  price: number;
  /** Ids of the people who do it. */
  who: string[];
  /** Set for a visit that is not booked online: what to do instead. */
  ring?: string;
}

export interface Person {
  id: string;
  name: string;
  /** First name, as the page says it. */
  short: string;
  role: string;
  line: string;
  /** Their own hours. A gap between two ranges is a break, and splits the bench. */
  hours: WeeklyHoursRange[];
}

/** One answer in "what is happening?". It leads to a service, to another question, or to the phone. */
export interface HelpAnswer {
  id: string;
  says: string;
  because?: string;
  service?: string;
  ring?: boolean;
  ask?: string;
  answers?: HelpAnswer[];
}

/** Who may sit next to the visitor. */
export interface QuietOption {
  id: string;
  label: string;
  /** Kinds that must not be on either side, or "anyone" for empty cushions on both. */
  avoid: string[] | "anyone";
}

export interface Closure {
  from: string;
  to: string;
  label: string;
}

export interface Practice {
  name: string;
  /** Under the name in the footer. */
  what: string;
  headline: string;
  lead: string;
  timeZone: string;
  locale: string;
  currency: string;
  phone: string;
  phoneHref: string;
  /** ISO country the phone field starts with. */
  phoneCountry: string;
  email: string;
  address: string[];
  finding: { title: string; text: string }[];
  /** When the phone is answered. */
  hours: WeeklyHoursRange[];
  closures?: Closure[];
  /** How far ahead the book is open, in days. */
  daysAhead: number;
  /** Minutes one cushion stands for. Hours and services are multiples of it. */
  unit: number;
  kinds: Kind[];
  services: Service[];
  people: Person[];
  help: HelpAnswer[];
  quiet: QuietOption[];
  bring: string[];
  urgent: { title: string; open: string; closed: string; note: string };
  /** Who answers when the practice is shut. */
  night: { name: string; phone: string; phoneHref: string; address: string };
  payment: string;
  /** Labels and sentences to say differently. Everything else comes from CLINIC_WORDS. */
  words?: Partial<ClinicWords>;
}

/** An appointment somebody already has. Only the kind of animal is known to the page, never whose it is. */
export interface Booked {
  /** ISO day. */
  day: string;
  /** "HH:MM" */
  time: string;
  minutes: number;
  who: string;
  kind: string;
}

export interface Appointment {
  day: string;
  time: string;
  minutes: number;
  who: string;
  service: string;
  kind: string;
  animal: string;
  owner: string;
  phone: string;
  note: string;
}

const week = (days: readonly WeeklyHoursRange["day"][], ...ranges: [string, string][]): WeeklyHoursRange[] => days.flatMap((day) => ranges.map(([start, end]) => ({ day, start, end })));

export const PRACTICE: Practice = {
  name: "Tallow Lane Vets",
  what: "Small animal practice, Galway",
  headline: "See who is on the bench before you book.",
  lead: "Two vets, one nurse, one long bench. Every cushion is twenty minutes, and you can see who has the one beside yours.",
  timeZone: "Europe/Dublin",
  locale: "en-IE",
  currency: "EUR",
  phone: "091 555 0142",
  phoneHref: "tel:+353915550142",
  phoneCountry: "IE",
  email: "desk@tallowlane.example",
  address: ["4 Tallow Lane", "Galway"],
  finding: [
    { title: "By car", text: "Two spaces in the yard behind us, through the green gate. Ring from the car if you would rather wait there and we will come out for you." },
    { title: "By bus", text: "Get off at Spanish Parade and walk up the lane, four minutes. Animals travel free if they sit on the floor." },
    { title: "The side door", text: "Cats have their own way in, on the left of the yard. It comes out at the far end of the bench." },
  ],
  hours: [...week(["mon", "tue", "wed", "thu", "fri"], ["08:30", "19:00"]), ...week(["sat"], ["09:30", "13:30"])],
  closures: [
    { from: "2026-12-25", to: "2026-12-27", label: "Christmas" },
    { from: "2027-01-01", to: "2027-01-01", label: "New Year’s Day" },
    { from: "2027-02-01", to: "2027-02-01", label: "St Brigid’s Day" },
    { from: "2027-03-17", to: "2027-03-17", label: "St Patrick’s Day" },
    { from: "2027-03-26", to: "2027-03-29", label: "Easter" },
  ],
  daysAhead: 20,
  unit: 20,
  kinds: [
    { id: "dog", label: "Dog", a: "a dog", sitters: ["terrier", "labrador", "greyhound", "dachshund"], bring: ["A lead, even for the one who never needs it."] },
    { id: "cat", label: "Cat", a: "a cat", sitters: ["ginger-cat", "carrier", "black-cat", "carrier"], bring: ["A carrier with a towel that smells of home. Leave it open in the hall the night before."] },
    { id: "rabbit", label: "Rabbit", a: "a rabbit", sitters: ["rabbit", "lop"], bring: ["The other rabbit, if there is one. They wait better in twos."] },
    { id: "bird", label: "Bird", a: "a bird", sitters: ["parrot", "canary"], bring: ["The cage as it is, not cleaned, with a cloth to put over it."] },
    { id: "small", label: "Smaller", a: "someone small", sitters: ["guinea-pig", "tortoise"], bring: ["A box with a lid and something from their own bedding."] },
  ],
  services: [
    { id: "check", name: "Check-up", line: "Something is not right and you want it looked at.", minutes: 20, price: 62, who: ["aoife", "emeka"] },
    { id: "first", name: "First visit", line: "We meet, weigh, listen, and read the papers you bring.", minutes: 40, price: 75, who: ["aoife", "emeka"] },
    { id: "jab", name: "Yearly vaccination", line: "The jab, the card stamped, and a look from nose to tail.", minutes: 20, price: 58, who: ["aoife", "emeka"] },
    { id: "back", name: "Come back and show us", line: "The second look we asked for. Stitches out is free.", minutes: 20, price: 30, who: ["aoife", "emeka"] },
    { id: "nurse", name: "Claws, clip and scales", line: "With the nurse. Claws, beaks, a tidy, a weigh-in.", minutes: 20, price: 22, who: ["sunniva"] },
    { id: "travel", name: "Pet passport", line: "Chip read, forms filled in, stamped before you leave.", minutes: 40, price: 85, who: ["aoife"] },
    { id: "goodbye", name: "Saying goodbye", line: "The last hour of the day, by the side door.", minutes: 60, price: 140, who: ["aoife", "emeka"], ring: "We do not put this one in an online form. Ring, and ask for Aoife or Emeka by name. We keep the last hour of the day for it, with nobody else on the bench." },
  ],
  people: [
    { id: "aoife", name: "Aoife Brannigan", short: "Aoife", role: "Vet", line: "Opened the practice in 2011. Good with cats who are not good with people.", hours: week(["mon", "tue", "thu", "fri"], ["09:00", "13:00"], ["14:00", "17:00"]) },
    { id: "emeka", name: "Emeka Nwosu", short: "Emeka", role: "Vet", line: "Keeps rabbits, and will tell you about them. Works the late afternoons and Saturdays.", hours: [...week(["tue", "wed", "thu", "fri"], ["11:00", "14:00"], ["15:00", "19:00"]), ...week(["sat"], ["09:40", "13:00"])] },
    { id: "sunniva", name: "Sunniva Dahl", short: "Sunniva", role: "Nurse", line: "Claws, clips, bandages, and the phone when you do not know whether to come in.", hours: week(["mon", "tue", "wed", "thu", "fri"], ["09:00", "12:00"], ["13:00", "16:00"]) },
  ],
  help: [
    { id: "wrong", says: "Something is not right.", ask: "Can it wait for a booked visit?", answers: [
      { id: "wait", says: "Yes, it can wait", service: "check", because: "Then a check-up is the one. Say what you have noticed in the note, it saves time in the room." },
      { id: "unsure", says: "I don’t know", ring: true, because: "Then don’t decide it alone from a web page. Ring us: Sunniva will ask you a few questions and tell you when to come." },
    ] },
    { id: "well", says: "Nothing is wrong, the card says it’s time.", service: "jab", because: "That is the yearly vaccination. Bring the card, we stamp it." },
    { id: "new", says: "You have never met us.", service: "first", because: "A first visit is twice as long, so nobody is hurried. It takes two cushions." },
    { id: "again", says: "You asked us to come back.", service: "back", because: "The short second look. If you can, choose the person you saw last time." },
    { id: "claws", says: "The claws are clicking on the floor.", service: "nurse", because: "That is Sunniva’s bench. No vet needed, and it costs less." },
    { id: "abroad", says: "We are taking them abroad.", service: "travel", because: "Aoife does the passports. Countries set their own waiting times, so book as soon as you know your dates." },
    { id: "goodbye", says: "I think it may be time to say goodbye.", service: "goodbye" },
  ],
  quiet: [
    { id: "any", label: "Anyone", avoid: [] },
    { id: "no-dogs", label: "No dogs", avoid: ["dog"] },
    { id: "nobody", label: "Nobody", avoid: "anyone" },
  ],
  bring: ["The vaccination card or passport, if you have one.", "The packet of anything they are taking, so we can read the label.", "A photo or a short video if it only happens at home."],
  urgent: {
    title: "If it cannot wait, don’t book. Ring.",
    open: "We are open and somebody picks up. Say it is urgent and you go ahead of the bench.",
    closed: "We are shut. The night hospital is open now, and they send us their notes in the morning.",
    note: "Not sure whether it can wait? Ring the same number. Asking costs nothing. We do not read email or booking notes fast enough for this.",
  },
  night: { name: "Corrib Night Animal Hospital", phone: "091 555 0199", phoneHref: "tel:+353915550199", address: "Unit 2, Dock Road, 9 minutes by car. Open whenever we are shut, holidays too" },
  payment: "You pay at the desk after the visit, by card or cash. If anything will cost more than the price here, we say so before we do it.",
};

/** The page's own words. Pass `practice.words` to change some, or all of them for another language. */
export const CLINIC_WORDS = {
  nav: { visits: "Visits", seats: "Free seats", people: "People", bring: "What to bring", find: "Find us" },
  cannotWait: "Can’t wait?",
  bringing: "I am bringing a",
  beside: "Beside us",
  nextFree: "Next free seat",
  today: "Today",
  tomorrow: "Tomorrow",
  withWho: (who: string) => `with ${who}`,
  take: "Take this seat",
  later: "Show a later one",
  first: "Back to the first",
  looking: "Reading the book",
  noneAhead: (days: number, phone: string) => `No seat like that in the next ${days} days. Try another kind of neighbour, or ring ${phone}.`,
  before: (a: string) => `${a} before you`,
  after: (a: string) => `${a} after`,
  nobody: "nobody",
  someone: "someone",
  both: (a: string) => `${a} on both sides`,
  alone: "nobody on either side",
  visitTitle: "What is the visit for?",
  helpTitle: "Tell us what is happening",
  listTitle: "Or pick it yourself",
  length: (n: number) => `${n} min`,
  cushions: (n: number) => (n === 1 ? "one cushion" : `${["", "", "two", "three", "four"][n] ?? n} cushions`),
  byPhone: "By phone",
  noCharge: "free",
  ringUs: (phone: string) => `Ring ${phone}`,
  seatTitle: "Which seat would you like?",
  seatLead: (minutes: number, service: string, cushions: string) => `Each cushion is ${minutes} minutes. ${service} takes ${cushions}.`,
  person: "With",
  whoever: "First free",
  day: "Day",
  free: (n: number) => `${n} free`,
  full: "full",
  over: "over",
  closed: "closed",
  off: "not in",
  dayFull: (day: string) => `The bench is full on ${day}.`,
  dayOver: "The last visit of today has already started.",
  dayShut: (day: string, why?: string) => (why ? `${why}. We are shut on ${day}.` : `We are shut on ${day}.`),
  dayOff: (who: string, day: string, people: number) => `${who} ${people === 1 ? "is" : "are"} not in on ${day}.`,
  zone: (city: string) => `All times are ${city} time.`,
  arrows: "Arrow keys go from seat to seat",
  goNext: (when: string) => `Next free: ${when}`,
  noNeighbour: "Free, but not beside the neighbours you asked for",
  taken: "taken",
  gone: "gone by",
  short: (n: number) => `free, but ${n} minutes do not fit`,
  you: "you",
  now: "now yours",
  bookError: "The book did not open. Your choices are still here.",
  retry: "Try again",
  youTitle: "Who is coming?",
  noSeat: "No seat chosen yet. Take a free cushion above.",
  chooseSeat: "Choose a seat",
  details: "Fill in your names",
  animalName: "Their name",
  ownerName: "Your name",
  phone: "Mobile",
  phoneHint: "We text the day before. Nothing else.",
  note: "Anything we should know?",
  notePlaceholder: "Hates men in hats. Limping since Sunday.",
  needSeat: "Choose a seat first.",
  needAnimal: "We need a name to call out.",
  needOwner: "Whose animal is it?",
  needPhone: "We need a number in case we run late.",
  shortPhone: "That number looks too short.",
  book: "Book the seat",
  move: "Move the visit",
  refused: (phone: string) => `That did not go through. Nothing is booked yet. Try again, or ring ${phone}.`,
  noFit: (service: string, minutes: number) => `${service} needs ${minutes} minutes, which does not fit in the seat you had. Pick another.`,
  bookedTitle: (animal: string, day: string, time: string) => `${animal} has a seat on ${day} at ${time}.`,
  bookedLead: (who: string, minutes: number, price: string) => `With ${who}, ${minutes} minutes, ${price} at the desk. Come five minutes early and sit down, we will call you by name.`,
  reference: "Reference",
  changeSeat: "Move it",
  cancel: "Cancel it",
  cancelTitle: "Give the seat back?",
  cancelText: (day: string, time: string) => `${day} at ${time} goes to whoever is next. It costs nothing.`,
  cancelConfirm: "Give it back",
  cancelKeep: "Keep it",
  cancelling: "Cancelling",
  cancelled: "Cancelled",
  cancelFailed: "The seat is still yours.",
  pastTitle: (animal: string, day: string, time: string) => `${animal} was booked for ${day} at ${time}.`,
  pastText: (phone: string) => `That time has gone by, so it can no longer be moved here. If something came up, ring ${phone}.`,
  addCalendar: "Add to calendar",
  movingTitle: (animal: string) => `Where should ${animal} sit instead?`,
  movingLead: (day: string, time: string) => `You keep ${day} at ${time} until the new seat is confirmed.`,
  keep: "Keep the old seat",
  cancelledTitle: "The seat is free again.",
  cancelledText: "Nothing to pay and nothing else to do. The book is open when you need it.",
  again: "Book another visit",
  bringTitle: "What to bring",
  peopleTitle: "Three doors, three sets of hours",
  notIn: "Not in",
  chooseWho: (who: string) => `Seats with ${who}`,
  openUntil: (time: string) => `Open until ${time}`,
  opens: (when: string, time: string) => `Shut. Opens ${when} at ${time}`,
  nightCall: (name: string) => `Out of hours: ${name}`,
  findTitle: "Find us",
  phoneHours: "Desk hours",
  copyAddress: "Copy address",
  privacy: "The bench shows the kind of animal, never whose it is.",
};
export type ClinicWords = typeof CLINIC_WORDS;

/* ── The demo book ── */

/** A repeatable number in [0, 1) from a string, so the same day always has the same bench. */
function roll(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Says yes to everything, after a moment. The reference is made of the practice's initials and the time. */
export async function demoOnBook(p: Practice, v: Appointment): Promise<string> {
  await new Promise((done) => setTimeout(done, 900));
  const initials = p.name.split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("");
  return `${initials}-${v.day.slice(5).replace("-", "")}-${v.time.replace(":", "")}`;
}

/**
 * A made-up book: today and tomorrow are nearly gone, the second open day is full, and it thins out from there.
 * `fullDays` is how many open days in a row, from the second one on, have nothing left.
 */
export async function demoBook(p: Practice, from: string, days: number, fullDays = 1): Promise<Booked[]> {
  await new Promise((done) => setTimeout(done, 450));
  const out: Booked[] = [];
  let open = 0;
  for (let i = 0; i <= days; i++) {
    const day = addDaysIso(from, i);
    if (closureOn(day, p.closures)) continue;
    const benches = benchesOn(p, day);
    if (!benches.length) continue;
    const share = open >= 1 && open <= fullDays ? 1 : Math.max(0.42, 0.86 - open * 0.045);
    open++;
    for (const b of benches) {
      for (let t = b.from; t < b.to; ) {
        const seed = `${day}${b.who}${t}`;
        const long = t + p.unit * 2 <= b.to && roll(`${seed}long`) < 0.16;
        const minutes = long ? p.unit * 2 : p.unit;
        if (roll(seed) < share) {
          // Dogs and cats are most of any small practice; the rest share what is left.
          const r = roll(`${seed}kind`);
          const at = r < 0.42 ? 0 : r < 0.76 ? 1 : 2 + Math.floor(((r - 0.76) / 0.24) * (p.kinds.length - 2));
          const kind = p.kinds[Math.min(at, p.kinds.length - 1)];
          if (kind) out.push({ day, time: clock(t), minutes, who: b.who, kind: kind.id });
        }
        t += minutes;
      }
    }
  }
  return out;
}
