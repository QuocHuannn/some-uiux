/**
 * Adapted from tremorlabs/template-insights (MIT, © 2025 Tremor Labs, Inc.) src/app/settings/billing/page.tsx @c94ef1f
 * and arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/invoice/_components/data.ts @5758ace.
 *
 * Data and pure billing maths for BillingTemplate: plans, the subscription, usage, cards, the billing contact and
 * invoices for a fictional workspace in US dollars (amounts in cents). Replace them with yours.
 */
import type { InvoiceStatus } from "@/components/ui/some-uiux/blocks/settings/settings-utils";

export const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  overview: "M2.5 7.5 8 3l5.5 4.5V13H2.5z",
  invoices: "M4 2.5h6l2.5 2.5v8.5H4zM6.5 7h4M6.5 9.5h4M6.5 12h2",
  card: "M2 4.5h12v7H2zM2 7h12M4.5 9.5h2",
  download: "M8 2.5V10M5 7l3 3 3-3M3 12.5h10",
  print: "M4.5 6V2.5h7V6M4.5 11H2.5V6h11v5h-2M4.5 9h7v4.5h-7z",
  mail: "M2.5 4h11v8h-11zM2.5 4.5 8 8.5l5.5-4",
  back: "M10 3.5 5.5 8l4.5 4.5",
  plus: "M8 3v10M3 8h10",
  check: "M3.5 8.5 6.5 11.5 12.5 4.5",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  export: "M8 10V2.5M5 5.5l3-3 3 3M3 10v3h10v-3",
  warn: "M8 2.5 14 13H2zM8 6.5v3M8 11.25v.01",
} as const;

/* ── Time: one fixed "today", so server and client render the same text. ── */

export const DAY = 86_400_000;
export const NOW = Date.UTC(2026, 11, 14);
export const at = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
export const addMonths = (t: number, n: number) => {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, d.getUTCDate());
};
export const daysBetween = (a: number, b: number) => Math.round((b - a) / DAY);

/* ── Money ── */

/** Always two decimals, for columns of amounts that must line up. */
export const usd = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(cents / 100);
export const TAX_RATE = 0.08;
export const TAX_LABEL = "Sales tax (8%)";

/* ── Plans ── */

export type PlanId = "starter" | "team" | "business";
export type Interval = "month" | "year";

export interface Plan {
  id: PlanId;
  name: string;
  blurb: string;
  features: string[];
  /** Cents per seat per month, paid monthly or (cheaper) paid yearly. */
  seat: Record<Interval, number>;
  storageGb: number;
  apiCalls: number;
}

export const PLANS: Plan[] = [
  { id: "starter", name: "Starter", blurb: "For small teams getting started.", features: ["100 GB storage", "100k API calls a month", "Email support"], seat: { month: 1200, year: 1000 }, storageGb: 100, apiCalls: 100_000 },
  { id: "team", name: "Team", blurb: "For growing teams that share their work.", features: ["500 GB storage", "1M API calls a month", "Priority support"], seat: { month: 2400, year: 2000 }, storageGb: 500, apiCalls: 1_000_000 },
  { id: "business", name: "Business", blurb: "For companies that need SSO and audit logs.", features: ["2 TB storage", "5M API calls a month", "SSO and audit log"], seat: { month: 4000, year: 3200 }, storageGb: 2000, apiCalls: 5_000_000 },
];
export const planOf = (id: PlanId) => PLANS.find((p) => p.id === id)!;

export interface Subscription {
  plan: PlanId;
  interval: Interval;
  seats: number;
  periodStart: number;
  periodEnd: number;
  /** Ends at periodEnd instead of renewing. */
  cancelAtPeriodEnd: boolean;
  /** Credit from a downgrade, taken off the next invoice (cents). */
  credit: number;
}

export const SUBSCRIPTION: Subscription = { plan: "team", interval: "month", seats: 32, periodStart: at(2026, 12, 1), periodEnd: at(2027, 1, 1), cancelAtPeriodEnd: false, credit: 0 };

/** What one period of a plan costs. */
export const periodTotal = (plan: PlanId, interval: Interval, seats: number) => planOf(plan).seat[interval] * seats * (interval === "year" ? 12 : 1);

