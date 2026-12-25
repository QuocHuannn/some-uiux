/** @registry part-of="template-invoice-editor" */
/**
 * Sample data for the Invoice Editor template: a landscaping business billing six clients in pounds. Every name,
 * address and figure is invented. Replace it with your own records; dates are ISO days ("2026-12-17").
 */

import { dateText } from "@/lib/some-uiux/utils";

export type InvoiceStatus = "draft" | "sent" | "paid";
export type PaymentMethod = "card" | "bank" | "debit";

export interface InvoiceLine {
  id: string;
  description: string;
  /** Whole units, 0 to 999. */
  quantity: number;
  /** Price of one unit, in pounds. */
  unitPrice: number;
}

export interface InvoiceClient {
  id: string;
  name: string;
  contact: string;
  email: string;
  address: [string, string];
}

export interface EditorInvoice {
  id: string;
  number: string;
  client: string;
  status: InvoiceStatus;
  /** ISO day it was (or will be) issued. */
  issued: string;
  /** Days to pay; 0 means on receipt. */
  terms: number;
  /** VAT in percent. */
  vat: number;
  lines: InvoiceLine[];
  notes: string;
  methods: PaymentMethod[];
  /** Email the client when it runs late. */
  reminders: boolean;
  activity: { id: string; text: string; at: string }[];
  paidOn?: string;
  paidBy?: PaymentMethod;
}

export interface InvoiceBusiness {
  name: string;
  address: [string, string];
  email: string;
  /** The bank line printed at the foot of every invoice. */
  bank: string;
}

/** The day the demo treats as today. */
export const SAMPLE_TODAY = "2026-12-17";

export const SAMPLE_BUSINESS: InvoiceBusiness = {
  name: "Birchmoor Landscapes",
  address: ["14 Tanner's Yard", "Bristol BS3 4QA"],
  email: "accounts@birchmoor.example",
  bank: "Sort code 40-12-76 · Account 31926604",
};

export const SAMPLE_CLIENTS: InvoiceClient[] = [
  { id: "quay", name: "Quayside Lofts", contact: "Adaeze Nwosu", email: "adaeze@quayside-lofts.example", address: ["3 Wapping Wharf", "Bristol BS1 6WP"] },
  { id: "harrow", name: "Harrowgate School", contact: "Bernard Leclerc", email: "bursar@harrowgate.example", address: ["Church Lane", "Keynsham BS31 2HN"] },
  { id: "brannock", name: "St Brannock's Surgery", contact: "Mei Takahashi", email: "practice@stbrannocks.example", address: ["41 Gloucester Road", "Bristol BS7 8AD"] },
  { id: "lark", name: "Larkfield Allotments", contact: "Tobias Wren", email: "treasurer@larkfield.example", address: ["Plot 1, Larkfield Road", "Bath BA2 9FB"] },
  { id: "mill", name: "The Old Mill Hotel", contact: "Sunniva Halvorsen", email: "ops@oldmillhotel.example", address: ["Mill Race", "Bradford-on-Avon BA15 1LE"] },
  { id: "coppice", name: "Coppice Lane Residents", contact: "Farid Haddadi", email: "committee@coppicelane.example", address: ["c/o 8 Coppice Lane", "Bristol BS9 3RT"] },
];

const L = (id: string, description: string, quantity: number, unitPrice: number): InvoiceLine => ({ id, description, quantity, unitPrice });

