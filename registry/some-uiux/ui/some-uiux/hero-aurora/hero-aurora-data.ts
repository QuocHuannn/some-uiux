export interface HeroAuroraBudget {
  id: string;
  name: string;
  /** Hue in degrees for the budget's dot. */
  hue: number;
}

export interface HeroAuroraInvoice {
  id: string;
  vendor: string;
  /** The vendor's own invoice number. */
  ref: string;
  /** Preformatted, in the customer's currency. */
  amount: string;
  /** A budget id. */
  budget: string;
  /** The purchase order it matched, when there is one. */
  po?: string;
  /** Who approves it next. */
  approver: string;
  /** Preformatted age: "4m", "1h". */
  age: string;
  /** Short lines that explain the booking; a few at most. */
  reasons: string[];
}

/** An invoice on its way in: no id and no age yet. */
export type HeroAuroraIncoming = Omit<HeroAuroraInvoice, "id" | "age">;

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
