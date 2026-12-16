/** @registry part-of="template-help-articles" */
/**
 * Sample data for the Help Articles template: the help team of a home battery and solar app. Every article, figure,
 * search and comment is invented. Replace it with your own content and analytics.
 */

export type ArticleStatus = "live" | "draft" | "review";
export type ArticleAudience = "everyone" | "customers" | "team";

export interface ArticleSection {
  id: string;
  heading: string;
  body: string;
}

export interface HelpArticle {
  id: string;
  title: string;
  collection: string;
  status: ArticleStatus;
  summary: string;
  sections: ArticleSection[];
  author: string;
  /** "3 days ago". */
  edited: string;
  audience: ArticleAudience;
  /** Days between reviews. */
  reviewEvery: 90 | 180 | 365;
  /** Views per day, oldest first (30 days). */
  views: number[];
  helpful: number;
  unhelpful: number;
  /** Searches that led readers here. */
  searches: { query: string; count: number }[];
}

export interface HelpCollection {
  id: string;
  name: string;
}

export interface MissedSearch {
  id: string;
  query: string;
  /** Times it was searched in 30 days. */
  count: number;
  /** The collection a draft from it should start in. */
  collection: string;
}

export interface ReaderNote {
  id: string;
  article: string;
  name: string;
  helpful: boolean;
  text: string;
  when: string;
  resolved: boolean;
}

export const SAMPLE_PRODUCT = "Voltlane";

export const SAMPLE_COLLECTIONS: HelpCollection[] = [
  { id: "setup", name: "Getting connected" },
  { id: "battery", name: "Your battery" },
  { id: "bills", name: "Tariffs and bills" },
  { id: "solar", name: "Solar panels" },
];

/** A smooth-ish 30 day series from a base and a weekly swing, rounded. */
const series = (base: number, swing: number, trend = 0) => Array.from({ length: 30 }, (_, i) => Math.max(0, Math.round(base + trend * i + swing * Math.sin((i / 7) * Math.PI * 2) + ((i * 37) % 11) - 5)));

const s = (id: string, heading: string, body: string): ArticleSection => ({ id, heading, body });

