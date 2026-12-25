/** @registry part-of="template-home-repairs" */
/* Dunn & Oyelaran: a made-up crew of three plumbers, what they fix, what it costs and when they can come. Money is in pence, tax included. */
import type { HolidayHours } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import { addDays, weekdayOf } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { TimeRange, Weekday, WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

/** The least and the most. */
export type Range = readonly [number, number];

export interface Option {
  id: string;
  label: string;
  /** Minutes it adds to the job. */
  minutes?: Range;
  /** Parts it adds, in minor units. */
  parts?: Range;
  /** Said once it is chosen. */
  note?: string;
  /** Not a job for this crew: who to ask instead. */
  refuse?: { title: string; text: string; link?: { label: string; href: string } };
}
export interface Question {
  id: string;
  ask: string;
  /** Only asked, and only counted, after one of these answers to an earlier question. */
  when?: { question: string; is: string[] };
  options: Option[];
  /** How somebody finds out. */
  hint?: string;
}
export interface Problem {
  id: string;
  label: string;
  line: string;
  /** The bucket is about this one. */
  drips?: boolean;
  /** Minutes on the job before any question is answered. */
  minutes: Range;
  parts: Range;
  /** What the crew does for it. */
  does: string;
  questions: Question[];
  /** Photos that help. */
  shots: string[];
  /** Working days before a visit makes sense, for a part that is ordered first. */
  lead?: number;
}

export interface VisitWindow {
  days: Weekday[];
  from: string;
  to: string;
}
/** An arrival window on one date, and how many crews are free in it. */
export interface DiarySlot {
  day: string;
  from: string;
  to: string;
  left: number;
}

export interface Urgent {
  id: string;
  title: string;
  steps: string[];
  /** Whom to ring. Left out, it is this crew. */
  call?: { label: string; phone: string; href: string; why?: string };
}

export interface Crew {
  name: string;
  what: string;
  headline: string;
  lead: string;
  timeZone: string;
  locale: string;
  currency: string;
  contact: { phone: string; href: string; email: string; country: string };
  /** What the water comes out of in the picture. */
  scene: "pipe" | "ceiling";
  drip: {
    ask: string;
    button: string;
    /** Under the result, when the sum needs a warning. */
    note?: string;
    /** What it is called when it is no longer a drip. */
    running: string;
    /** Drips a minute before anybody has tapped. */
    guess: number;
  };
  problems: Problem[];
  rates: {
    /** The first hour, travel included. */
    first: number;
    /** Every quarter of an hour after it. */
    quarter: number;
    text: string;
    promise: string;
  };
  /** When the phone is answered by the office. */
  office: WeeklyHoursRange[];
  /** When somebody still comes out, and what the first hour costs then. */
  late: { hours: WeeklyHoursRange[]; onHolidays: TimeRange[]; first: number; quarter: number };
  holidays?: HolidayHours[];
  windows: VisitWindow[];
  /** Crews that go out at the same time. */
  crews: number;
  /** Minutes before a window starts at which it is closed. */
  closes: number;
  /** A job that may take longer than this only starts in the morning. */
  longJob: number;
  /** Free until this time the day before; after that, this fee. */
  cancel: { until: string; fee: number; why: string };
  area: { text: string; codes: string[]; label: string; example: string; problem: string };
  /** Sent before `by`, photos are looked at by `ready` the same day; later ones by `late` on the next working day. */
  photos: { by: string; ready: string; late: string };
  urgentTitle: string;
  /** What to do when nobody picks up at this hour. */
  asleep: string;
  urgent: Urgent[];
  about: { title: string; text: string[]; people: { name: string; line: string }[] };
  small: string;
}

export interface Drip {
  /** Drips a minute. */
  rate: number;
  vessel: VesselId;
}
export type VesselId = "pan" | "bowl" | "bucket";
/** What people have in the house, filled to where you can still carry it. */
export const VESSELS: { id: VesselId; name: string; litres: number }[] = [
  { id: "pan", name: "Saucepan", litres: 2 },
  { id: "bowl", name: "Washing-up bowl", litres: 7 },
  { id: "bucket", name: "Bucket", litres: 10 },
];

export interface VisitRequest {
  problem: string;
  answers: Record<string, string>;
  /** The range the visitor was shown. */
  price: Range;
  slot: DiarySlot;
  name: string;
  phone: string;
  postcode: string;
  address: string;
  note: string;
  photos: string[];
}
export interface Visit extends VisitRequest {
  reference: string;
  cancelled?: { fee: number };
}

const WEEK: Weekday[] = ["mon", "tue", "wed", "thu", "fri"];
const every = (days: Weekday[], start: string, end: string): WeeklyHoursRange[] => days.map((day) => ({ day, start, end }));

export const CREW: Crew = {
  name: "Dunn & Oyelaran",
  what: "Plumbers in North Shields. Three people, two vans.",
  headline: "Tap along with the drip.",
  lead: "We’ll tell you how long your bucket lasts, and which of our visits comes before that. Then what it’s likely to cost, before anybody gets in a van.",
  timeZone: "Europe/London",
  locale: "en-GB",
  currency: "GBP",
  contact: { phone: "0191 498 0142", href: "tel:+441914980142", email: "hello@dunnoyelaran.example", country: "GB" },
  scene: "pipe",
  drip: { ask: "Press the button every time a drop falls.", button: "Drip", running: "It’s running, not dripping", guess: 6 },
  problems: [
    {
      id: "drip",
      label: "Something is dripping",
      line: "A pipe, a tap, a radiator, or the ceiling under any of them.",
      drips: true,
      minutes: [30, 45],
      parts: [200, 900],
      does: "Find where it starts, stop it, and watch it for ten minutes before we go.",
      shots: ["The wet spot, close enough to see the joint", "The same place from two steps back", "Your stop tap, if you’ve found it"],
      questions: [
        {
          id: "where",
          ask: "What does it drip from?",
          hint: "Dry it with a towel and watch where the first drop comes back.",
          options: [
            { id: "tap", label: "A tap", minutes: [0, 15], parts: [0, 1600] },
            { id: "pipe", label: "A pipe or a joint", minutes: [0, 15], parts: [0, 1200] },
            { id: "radiator", label: "A radiator or its valve", minutes: [15, 45], parts: [900, 2800], note: "Part of the system has to be drained for a new valve." },
            { id: "ceiling", label: "The ceiling", minutes: [30, 60], parts: [0, 2500], note: "We cut one small neat hole, and leave the plaster to a plasterer." },
          ],
        },
        {
          id: "pipe",
          when: { question: "where", is: ["pipe"] },
          ask: "What is the pipe made of?",
          hint: "Scratch it with a coin. Copper shows orange, lead shows bright silver and is soft.",
          options: [
            { id: "copper", label: "Copper" },
            { id: "plastic", label: "Plastic", parts: [0, 600] },
            { id: "lead", label: "Lead", minutes: [15, 30], parts: [1800, 3200], note: "It needs a special joint. Ask your water company about replacing the rest." },
          ],
        },
        {
          id: "reach",
          ask: "Can you get a hand on it?",
          options: [
            { id: "yes", label: "Yes" },
            { id: "no", label: "No, it’s boxed in or tiled over", minutes: [15, 45], note: "We take the boxing off carefully and put it back. Tiles we can’t promise." },
          ],
        },
      ],
    },
    {
      id: "toilet",
      label: "The toilet won’t stop running",
      line: "Or it fills so slowly that you’ve stopped counting.",
      minutes: [30, 45],
      parts: [900, 2200],
      does: "New washer or valve, and we set the water level so it doesn’t come back.",
      shots: ["Inside the cistern, lid off", "The button or handle", "The whole toilet, with the pipe going in"],
      questions: [
        {
          id: "cistern",
          ask: "Can you lift the lid off?",
          options: [
            { id: "yes", label: "Yes, it lifts off" },
            { id: "hidden", label: "No, it’s inside the wall", minutes: [15, 60], parts: [1200, 5200], note: "Parts for these depend on the maker. A photo of the button plate usually tells us." },
          ],
        },
        {
          id: "isolates",
          ask: "Is there a small valve on the pipe that turns?",
          hint: "It has a slot for a screwdriver. Don’t force it.",
          options: [
            { id: "yes", label: "Yes" },
            { id: "no", label: "No, or it’s stuck", minutes: [15, 30], parts: [600, 900], note: "We fit one, so next time the rest of the house keeps its water." },
          ],
        },
      ],
    },
    {
      id: "drain",
      label: "Something won’t drain",
      line: "A sink, a shower, a bath, a washing machine.",
      minutes: [30, 60],
      parts: [0, 600],
      does: "Take the trap off, clear it, and run a cable down the pipe if it’s further on.",
      shots: ["Under the sink, or the shower drain with its cover off", "Where the pipe goes into the wall or floor"],
      questions: [
        {
          id: "how-many",
          ask: "Is it only that one?",
          options: [
            { id: "one", label: "Only that one" },
            { id: "two", label: "Two that share a wall", minutes: [15, 45], note: "Then it’s in the pipe they share." },
            {
              id: "all",
              label: "Every drain, or it comes up outside",
              refuse: { title: "Ring your water company first.", text: "When everything backs up, the blockage is often in the sewer outside, and that part may be theirs to clear, at no charge to you. If they say it’s on your side, ring us and we’ll find you somebody with a jetting van. We don’t have one." },
            },
          ],
        },
        {
          id: "tried",
          ask: "Have you put drain cleaner down it?",
          options: [
            { id: "no", label: "No" },
            { id: "yes", label: "Yes", minutes: [15, 30], note: "Thank you for saying so. It burns skin, so we work slower and wear more. Tell us which one." },
          ],
        },
      ],
    },
    {
      id: "hot-water",
      label: "No hot water",
      line: "We do electric cylinders. Boilers and gas are somebody else’s job.",
      minutes: [45, 75],
      parts: [0, 1500],
      does: "Test the heater and thermostats, and replace what has failed.",
      shots: ["The cylinder with its label", "The switch by it"],
      questions: [
        {
          id: "heats",
          ask: "What heats your water?",
          options: [
            { id: "electric", label: "An electric cylinder", minutes: [0, 45], parts: [2400, 5200] },
            {
              id: "gas",
              label: "A gas boiler",
              refuse: { title: "That one isn’t for us, by law.", text: "Anybody who works on gas has to be on the Gas Safe Register, and none of us is. Look up an engineer there, and ask to see the card when they arrive.", link: { label: "Find a registered engineer", href: "https://www.gassaferegister.co.uk/" } },
            },
          ],
        },
        {
          id: "size",
          ask: "Does a hot tap still come out with force?",
          options: [
            { id: "yes", label: "Yes, just cold" },
            { id: "no", label: "No, a trickle", minutes: [15, 45], parts: [0, 1800] },
          ],
        },
      ],
    },
    {
      id: "new-tap",
      label: "Fit a new tap",
      line: "Kitchen or basin. Yours, or one we bring.",
      minutes: [45, 75],
      parts: [800, 1400],
      does: "Old one out, new one in with new hoses, and the old one goes in our scrap bin.",
      shots: ["The old tap from above", "Under the sink, looking up"],
      lead: 2,
      questions: [
        {
          id: "have",
          ask: "Have you got the new tap?",
          options: [
            { id: "yes", label: "Yes, it’s here" },
            { id: "no", label: "No, bring one", parts: [5500, 14000], note: "We send three pictures the day before, at three prices. You choose." },
          ],
        },
        {
          id: "sink",
          ask: "Is the sink staying?",
          options: [
            { id: "yes", label: "Yes" },
            { id: "no", label: "No, that’s new too", minutes: [45, 120], parts: [1000, 2500] },
          ],
        },
      ],
    },
  ],
  rates: {
    first: 7800,
    quarter: 1650,
    text: "The first hour with the drive in it, then by the quarter of an hour. Parts at what we pay for them, plus 10%. VAT is in every number here.",
    promise: "If we find something that takes it over the top figure, we stop and show you before we go on. Say no, and you pay for the time so far.",
  },
  office: [...every(WEEK, "07:30", "17:30"), { day: "sat", start: "08:00", end: "13:00" }],
  late: { hours: [...every(WEEK, "17:30", "22:00"), { day: "sat", start: "13:00", end: "22:00" }, { day: "sun", start: "08:00", end: "22:00" }], onHolidays: [{ start: "08:00", end: "22:00" }], first: 14500, quarter: 2400 },
  holidays: [
    { from: "2026-12-25", to: "2026-12-26", name: "Christmas" },
    { from: "2026-12-28", name: "the bank holiday" },
    { from: "2027-01-01", name: "New Year’s Day" },
    { from: "2027-03-26", name: "Good Friday" },
    { from: "2027-03-29", name: "Easter Monday" },
  ],
  windows: [
    { days: WEEK, from: "08:00", to: "10:00" },
    { days: WEEK, from: "10:00", to: "12:00" },
    { days: WEEK, from: "13:00", to: "15:00" },
    { days: WEEK, from: "15:00", to: "17:00" },
    { days: ["sat"], from: "08:00", to: "10:00" },
    { days: ["sat"], from: "10:00", to: "12:00" },
  ],
  crews: 2,
  closes: 90,
  longJob: 150,
  cancel: { until: "18:00", fee: 3000, why: "by then the van is packed for you" },
  area: { text: "We work where we can be in twenty minutes: North Shields, Tynemouth, Whitley Bay, Cullercoats and Wallsend.", codes: ["NE25", "NE26", "NE28", "NE29", "NE30"], label: "Postcode", example: "NE30 1AB", problem: "That’s too far for our two vans. We work in NE25, NE26, NE28, NE29 and NE30." },
  photos: { by: "15:00", ready: "17:30", late: "12:00" },
  urgentTitle: "If it can’t wait",
  asleep: "Follow the steps here; the stop tap stops most of it.",
  urgent: [
    {
      id: "water",
      title: "Water is pouring out",
      steps: ["Turn the stop tap clockwise until it stops. It’s usually under the kitchen sink.", "Switch off the boiler, and the immersion heater if you have one.", "Open all the taps, hot and cold, so the pipes empty into the sinks and not onto the floor.", "Ring us."],
    },
    {
      id: "electric",
      title: "Water is near lights or sockets",
      steps: ["Don’t touch anything electric that is wet, and don’t use the switches.", "Is the fuse box dry, and can you get to it without stepping in water? Turn the main switch off.", "If not, stay out of that room, keep everybody else out, and ring 105."],
      call: { label: "Power network", phone: "105", href: "tel:105", why: "Free, day and night." },
    },
    {
      id: "ceiling",
      title: "The ceiling is bulging",
      steps: ["Get everybody out from under it, and shut the door.", "Turn the stop tap off, clockwise.", "Turn the electricity off at the fuse box, if you can reach it safely.", "Don’t poke it. Wet plaster is heavy and comes down all at once. Ring us."],
    },
    {
      id: "gas",
      title: "You can smell gas",
      steps: ["Open the doors and windows.", "Put out flames. Don’t smoke, and don’t turn any switch on or off.", "If it’s in a cellar, don’t go in.", "Go outside and ring from there. They’ll tell you whether to shut the gas off at the meter."],
      call: { label: "National Gas Emergency Service", phone: "0800 111 999", href: "tel:0800111999", why: "Free, day and night. Not us: ring them first." },
    },
  ],
  about: {
    title: "Who turns up",
    text: ["One of these three, in a pink van, with a dust sheet. Whoever comes rings you when they leave the job before yours, so you don’t have to sit by the window."],
    people: [
      { name: "Kemi Oyelaran", line: "Leaks and anything old. Collects lead joints, sadly." },
      { name: "Peter Dunn", line: "Bathrooms and cylinders. Talks to your cat first." },
      { name: "Safiya Rahal", line: "Second-year apprentice. Never sent alone, usually right." },
    ],
  },
  small: "Dunn & Oyelaran is made up, and so is its number. The emergency numbers are real.",
};

/** The demo's diary: which windows are taken is decided by the date alone, so it stays the same on every visit. */
export function demoDiary(c: Crew, from: string, days = 14): DiarySlot[] {
  const out: DiarySlot[] = [];
  for (let d = 0; d < days; d++) {
    const day = addDays(from, d);
    if (c.holidays?.some((h) => day >= h.from && day <= (h.to ?? h.from) && !h.hours?.length)) continue;
    c.windows
      .filter((w) => w.days.includes(weekdayOf(day)))
      .forEach((w, i) => {
        const seed = [...`${day}${w.from}`].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) >>> 0, 7);
        // The nearer the day, the fuller it is.
        const taken = Math.max(0, (seed % 7) + (d < 2 ? 2 : d < 5 ? 1 : 0) - (i === 0 ? 0 : 1));
        out.push({ day, from: w.from, to: w.to, left: Math.max(0, c.crews - Math.floor(taken / 3)) });
      });
  }
  return out;
}