/** The next renewal with tax, after credit the next invoice leaves over. */
export function renewalCharge(sub: Subscription, creditLeft = 0) {
  const net = Math.max(0, periodTotal(sub.plan, sub.interval, sub.seats) - creditLeft);
  return net + Math.round(net * TAX_RATE);
}

export interface PlanChange {
  /** Positive: charged now. Negative: credit on the next invoice. */
  net: number;
  credit: number;
  charge: number;
  /** The period after the change. */
  periodStart: number;
  periodEnd: number;
  daysLeft: number;
  periodDays: number;
}

/**
 * Proration: the unused part of the current period comes back as credit. The same interval keeps its period
 * and charges the new plan for the days left; a new interval starts a full period today.
 */
export function prorate(sub: Subscription, next: { plan: PlanId; interval: Interval; seats: number }, now = NOW): PlanChange {
  const periodDays = daysBetween(sub.periodStart, sub.periodEnd);
  const daysLeft = Math.max(0, daysBetween(now, sub.periodEnd));
  const credit = Math.round((periodTotal(sub.plan, sub.interval, sub.seats) * daysLeft) / periodDays);
  if (next.interval === sub.interval) {
    const charge = Math.round((periodTotal(next.plan, next.interval, next.seats) * daysLeft) / periodDays);
    return { net: charge - credit, credit, charge, periodStart: sub.periodStart, periodEnd: sub.periodEnd, daysLeft, periodDays };
  }
  const charge = periodTotal(next.plan, next.interval, next.seats);
  return { net: charge - credit, credit, charge, periodStart: now, periodEnd: addMonths(now, next.interval === "year" ? 12 : 1), daysLeft, periodDays };
}

/* ── Usage this period ── */

/** Usage runs by calendar month and is billed on the 1st, whatever the plan's interval. */
export const USAGE_START = at(2026, 12, 1);
export const USAGE_END = at(2027, 1, 1);

