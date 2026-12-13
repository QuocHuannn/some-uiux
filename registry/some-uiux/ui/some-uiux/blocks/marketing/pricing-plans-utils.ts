import type { ReactNode } from "react";

/** One price: the amount shown big, an optional struck-through `was`, the period after it and a note under it. */
export interface PlanPrice {
  amount: ReactNode;
  was?: ReactNode;
  per?: ReactNode;
  note?: ReactNode;
  /** A seat meter under the price, for a launch price with limited seats. */
  seats?: PlanSeats;
}

/** Limited seats: `claimed` taken, `held` in checkouts now (drawn pale), the rest left. */
export interface PlanSeats {
  total: number;
  claimed: number;
  held?: number;
  /** The noun after the count: "launch seats" in "6 of 20 launch seats left". Default "seats". */
  noun?: string;
}

/** One price, or one per billing option (keys are billing option values). */
export type PlanPriceInput = PlanPrice | Record<string, PlanPrice>;

export interface PlanCta {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  /** Shows the button without an action (e.g. "Included in your plan"). */
  disabled?: boolean;
  /** One short line under the button. */
  hint?: ReactNode;
}

export interface PlanHighlight {
  icon?: ReactNode;
  label: ReactNode;
  value: ReactNode;
}

export interface PlanFeature {
  label: ReactNode;
  /** Default true. false shows a dash and mutes the line. */
  included?: boolean;
  tooltip?: ReactNode;
}

export interface PricingPlan {
  id: string;
  name: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  price: PlanPriceInput;
  featured?: boolean;
  cta: PlanCta;
  highlights?: PlanHighlight[];
  featuresTitle?: ReactNode;
  features?: PlanFeature[];
  footnote?: ReactNode;
  /** Audience values this plan is sold under; without it the plan always shows. */
  audience?: string[];
  /** Billing option values this plan is sold under; without it the plan shows for every billing option. */
  billing?: string[];
  /** A short line at the right of a split card's head when it has no switch. */
  aside?: ReactNode;
}

export interface BillingOption {
  value: string;
  label: ReactNode;
  badge?: ReactNode;
}

export interface PricingBilling {
  options: BillingOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** above (default): over the cards. featured: in the head of the featured card that bills by option. */
  placement?: "above" | "featured";
}

export interface AudienceOption {
  value: string;
  label: ReactNode;
  hint?: ReactNode;
}

export interface PricingAudience {
  options: AudienceOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export const DEFAULT_ACCENT = "#6366f1";

export function isKeyedPrice(price: PlanPriceInput): price is Record<string, PlanPrice> {
  return !("amount" in price);
}

/** The price shown for a billing option: the keyed one, else the first key, or the single price. */
export function resolvePrice(price: PlanPriceInput, billing: string | undefined): PlanPrice {
  if (!isKeyedPrice(price)) return price;
  return (billing !== undefined ? price[billing] : undefined) ?? Object.values(price)[0] ?? { amount: "" };
}

/** Whether a plan bills by option: a keyed price, or plan.billing. */
export function billsByOption(plan: PricingPlan): boolean {
  return isKeyedPrice(plan.price) || (plan.billing?.length ?? 0) > 0;
}

/** Whether a plan is sold under this audience and billing. */
export function planVisible(plan: PricingPlan, audience: string | undefined, billing: string | undefined): boolean {
  if (audience !== undefined && plan.audience && !plan.audience.includes(audience)) return false;
  if (billing !== undefined && plan.billing && !plan.billing.includes(billing)) return false;
  return true;
}

function toNumber(v: number | string): number {
  if (typeof v === "number") return v;
  const n = Number(v.replace(/[^0-9.,-]/g, "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : Number.NaN;
}

/** Percent saved by paying `yearly` once instead of `monthly` twelve times, rounded: savePercent("$29", "$278") → 20. */
export function savePercent(monthly: number | string, yearly: number | string): number {
  const m = toNumber(monthly);
  const y = toNumber(yearly);
  if (!(m > 0) || !Number.isFinite(y)) return 0;
  return Math.max(0, Math.round((1 - y / (m * 12)) * 100));
}

/** Compare table cell: true ✓, false –, or text. */
export type CompareValue = boolean | ReactNode;

export interface ComparePlan {
  id: string;
  name: ReactNode;
  price?: ReactNode;
  cta?: { label: ReactNode; href?: string; onClick?: () => void; disabled?: boolean };
  featured?: boolean;
}

export interface CompareRow {
  label: ReactNode;
  tooltip?: ReactNode;
  /** A Preview link beside the row (a counted row: templates, formats). */
  href?: string;
  /** Per plan id. */
  values: Record<string, CompareValue>;
}

export interface CompareGroup {
  title: ReactNode;
  rows: CompareRow[];
}

/** A row whose values are the same for every plan (hidden by "Show only differences"). */
export function rowIsSame(row: CompareRow, plans: ComparePlan[]): boolean {
  const vals = plans.map((p) => row.values[p.id]);
  const key = (v: CompareValue) => (typeof v === "boolean" || typeof v === "string" || typeof v === "number" ? String(v) : v == null ? "false" : Symbol());
  const first = key(vals[0]);
  return vals.every((v) => key(v) === first);
}

export interface FaqItem {
  id?: string;
  question: ReactNode;
  answer: ReactNode;
}

/** A stable id for an FAQ item: its id, or its question as a slug. */
export function faqId(item: FaqItem, i: number): string {
  if (item.id) return item.id;
  if (typeof item.question === "string") {
    const slug = item.question.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (slug) return slug;
  }
  return `q-${i}`;
}