export const SAMPLE_ARTICLES: HelpArticle[] = [
  {
    id: "wifi",
    title: "Connect the battery to your home wifi",
    collection: "setup",
    status: "live",
    summary: "The battery needs wifi once to pair with the app. After that it keeps working offline and catches up when the signal returns.",
    sections: [
      s("w1", "Before you start", "Stand within a few metres of the battery with your phone, and have your wifi password ready. The battery only joins 2.4 GHz networks."),
      s("w2", "Pair from the app", "Open the app, tap Add device, then hold the round button on the battery until its ring pulses white. Pick your network from the list and enter the password."),
      s("w3", "If it will not join", "Move the router closer for the first pairing or turn on its 2.4 GHz band. A mesh extender in the same room usually fixes a weak signal for good."),
    ],
    author: "Nadia Ferreira",
    edited: "2 days ago",
    audience: "everyone",
    reviewEvery: 180,
    views: series(140, 30, 1),
    helpful: 412,
    unhelpful: 38,
    searches: [
      { query: "wifi", count: 920 },
      { query: "pair battery", count: 310 },
      { query: "5ghz", count: 88 },
    ],
  },
  {
    id: "meter",
    title: "Add your smart meter reading",
    collection: "setup",
    status: "live",
    summary: "Linking your meter lets the app compare what the battery saved with what you would have paid.",
    sections: [s("m1", "Find the meter number", "It is printed on the front of the meter and on page two of your energy bill, as a 10 to 13 digit number."), s("m2", "Enter it in the app", "Go to Home, then Meter, and type the number. Readings appear the next morning.")],
    author: "Owen Park",
    edited: "3 weeks ago",
    audience: "everyone",
    reviewEvery: 365,
    views: series(60, 12),
    helpful: 133,
    unhelpful: 21,
    searches: [{ query: "meter number", count: 240 }],
  },
  {
    id: "modes",
    title: "Choose how the battery charges",
    collection: "battery",
    status: "live",
    summary: "Three modes decide when the battery fills and empties: Save money, Self-use and Backup only.",
    sections: [
      s("c1", "Save money", "Charges from the grid when your tariff is cheapest and runs the house from the battery at peak times."),
      s("c2", "Self-use", "Fills only from your panels and empties in the evening. The best choice without a time-of-use tariff."),
      s("c3", "Backup only", "Keeps the battery full for power cuts and never discharges otherwise."),
    ],
    author: "Nadia Ferreira",
    edited: "5 days ago",
    audience: "everyone",
    reviewEvery: 180,
    views: series(110, 25, 0.6),
    helpful: 298,
    unhelpful: 17,
    searches: [
      { query: "charging mode", count: 410 },
      { query: "backup", count: 150 },
    ],
  },
  {
    id: "outage",
    title: "What happens in a power cut",
    collection: "battery",
    status: "review",
    summary: "With the backup switch fitted, your essential circuits switch to the battery in under a second.",
    sections: [s("o1", "Which circuits stay on", "Your installer chose the essential circuits when fitting the switch, usually the fridge, lights and the router."), s("o2", "How long it lasts", "A full battery runs a typical evening load for eight to twelve hours.")],
    author: "Owen Park",
    edited: "Yesterday",
    audience: "customers",
    reviewEvery: 90,
    views: series(45, 20),
    helpful: 74,
    unhelpful: 19,
    searches: [{ query: "power cut", count: 190 }],
  },
  {
    id: "winter",
    title: "Why the battery holds back charge in winter",
    collection: "battery",
    status: "draft",
    summary: "",
    sections: [s("x1", "Cold protection", "Below 5 °C the battery charges more slowly to protect its cells.")],
    author: "Mira Lindqvist",
    edited: "Just now",
    audience: "everyone",
    reviewEvery: 180,
    views: Array(30).fill(0),
    helpful: 0,
    unhelpful: 0,
    searches: [],
  },
  {
    id: "tariff",
    title: "Set up a time-of-use tariff",
    collection: "bills",
    status: "live",
    summary: "Tell the app your cheap and peak hours so Save money mode charges at the right time.",
    sections: [s("t1", "Pick your supplier's plan", "Most plans are in the list already. Choose Custom when yours is not, and enter each rate and its hours."), s("t2", "Check the first week", "The Savings card shows what each night's charge cost. If it charged at a peak, the hours are probably wrong.")],
    author: "Mira Lindqvist",
    edited: "1 week ago",
    audience: "everyone",
    reviewEvery: 90,
    views: series(95, 18, -0.4),
    helpful: 201,
    unhelpful: 44,
    searches: [
      { query: "tariff", count: 520 },
      { query: "cheap hours", count: 175 },
    ],
  },
  {
    id: "export",
    title: "Get paid for the power you export",
    collection: "bills",
    status: "live",
    summary: "Spare solar power can be sold back to the grid. The app tracks how much you sent and what it earned.",
    sections: [s("e1", "Register for export payments", "Your supplier needs the installation certificate. Download it from Documents in the app.")],
    author: "Owen Park",
    edited: "2 months ago",
    audience: "everyone",
    reviewEvery: 365,
    views: series(52, 10),
    helpful: 88,
    unhelpful: 12,
    searches: [{ query: "export payment", count: 130 }],
  },
  {
    id: "clean",
    title: "Keep your panels producing",
    collection: "solar",
    status: "live",
    summary: "Dust and leaves cost a few percent a year. Rain does most of the cleaning.",
    sections: [s("p1", "When to clean", "If production drops more than 15% on sunny days compared with last year, it is worth a look."), s("p2", "Safely", "Never climb onto the roof. A soft brush on a pole from the ground, or a local cleaner, is enough.")],
    author: "Nadia Ferreira",
    edited: "4 months ago",
    audience: "everyone",
    reviewEvery: 365,
    views: series(30, 8),
    helpful: 41,
    unhelpful: 9,
    searches: [{ query: "clean panels", count: 64 }],
  },
  {
    id: "low",
    title: "Production looks lower than expected",
    collection: "solar",
    status: "review",
    summary: "Compare with the same week last year before worrying: the season moves output more than anything else.",
    sections: [s("l1", "Check shading", "New trees or a neighbour's extension can shade panels for part of the day.")],
    author: "Mira Lindqvist",
    edited: "4 days ago",
    audience: "customers",
    reviewEvery: 180,
    views: series(70, 15, 0.8),
    helpful: 56,
    unhelpful: 31,
    searches: [{ query: "low production", count: 205 }],
  },
];

export const SAMPLE_MISSED: MissedSearch[] = [
  { id: "q1", query: "battery beeping at night", count: 64, collection: "battery" },
  { id: "q2", query: "move battery to new house", count: 41, collection: "setup" },
  { id: "q3", query: "heat pump schedule", count: 37, collection: "bills" },
  { id: "q4", query: "snow on panels", count: 22, collection: "solar" },
  { id: "q5", query: "second inverter", count: 15, collection: "solar" },
];

export const SAMPLE_NOTES: ReaderNote[] = [
  { id: "f1", article: "outage", name: "Graham W.", helpful: false, text: "Mine took about four seconds, not under one. The lights flickered off first.", when: "Today", resolved: false },
  { id: "f2", article: "tariff", name: "Priyanka S.", helpful: false, text: "My plan has three rates, not two. Custom only lets me add two.", when: "Yesterday", resolved: false },
  { id: "f3", article: "wifi", name: "Lou B.", helpful: true, text: "The bit about the 2.4 GHz band saved me an hour.", when: "Mon", resolved: false },
  { id: "f4", article: "low", name: "Tomasz K.", helpful: false, text: "Would be good to know what counts as normal for December.", when: "Sun", resolved: false },
  { id: "f5", article: "modes", name: "Ama O.", helpful: true, text: "Clear, thanks. A picture of the three modes over a day would help.", when: "Last week", resolved: true },
];

export const STATUS_LABEL: Record<ArticleStatus, string> = { live: "Live", draft: "Draft", review: "Under review" };
export const AUDIENCE_LABEL: Record<ArticleAudience, string> = { everyone: "Everyone", customers: "Customers", team: "Team only" };
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