export const MEMBERS = 24;
export const STORAGE_GB = 412;
/** API calls per day, Dec 1 to Dec 14. */
export const API_DAILY: number[] = [81_200, 92_400, 80_150, 77_900, 41_300, 38_800, 98_600, 104_250, 101_400, 99_700, 95_300, 44_100, 46_900, 78_000];
/** Storage at the end of each day in GB, Dec 1 to Dec 14. */
export const STORAGE_DAILY: number[] = [371, 374, 378, 381, 382, 383, 388, 392, 395, 399, 403, 404, 406, 412];
export const API_CALLS = API_DAILY.reduce((a, b) => a + b, 0);
export const USAGE_DAYS = API_DAILY.map((_, i) => new Date(at(2026, 12, 1 + i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));

/** Calls over the plan's limit are billed per started block of 10,000. */
export const OVERAGE_BLOCK = 10_000;
export const OVERAGE_PRICE = 200;
export const overageOf = (calls: number, limit: number) => {
  const over = Math.max(0, calls - limit);
  return { over, cents: Math.ceil(over / OVERAGE_BLOCK) * OVERAGE_PRICE };
};

/* ── Cards and the billing contact ── */

export interface Card {
  id: string;
  holder: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

export const CARDS: Card[] = [
  { id: "card-1", holder: "Mara Lindqvist", last4: "4242", expMonth: 8, expYear: 2028 },
  { id: "card-2", holder: "Halden Studio", last4: "1881", expMonth: 1, expYear: 2027 },
  { id: "card-3", holder: "Mara Lindqvist", last4: "0005", expMonth: 10, expYear: 2026 },
];
export const DEFAULT_CARD = "card-1";

export type BillingContact = {
  email: string;
  company: string;
  line1: string;
  line2: string;
  city: string;
  postal: string;
  country: string;
  taxId: string;
};

export const CONTACT: BillingContact = {
  email: "billing@halden.example",
  company: "Halden Studio LLC",
  line1: "410 Mercer Street",
  line2: "Suite 3",
  city: "Portland, OR",
  postal: "97209",
  country: "United States",
  taxId: "",
};

export const COUNTRIES = ["United States", "Canada", "United Kingdom", "Ireland", "Germany", "Netherlands", "Sweden", "Australia", "New Zealand", "Singapore"];

export const SELLER = { name: "Fieldnote Software, Inc.", lines: ["88 Harbor Lane", "San Francisco, CA 94107", "United States"], email: "billing@fieldnote.example" };

/* ── Invoices ── */

export interface InvoiceLine {
  description: string;
  /** A second line, e.g. the period it covers. */
  detail?: string;
  qty: number;
  /** Cents; negative for a credit. */
  unit: number;
}

export interface Invoice {
  id: string;
  number: string;
  date: number;
  due: number;
  status: InvoiceStatus;
  summary: string;
  lines: InvoiceLine[];
  /** Last four digits of the card that paid it. */
  paidWith?: string;
  paidAt?: number;
}

const seatLine = (plan: string, seats: number, unit: number, from: number): InvoiceLine => ({
  description: `${plan} plan, per seat`,
  detail: `${new Date(from).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })} – ${new Date(addMonths(from, 1) - DAY).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`,
  qty: seats,
  unit,
});
const monthly = (n: number, y: number, m: number, plan: string, seats: number, unit: number, extra: InvoiceLine[] = []): Invoice => ({
  id: `inv-${n}`,
  number: `INV-${n}`,
  date: at(y, m, 1),
  due: at(y, m, 1),
  status: "paid",
  summary: `${plan} plan, ${new Date(at(y, m, 1)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })}`,
  lines: [seatLine(plan, seats, unit, at(y, m, 1)), ...extra],
  paidWith: "4242",
  paidAt: at(y, m, 1),
});

export const INVOICES: Invoice[] = [
  {
    id: "inv-1015",
    number: "INV-1015",
    date: at(2026, 12, 9),
    due: at(2026, 12, 23),
    status: "open",
    summary: "Onboarding workshop",
    lines: [{ description: "Onboarding workshop, remote", detail: "Two 90-minute sessions for up to 12 people", qty: 1, unit: 45_000 }],
  },
  monthly(1014, 2026, 12, "Team", 32, 2400),
  monthly(1013, 2026, 11, "Team", 32, 2400, [{ description: "API calls over limit", detail: "Blocks of 10,000 calls", qty: 3, unit: OVERAGE_PRICE }]),
  monthly(1012, 2026, 10, "Team", 32, 2400),
  {
    id: "inv-1011",
    number: "INV-1011",
    date: at(2026, 9, 9),
    due: at(2026, 9, 9),
    status: "paid",
    summary: "4 seats added",
    lines: [{ description: "Team plan, per seat (prorated)", detail: "Sep 9 – Sep 30, 2026", qty: 4, unit: 1760 }],
    paidWith: "4242",
    paidAt: at(2026, 9, 9),
  },
  monthly(1010, 2026, 9, "Team", 28, 2400),
  monthly(1009, 2026, 8, "Team", 28, 2400),
  {
    id: "inv-1008",
    number: "INV-1008",
    date: at(2026, 7, 18),
    due: at(2026, 7, 18),
    status: "refunded",
    summary: "Storage pack, 200 GB",
    lines: [{ description: "Storage pack, 200 GB", detail: "Refunded Jul 21, 2026", qty: 1, unit: 4000 }],
    paidWith: "4242",
    paidAt: at(2026, 7, 18),
  },
  monthly(1007, 2026, 7, "Team", 28, 2400),
  monthly(1006, 2026, 6, "Team", 28, 2400),
  monthly(1005, 2026, 5, "Team", 24, 2400),
  monthly(1004, 2026, 4, "Team", 24, 2400),
  {
    id: "inv-1003",
    number: "INV-1003",
    date: at(2026, 3, 4),
    due: at(2026, 3, 18),
    status: "void",
    summary: "Duplicate of INV-1002",
    lines: [{ description: "Team plan, per seat", detail: "Mar 1 – Mar 31, 2026", qty: 24, unit: 2400 }],
  },
  monthly(1002, 2026, 3, "Team", 24, 2400),
  monthly(1001, 2026, 2, "Starter", 18, 1200),
];

export const subtotalOf = (lines: InvoiceLine[]) => lines.reduce((s, l) => s + l.qty * l.unit, 0);
export const taxOf = (lines: InvoiceLine[]) => Math.round(subtotalOf(lines) * TAX_RATE);
export const totalOf = (lines: InvoiceLine[]) => subtotalOf(lines) + taxOf(lines);
