export interface HeroAuroraBudget {
  id: string;
  name: string;
  /** Hue in degrees for the budget's dot. */
  hue?: number;
  /** Any CSS colour or token for the dot, instead of a hue. */
  color?: string;
}

export interface HeroAuroraInvoice {
  id: string;
  vendor: string;
  /** The vendor's own invoice number. */
  ref: string;
  /** Preformatted, in the customer's currency. "" leaves it out. */
  amount: string;
  /** A budget id. */
  budget: string;
  /** The purchase order it matched, when there is one. */
  po?: string;
  /** Who approves it next. "" leaves the line out. */
  approver: string;
  /** Preformatted age: "4m", "1h". */
  age: string;
  /** Short lines that explain the booking; a few at most. */
  reasons: string[];
}

/** An invoice on its way in: no id and no age yet. */
export type HeroAuroraIncoming = Omit<HeroAuroraInvoice, "id" | "age">;

/** A line of the window's sidebar, which is a picture of one: nothing in it can be pressed. */
export interface HeroAuroraMenuItem {
  label: string;
  /** Shown at the end of the line. Left out on the first line, it counts the bills being read. */
  count?: number | string;
}

/** Every word of the window and of the main button's outcome, shown or spoken. The words in braces are filled in. */
export interface HeroAuroraLabels {
  /** The window's name for screen readers. `{product}`. */
  window: string;
  /** What the list holds: in the title bar after the workspace, and the list's name for screen readers. */
  list: string;
  /** In place of the list when no invoice has come in. */
  empty: string;
  /** After the counter in the title bar. */
  counter: string;
  /** The line with a dot under the sidebar. "" leaves it out. */
  status: string;
  /** Under the name of a bill that has just come in. */
  reading: string;
  /** Where its budget will be. */
  matching: string;
  /** In the side pane, for a bill without a purchase order. "" leaves it out. */
  noPo: string;
  /** Over the reasons in the side pane. */
  reasons: string;
  /** Under them. `{approver}`. */
  next: string;
  /** The side pane's name for screen readers. `{vendor}`. */
  detail: string;
  /** Spoken when a visitor sends a bill. `{vendor}`. */
  arrived: string;
  /** Spoken once it is booked. `{vendor}`, `{budget}`, `{approver}`, and `{po}`, which brings its own comma. */
  booked: string;
  /** Spoken while onStart runs. */
  starting: string;
  /** After startDoneLabel once onStart has succeeded. */
  done: string;
  /** In place of the small print when there is no onStart. */
  demo: string;
  /** When onStart fails without a message of its own. */
  failed: string;
  /** The main button after a failure. */
  retry: string;
}

export const HERO_AURORA_LABELS: HeroAuroraLabels = {
  window: "{product} invoice inbox, sample",
  list: "Invoices",
  empty: "Nothing has come in yet",
  counter: "booked since 08:00",
  status: "Auto-booking on",
  reading: "Reading the invoice…",
  matching: "Matching",
  noPo: "No PO",
  reasons: "Why it was booked here",
  next: "Next: {approver} approves",
  detail: "Selected invoice, {vendor}",
  arrived: "New invoice from {vendor}, reading.",
  booked: "{vendor} booked to {budget}{po}, for {approver} to approve.",
  starting: "Starting",
  done: "Check your inbox for the next step.",
  demo: "This is a demo, so nothing was set up.",
  failed: "Something went wrong",
  retry: "Try again",
};

export const SAMPLE_BUDGETS: HeroAuroraBudget[] = [
  { id: "fac", name: "Facilities", hue: 160 },
  { id: "sw", name: "Software", hue: 270 },
  { id: "trv", name: "Travel", hue: 40 },
  { id: "mkt", name: "Marketing", hue: 330 },
  { id: "hw", name: "Hardware", hue: 210 },
];

export const SAMPLE_INVOICES: HeroAuroraInvoice[] = [
  {
    id: "INV-2207",
    vendor: "Greyfriars Cleaning",
    ref: "GC-0917",
    amount: "€1,840.00",
    budget: "fac",
    po: "PO-4471",
    approver: "Mira Lindqvist",
    age: "6m",
    reasons: ["Matches PO-4471 to the cent", "Same terms as the last eleven months", "Facilities is at 58% of its quarter"],
  },
  {
    id: "INV-2206",
    vendor: "Parcel Owl",
    ref: "PO-88213",
    amount: "€212.40",
    budget: "mkt",
    approver: "Dev Raman",
    age: "22m",
    reasons: ["No PO, under the €250 limit", "Booked like the previous six shipments"],
  },
  {
    id: "INV-2205",
    vendor: "Kettleby Hotels",
    ref: "KH/24/5521",
    amount: "€684.00",
    budget: "trv",
    po: "PO-4458",
    approver: "Mira Lindqvist",
    age: "41m",
    reasons: ["Two nights, matches the trip request", "City rate is inside the travel policy"],
  },
  {
    id: "INV-2204",
    vendor: "Stackwise",
    ref: "SW-2025-118",
    amount: "€3,960.00",
    budget: "sw",
    po: "PO-4402",
    approver: "Oskar Brandt",
    age: "1h",
    reasons: ["Annual seats, PO-4402", "Seat count up from 40 to 44, as approved in May", "Software is at 71% of its year"],
  },
  {
    id: "INV-2203",
    vendor: "Lumen Desks",
    ref: "LD-7781",
    amount: "€2,315.50",
    budget: "hw",
    po: "PO-4439",
    approver: "Oskar Brandt",
    age: "2h",
    reasons: ["Delivery note signed on Monday", "Matches PO-4439 except a €15.50 freight line"],
  },
  {
    id: "INV-2202",
    vendor: "Fernway Print",
    ref: "FP-3390",
    amount: "€455.00",
    budget: "mkt",
    po: "PO-4460",
    approver: "Dev Raman",
    age: "3h",
    reasons: ["Flyers for the spring fair, PO-4460", "Proof approved by Dev on the 3rd"],
  },
];

export const SAMPLE_INCOMING: HeroAuroraIncoming[] = [
  {
    vendor: "Brightwater Utilities",
    ref: "BW-551-08",
    amount: "€1,126.73",
    budget: "fac",
    approver: "Mira Lindqvist",
    reasons: ["Monthly meter bill, no PO needed", "Within 4% of last month", "Facilities is at 61% of its quarter"],
  },
  {
    vendor: "Ostrander Rail",
    ref: "OR-99014",
    amount: "€318.20",
    budget: "trv",
    po: "PO-4475",
    approver: "Mira Lindqvist",
    reasons: ["Return tickets on trip request PO-4475", "Second class, inside policy"],
  },
  {
    vendor: "Pixelmoor Studio",
    ref: "PM-0042",
    amount: "€4,800.00",
    budget: "mkt",
    po: "PO-4468",
    approver: "Dev Raman",
    reasons: ["Second of three milestones on PO-4468", "Deliverables marked done in the brief", "Needs Dev, over the €2,500 limit"],
  },
  {
    vendor: "Quillstone Cloud",
    ref: "QC-INV-7310",
    amount: "€96.00",
    budget: "sw",
    approver: "Oskar Brandt",
    reasons: ["Usage bill, same plan as before", "Under the €250 limit, booked without a PO"],
  },
];