export const SAMPLE_INVOICES: EditorInvoice[] = [
  {
    id: "bml-0241",
    number: "BML-0241",
    client: "quay",
    status: "draft",
    issued: "2026-12-17",
    terms: 14,
    vat: 20,
    lines: [L("a1", "Winter pruning, courtyard beds (hours)", 6, 38), L("a2", "Green waste taken away (loads)", 2, 65), L("a3", "Bark mulch, 40 litre bags", 24, 6.5), L("a4", "Frost fleece and pegs", 1, 42)],
    notes: "Next visit is booked for the second week of January. Thank you for letting us in through the side gate.",
    methods: ["bank", "card"],
    reminders: true,
    activity: [{ id: "v1", text: "Draft started from the December visit sheet", at: "Today, 8:12 AM" }],
  },
  {
    id: "bml-0240",
    number: "BML-0240",
    client: "mill",
    status: "draft",
    issued: "2026-12-17",
    terms: 30,
    vat: 20,
    lines: [L("b1", "Riverside path, gravel top-up (tonnes)", 3, 54), L("b2", "Two gardeners, half day", 2, 140)],
    notes: "",
    methods: ["bank"],
    reminders: false,
    activity: [{ id: "v2", text: "Draft started", at: "Yesterday, 4:40 PM" }],
  },
  {
    id: "bml-0239",
    number: "BML-0239",
    client: "harrow",
    status: "sent",
    issued: "2026-12-12",
    terms: 14,
    vat: 0,
    lines: [L("c1", "Playing field, final cut of the year", 1, 420), L("c2", "Leaf clearing, front drive (hours)", 5, 34)],
    notes: "School account: zero-rated as agreed with the bursar.",
    methods: ["bank"],
    reminders: true,
    activity: [
      { id: "v3", text: "Sent to bursar@harrowgate.example", at: "Dec 12, 9:30 AM" },
      { id: "v4", text: "Opened by the client", at: "Dec 12, 2:04 PM" },
    ],
  },
  {
    id: "bml-0238",
    number: "BML-0238",
    client: "lark",
    status: "sent",
    issued: "2026-12-08",
    terms: 30,
    vat: 5,
    lines: [L("d1", "Water butt and stand", 4, 48), L("d2", "Fitting, per butt", 4, 15)],
    notes: "",
    methods: ["bank", "card"],
    reminders: true,
    activity: [{ id: "v5", text: "Sent to treasurer@larkfield.example", at: "Dec 8, 11:15 AM" }],
  },
  {
    id: "bml-0236",
    number: "BML-0236",
    client: "brannock",
    status: "sent",
    issued: "2026-11-12",
    terms: 14,
    vat: 20,
    lines: [L("e1", "Car park borders, autumn tidy", 1, 260), L("e2", "Bulbs planted, 200 crocus", 1, 85)],
    notes: "",
    methods: ["bank", "debit"],
    reminders: true,
    activity: [
      { id: "v6", text: "Sent to practice@stbrannocks.example", at: "Nov 12, 10:02 AM" },
      { id: "v7", text: "Reminder sent", at: "Dec 1, 9:00 AM" },
    ],
  },
  {
    id: "bml-0235",
    number: "BML-0235",
    client: "coppice",
    status: "sent",
    issued: "2026-11-20",
    terms: 14,
    vat: 20,
    lines: [L("f1", "Hedge cut, both sides of the lane (metres)", 120, 2.4)],
    notes: "",
    methods: ["bank"],
    reminders: false,
    activity: [{ id: "v8", text: "Sent to committee@coppicelane.example", at: "Nov 20, 3:30 PM" }],
  },
  {
    id: "bml-0237",
    number: "BML-0237",
    client: "mill",
    status: "paid",
    issued: "2026-12-01",
    terms: 14,
    vat: 20,
    lines: [L("g1", "Wedding lawn, scarify and seed", 1, 390)],
    notes: "",
    methods: ["card", "bank"],
    reminders: false,
    paidOn: "2026-12-09",
    paidBy: "card",
    activity: [
      { id: "v9", text: "Sent to ops@oldmillhotel.example", at: "Dec 1, 8:45 AM" },
      { id: "v10", text: "Paid by card", at: "Dec 9, 6:21 PM" },
    ],
  },
  {
    id: "bml-0234",
    number: "BML-0234",
    client: "quay",
    status: "paid",
    issued: "2026-11-14",
    terms: 14,
    vat: 20,
    lines: [L("h1", "Roof terrace planters, replant", 8, 45)],
    notes: "",
    methods: ["bank"],
    reminders: true,
    paidOn: "2026-12-03",
    paidBy: "bank",
    activity: [{ id: "v11", text: "Paid by bank transfer", at: "Dec 3, 10:10 AM" }],
  },
  {
    id: "bml-0233",
    number: "BML-0233",
    client: "harrow",
    status: "paid",
    issued: "2026-11-02",
    terms: 30,
    vat: 0,
    lines: [L("i1", "Sensory garden, raised beds", 3, 310)],
    notes: "",
    methods: ["bank"],
    reminders: true,
    paidOn: "2026-11-28",
    paidBy: "bank",
    activity: [{ id: "v12", text: "Paid by bank transfer", at: "Nov 28, 1:00 PM" }],
  },
];

export const METHOD_LABEL: Record<PaymentMethod, string> = { card: "Card", bank: "Bank transfer", debit: "Direct Debit" };

const DAY = 86400000;
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const addDays = (iso: string, n: number) => new Date(at(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((at(b) - at(a)) / DAY);
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const shortFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const formatDay = (iso: string, short = false) => dateText(short ? shortFmt : dayFmt, new Date(at(iso)));
const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
export const formatMoney = (n: number) => gbp.format(n);

export const lineAmount = (l: InvoiceLine) => Math.round(l.quantity * l.unitPrice * 100) / 100;
export function invoiceTotals(inv: Pick<EditorInvoice, "lines" | "vat">) {
  const subtotal = Math.round(inv.lines.reduce((s, l) => s + lineAmount(l), 0) * 100) / 100;
  const tax = Math.round(subtotal * inv.vat) / 100;
  return { subtotal, tax, total: Math.round((subtotal + tax) * 100) / 100 };
}

/** Where an invoice stands on `today`: drafts, waiting (sent, not yet due), late (sent, past due) or paid. */
export type InvoiceStage = "draft" | "waiting" | "late" | "paid";
export function stageOf(inv: EditorInvoice, today: string): InvoiceStage {
  if (inv.status === "draft") return "draft";
  if (inv.status === "paid") return "paid";
  return daysBetween(addDays(inv.issued, inv.terms), today) > 0 ? "late" : "waiting";
}
