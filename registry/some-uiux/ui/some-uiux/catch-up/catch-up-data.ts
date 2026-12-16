/** Types and the built-in sample for Catch Up: a museum team's week, invented for the demo. */

export type CatchUpSection = "action" | "decided" | "released" | "noted";

/** Built-in source kinds. Pass `sources` to rename them or add your own ids. */
export type CatchUpSource = "chat" | "tracker" | "code" | "mail" | (string & {});

export interface CatchUpPerson {
  name: string;
  avatar?: string;
}

export interface CatchUpItem {
  /** Stable id, handed back to onMarkRead. */
  id: string;
  section: CatchUpSection;
  source: CatchUpSource;
  /** One sentence, written as an outcome. */
  text: string;
  /** The channel, issue, pull request or thread it came from. */
  context?: string;
  /** A short time label, such as "Mon 16:05". */
  when?: string;
  people?: CatchUpPerson[];
  /** Link to the item in its own app. */
  href?: string;
}

export interface CatchUpRange {
  value: string;
  /** Segment label. */
  label: string;
  /** Button text for this range. Default "Summarize the last {label}", lower-cased. */
  action?: string;
  /** Ends the summary line ("151 updates since Sat 12 Dec"). */
  since: string;
}

export const SECTION_ORDER: CatchUpSection[] = ["action", "decided", "released", "noted"];

export const SAMPLE_RANGES: CatchUpRange[] = [
  { value: "1d", label: "Day", since: "yesterday 09:00" },
  { value: "3d", label: "3 days", since: "Sat 12 Dec" },
  { value: "1w", label: "Week", since: "Wed 9 Dec" },
];

export const SAMPLE_COUNTS: Record<string, Partial<Record<CatchUpSource, number>>> = {
  "1d": { mail: 9, chat: 27, tracker: 6, code: 4 },
  "3d": { mail: 31, chat: 64, tracker: 23, code: 15 },
  "1w": { mail: 70, chat: 158, tracker: 49, code: 33 },
};

const rosa = { name: "Rosa Lindqvist" };
const dev = { name: "Dev Khatri" };
const mina = { name: "Mina Park" };
const olu = { name: "Olu Bassey" };
const ellen = { name: "Ellen Ward" };
const jun = { name: "Jun Takeda" };

// A harbour museum's exhibitions team. Groups are deliberately uneven.
const WEEK: [ranges: string[], item: CatchUpItem][] = [
  [["1d", "3d", "1w"], { id: "lens-loan", section: "action", source: "chat", text: "Rosa wants a yes or no on lending the lighthouse lens to the coast festival.", context: "#loans", when: "Mon 17:20", people: [rosa] }],
  [["1d", "3d", "1w"], { id: "label-proofs", section: "action", source: "mail", text: "The insurer returned the wall-label proofs with two questions only you can answer.", context: "Label proofs", when: "07:55", people: [dev, ellen] }],
  [["3d", "1w"], { id: "kiosk-review", section: "action", source: "code", text: "Your review is the last one missing on the ticket kiosk timeout fix.", context: "kiosk #318", when: "Sun 21:40", people: [mina, olu] }],
  [["3d", "1w"], { id: "late-thursdays", section: "decided", source: "mail", text: "Late Thursdays carry on through March, paid for by the winter grant.", context: "Opening hours", when: "Sun 10:30", people: [ellen, dev, jun] }],
  [["1w"], { id: "shop-hours", section: "decided", source: "chat", text: "From January the gift shop closes at five on weekdays.", context: "#front-of-house", when: "Thu 12:10", people: [jun] }],
  [["3d", "1w"], { id: "audio-guide", section: "released", source: "tracker", text: "The audio guide now has a Portuguese track for all fourteen rooms.", context: "EX-77", when: "Sat 14:00", people: [mina] }],
  [["1d", "3d", "1w"], { id: "family-pass", section: "released", source: "code", text: "Family passes can be booked online again after Friday's checkout outage.", context: "booking #902", when: "09:05", people: [olu] }],
  [["3d", "1w"], { id: "whaling-crates", section: "noted", source: "tracker", text: "Twelve crates for the whaling exhibit are booked to arrive on the 9th.", context: "EX-81", when: "Fri 16:15", people: [rosa, ellen, dev, jun] }],
  [["1w"], { id: "volunteer-slot", section: "noted", source: "chat", text: "Volunteers asked for a second training slot on Saturday mornings.", context: "#volunteers", when: "Wed 18:30", people: [ellen] }],
];

/** The sample digest for a range, without the ids already marked as read. */
export function sampleDigest(range: string, read: ReadonlySet<string>): CatchUpItem[] {
  return WEEK.filter(([ranges, item]) => ranges.includes(range) && !read.has(item.id)).map(([, item]) => item);
}
