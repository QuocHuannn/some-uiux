/*
 * Seat Manager data: types, the sample workspace, and the proration math (`quoteSeats`) the card shows, exported so a
 * server can price the same change.
 */

export interface SeatPlan {
  name: string;
  /** Price of one seat for one interval, in cents. */
  seatPrice: number;
  interval?: "month" | "year";
  /** ISO currency code. Default "USD". */
  currency?: string;
  /** Most seats the plan allows. Default 50. */
  seatLimit?: number;
}

export interface SeatMember {
  id: string;
  name: string;
  avatar?: string;
}

export interface SeatInvite {
  id: string;
  email: string;
  invitedBy?: string;
  /** A short muted note after the inviter, e.g. "3 days ago". */
  sent?: string;
}

/** Dates as ISO strings ("2026-12-04") or Date objects; only the calendar day counts. */
export interface BillingPeriod {
  start: string | Date;
  end: string | Date;
}

export interface SeatQuote {
  from: number;
  to: number;
  /** to − from: positive adds seats, negative removes them. */
  change: number;
  /** Charged now for the added seats over the days left, in cents. 0 for removals. */
  chargeToday: number;
  /** Every seat for one interval from the renewal date, in cents. */
  nextInvoice: number;
  daysLeft: number;
  periodDays: number;
  /** ISO day the new total starts. */
  renewsOn: string;
}

const DAY = 86_400_000;
const dayOf = (d: string | Date) => {
  const date = typeof d === "string" ? new Date(`${d.slice(0, 10)}T00:00:00Z`) : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  return Math.round(date.getTime() / DAY);
};

/**
 * Prices a seat change. Added seats cost `change × seatPrice × daysLeft / periodDays` today (rounded to the cent);
 * removed seats cost nothing now and drop off the next invoice.
 */
export function quoteSeats(from: number, to: number, plan: SeatPlan, period: BillingPeriod, today: string | Date): SeatQuote {
  const start = dayOf(period.start);
  const end = dayOf(period.end);
  const periodDays = Math.max(1, end - start);
  const daysLeft = Math.min(periodDays, Math.max(0, end - dayOf(today)));
  const change = to - from;
  return {
    from,
    to,
    change,
    chargeToday: change > 0 ? Math.round((change * plan.seatPrice * daysLeft) / periodDays) : 0,
    nextInvoice: to * plan.seatPrice,
    daysLeft,
    periodDays,
    renewsOn: new Date(end * DAY).toISOString().slice(0, 10),
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Jan 4" for an ISO day, the same on server and browser. */
export function shortDate(iso: string): string {
  const [, m = "1", d = "1"] = iso.split("-");
  return `${MONTHS[Number(m) - 1] ?? ""} ${Number(d)}`;
}

export function money(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 }).format(cents / 100);
}

export const SAMPLE_PLAN: SeatPlan = { name: "Team", seatPrice: 2400, interval: "month", currency: "USD", seatLimit: 20 };
export const SAMPLE_PERIOD: BillingPeriod = { start: "2026-12-04", end: "2027-01-04" };
export const SAMPLE_TODAY = "2026-12-16";
export const SAMPLE_MEMBERS: SeatMember[] = [
  { id: "m1", name: "Aiko Brandt" },
  { id: "m2", name: "Marco Silva" },
  { id: "m3", name: "Dana Okoye" },
  { id: "m4", name: "Lev Petrov" },
  { id: "m5", name: "Sara Lindqvist" },
  { id: "m6", name: "Tomás Reyes" },
  { id: "m7", name: "Hana Mori" },
];
export const SAMPLE_INVITES: SeatInvite[] = [{ id: "i1", email: "jules.fontaine@fernhill.example", invitedBy: "Aiko Brandt", sent: "3 days ago" }];
