import { dateText } from "@/lib/some-uiux/utils";

export interface CancelReason {
  id: string;
  label: string;
}

/*
 * Adapted from polarsource/polar (Apache-2.0, © 2023 Polar Software Inc)
 * clients/apps/web/src/components/CustomerPortal/{CustomerCancellationModal.tsx,CustomerPauseSubscriptionModal.tsx} @1149fe2.
 * Modified by some-uiux.
 *
 * Data of the CancelFlow block: the reasons, the offers a reason can lead to, and the date and price helpers, kept free
 * of React so a server can apply the same offer.
 */

/** The survey, in the order people pick them most. */
export const CANCEL_REASONS: CancelReason[] = [
  { id: "too_expensive", label: "It costs too much" },
  { id: "unused", label: "I don't use it enough" },
  { id: "missing_features", label: "It's missing something I need" },
  { id: "quality", label: "The results aren't good enough" },
  { id: "switched_service", label: "I'm moving to another tool" },
  { id: "too_complex", label: "It's too hard to set up" },
  { id: "other", label: "Something else" },
];

interface OfferText {
  /** Replaces the default heading of the offer. */
  title?: string;
  /** Replaces the default sentence under it. */
  description?: string;
}

export type CancelOffer =
  | ({ kind: "pause"; /** Lengths to choose from, in months. */ months: number[] } & OfferText)
  | ({ kind: "discount"; percentOff: number; /** How many charges it covers. */ charges: number } & OfferText)
  | ({ kind: "downgrade"; plan: string; /** Price in cents per interval. */ amount: number; /** What the smaller plan keeps. */ keeps: string[] } & OfferText);

export interface CancelPlan {
  name: string;
  /** What one charge costs, in cents. */
  amount: number;
  interval: "month" | "year";
}

export type CancelResult = { ok: true } | { ok: false; error: string };

export const cancelMoney = (cents: number, currency = "USD", locale = "en-US") =>
  new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(cents / 100);

export const cancelDate = (iso: string, locale = "en-US") => dateText(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }), new Date(iso));

/** ISO date `months` after `iso` (UTC, day clamped to the month's end): when a pause ends. */
export function addMonths(iso: string, months: number) {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + months;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last))).toISOString();
}

/** The default heading and sentence of an offer, for this plan. */
export function offerCopy(offer: CancelOffer, plan: CancelPlan, periodEnd: string, currency?: string, locale?: string): { title: string; description: string } {
  const per = plan.interval === "year" ? "year" : "month";
  if (offer.kind === "pause") {
    return {
      title: offer.title ?? "Pause instead of canceling",
      description: offer.description ?? `Keep your work, settings and history. Nothing is charged while paused, and ${plan.name} picks up where you left off. The pause starts on ${cancelDate(periodEnd, locale)}.`,
    };
  }
  if (offer.kind === "discount") {
    const off = Math.round((plan.amount * (100 - offer.percentOff)) / 100);
    const span = offer.charges === 1 ? `your next ${per}` : `the next ${offer.charges} ${per}s`;
    return {
      title: offer.title ?? `Stay for ${offer.percentOff}% off`,
      description: offer.description ?? `Pay ${cancelMoney(off, currency, locale)} instead of ${cancelMoney(plan.amount, currency, locale)} for ${span}. Then the price goes back to normal; you can still cancel any time.`,
    };
  }
  return {
    title: offer.title ?? `Switch to ${offer.plan}`,
    description: offer.description ?? `Keep the basics for ${offer.amount === 0 ? "free" : `${cancelMoney(offer.amount, currency, locale)} a ${per}`} from ${cancelDate(periodEnd, locale)}, instead of losing everything.`,
  };
}
