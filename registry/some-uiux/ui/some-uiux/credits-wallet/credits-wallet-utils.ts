import { dateText } from "@/lib/some-uiux/utils";

export type LedgerKind = "topup" | "auto" | "usage" | "grant" | "expiry" | "refund";

export interface LedgerEntry {
  id: string;
  /** ISO date and time. */
  at: string;
  kind: LedgerKind;
  description: string;
  /** Credits, positive in and negative out. */
  amount: number;
  /** Balance after this entry. */
  balance: number;
}

export interface CreditGrant {
  id: string;
  label: string;
  /** Credits granted. */
  amount: number;
  /** Credits still unspent. */
  remaining: number;
  /** ISO date it lapses. */
  expiresAt: string;
}

export interface CreditPack {
  id: string;
  /** Price in cents. */
  price: number;
  credits: number;
  /** Extra credits on top, shown as "+5%". */
  bonus?: number;
  /** Marks the pack most people pick. */
  popular?: boolean;
}

export interface AutoRecharge {
  enabled: boolean;
  /** Buy when the balance falls below this many credits. */
  threshold: number;
  /** The pack it buys. */
  packId: string;
}

/*
 * Adapted from polarsource/polar (Apache-2.0, © 2023 Polar Software Inc)
 * clients/apps/web/src/components/{Wallet/WalletCard.tsx,CustomerPortal/CustomerPortalWallet.tsx} @1149fe2.
 * Modified by some-uiux.
 *
 * Data and arithmetic of the CreditsWallet block: ledger entries, expiring grants, top-up packs, auto-recharge
 * settings, and the runway and expiry helpers. No React, so a server can compute the same numbers.
 */

export const LEDGER_LABEL: Record<LedgerKind, string> = {
  topup: "Top-up",
  auto: "Auto-recharge",
  usage: "Usage",
  grant: "Grant",
  expiry: "Expired",
  refund: "Refund",
};

export const formatCredits = (n: number, locale = "en-US") => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);

export const walletMoney = (cents: number, currency = "USD", locale = "en-US") =>
  new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(cents / 100);

const DAY = 86_400_000;

/** Whole days from `today` to `iso` (negative when past). */
export const daysUntil = (iso: string, today: string) => Math.ceil((Date.parse(iso) - Date.parse(today)) / DAY);

/** Days the balance lasts at the daily burn, or null without a burn. */
export const runwayDays = (balance: number, dailyBurn?: number) => (dailyBurn && dailyBurn > 0 ? Math.max(0, Math.floor(balance / dailyBurn)) : null);

/** Credits of a custom amount (cents), at the rate of the cheapest pack without a bonus. */
export function creditsFor(cents: number, packs: CreditPack[]) {
  const base = packs.find((p) => !p.bonus) ?? packs[0];
  return base ? Math.floor((cents * base.credits) / base.price) : 0;
}

/** Grants still holding credits, soonest expiry first: the order they are spent in. */
export const liveGrants = (grants: CreditGrant[], today: string) => grants.filter((g) => g.remaining > 0 && daysUntil(g.expiresAt, today) > 0).sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt));

export const shortDay = (iso: string, locale = "en-US") => dateText(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }), new Date(iso));

export const stamp = (iso: string, locale = "en-US") => dateText(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }), new Date(iso));
