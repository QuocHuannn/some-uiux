import { luhn } from "@/components/ui/some-uiux/mask-input/mask-input";
import { dateText } from "@/lib/some-uiux/utils";

export type CheckoutInterval = "month" | "year";

export interface CheckoutPlan {
  id: string;
  name: string;
  description?: string;
  /** Price of one seat (or of the plan when `perSeat` is false) per interval, in minor units (cents). */
  price: Record<CheckoutInterval, number>;
  /** Charge per seat and show the seat stepper. Default true. */
  perSeat?: boolean;
  minSeats?: number;
  maxSeats?: number;
  /** What the plan unlocks: the confirmation lists these. */
  features: string[];
}

export interface CheckoutDiscount {
  code: string;
  /** Shown next to the code, e.g. "20% off for 3 months". Default built from the numbers. */
  label?: string;
  /** Percent off, 0–100. */
  percentOff?: number;
  /** A fixed amount off each discounted charge, in minor units. */
  amountOff?: number;
  /** How many charges it applies to. Omit for every charge. */
  charges?: number;
}

export interface CheckoutTax {
  /** 0.08 for 8%. */
  rate: number;
  label: string;
}

export interface CheckoutTotals {
  /** Seat (or plan) price for the interval. */
  unit: number;
  seats: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

/*
 * Adapted from polarsource/polar (Apache-2.0, © 2023 Polar Software Inc) clients/apps/web/src/components/Checkout @1149fe2.
 * Modified by some-uiux.
 *
 * Pricing rules of the Checkout block, kept free of React so a server can run the same numbers: the order totals
 * (seats, discount, tax), the renewal line, the yearly saving and the field checks of the payment form.
 */

/** Money in minor units → "$1,234.00". */
export function money(minor: number, currency = "USD", locale = "en-US") {
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: minor % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(minor / 100);
}

/** One charge of the order. `discounted` false gives the price after the discount runs out. */
export function totalsOf(plan: CheckoutPlan, interval: CheckoutInterval, seats: number, discount: CheckoutDiscount | null, tax: CheckoutTax | null, discounted = true): CheckoutTotals {
  const n = plan.perSeat === false ? 1 : Math.max(1, Math.round(seats));
  const unit = plan.price[interval];
  const subtotal = unit * n;
  let off = 0;
  if (discount && discounted) {
    if (discount.percentOff) off = Math.round((subtotal * Math.min(100, Math.max(0, discount.percentOff))) / 100);
    else if (discount.amountOff) off = Math.min(subtotal, discount.amountOff);
  }
  const taxed = Math.round((subtotal - off) * (tax?.rate ?? 0));
  return { unit, seats: n, subtotal, discount: off, tax: taxed, total: subtotal - off + taxed };
}

/** Percent saved by paying yearly against twelve monthly charges (0 when yearly is not cheaper). */
export function yearlySaving(plan: CheckoutPlan) {
  const twelve = plan.price.month * 12;
  return twelve > 0 && plan.price.year < twelve ? Math.round((1 - plan.price.year / twelve) * 100) : 0;
}

/** "20% off for 3 months" from the numbers when the discount has no label. */
export function discountLabel(d: CheckoutDiscount, interval: CheckoutInterval, currency = "USD", locale = "en-US") {
  if (d.label) return d.label;
  const what = d.percentOff ? `${d.percentOff}% off` : d.amountOff ? `${money(d.amountOff, currency, locale)} off` : "Discount";
  if (!d.charges) return `${what}, every ${interval}`;
  if (d.charges === 1) return `${what} the first ${interval}`;
  return `${what} for ${d.charges} ${interval}s`;
}

/** ISO date one interval after `iso` (UTC, day clamped to the month's end). */
export function addInterval(iso: string, interval: CheckoutInterval) {
  const d = new Date(iso);
  const y = d.getUTCFullYear() + (interval === "year" ? 1 : 0);
  const m = d.getUTCMonth() + (interval === "month" ? 1 : 0);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last))).toISOString();
}

export const shortDate = (iso: string, locale = "en-US") => dateText(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }), new Date(iso));

/** The sentence under the pay button: what today costs and what renews when. */
export function renewalText(o: { plan: CheckoutPlan; interval: CheckoutInterval; seats: number; discount: CheckoutDiscount | null; tax: CheckoutTax | null; startsAt: string; currency?: string; locale?: string }) {
  const { plan, interval, seats, discount, tax, startsAt, currency, locale } = o;
  const today = totalsOf(plan, interval, seats, discount, tax);
  const next = totalsOf(plan, interval, seats, discount, tax, !discount?.charges || discount.charges > 1);
  const after = totalsOf(plan, interval, seats, discount, tax, false);
  const per = interval === "year" ? "year" : "month";
  const from = shortDate(addInterval(startsAt, interval), locale);
  const m = (n: number) => money(n, currency, locale);
  let s = `You pay ${m(today.total)} today, then ${m(next.total)} every ${per} from ${from}`;
  if (discount?.charges && discount.charges > 1 && next.total !== after.total) s += ` (${m(after.total)} once the discount ends)`;
  return `${s}, until you cancel.`;
}

/* ── Payment form ── */

export interface PaymentDraft {
  email: string;
  card: string;
  expiry: string;
  cvc: string;
  name: string;
  country: string;
  postal: string;
}
export type PaymentErrors = Partial<Record<keyof PaymentDraft, string>>;

const digits = (s: string) => s.replace(/\D/g, "");

/** Checks the form; `today` (ISO) decides whether the card has expired. */
export function paymentErrors(d: PaymentDraft, today: string): PaymentErrors {
  const e: PaymentErrors = {};
  if (!d.email.trim()) e.email = "Enter the email for receipts.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = "Enter an email like name@company.com.";
  const n = digits(d.card);
  if (!n) e.card = "Enter the card number.";
  else if (n.length < 15) e.card = "The card number is too short.";
  else if (!luhn(n)) e.card = "This card number isn't valid. Check for a typo.";
  const m = /^(\d{2})\/(\d{2})$/.exec(d.expiry);
  if (!m) e.expiry = "Use MM/YY.";
  else {
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const t = new Date(today);
    if (month < 1 || month > 12) e.expiry = "The month runs from 01 to 12.";
    else if (year < t.getUTCFullYear() || (year === t.getUTCFullYear() && month < t.getUTCMonth() + 1)) e.expiry = "This card has expired.";
  }
  if (!/^\d{3,4}$/.test(d.cvc)) e.cvc = "3 or 4 digits.";
  if (d.name.trim().length < 2) e.name = "Enter the name on the card.";
  if (!d.country) e.country = "Pick a country.";
  if (!d.postal.trim()) e.postal = "Enter the postal code.";
  return e;
}

export const cardLast4 = (card: string) => digits(card).slice(-4);
