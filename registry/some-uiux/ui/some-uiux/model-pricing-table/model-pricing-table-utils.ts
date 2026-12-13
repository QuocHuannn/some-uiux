/**
 * Original some-uiux design.
 *
 * Prices and arithmetic of the ModelPricingTable block: per-model token rates, credit packs with bonus tiers, unit
 * scaling and the monthly estimate. No React, so a pricing API or a server-rendered page can share it.
 */

export interface PricedModel {
  id: string;
  name: string;
  /** Who serves it, e.g. "Provider A". */
  provider?: string;
  /** Two letters for the monogram. Default the first two of the name. */
  mark?: string;
  /** Context window in tokens. */
  context: number;
  /** Short capability tags: Vision, Reasoning, Tools… They become filters. */
  tags?: string[];
  /** Dollars per 1M input tokens. */
  input: number;
  /** Dollars per 1M cached input tokens. Omit when the model has no cache. */
  cached?: number;
  /** Dollars per 1M output tokens. Omit for models with no output (embeddings). */
  output?: number;
}

export interface PricePack {
  id: string;
  /** Dollars. */
  price: number;
  /** Extra credits in percent, e.g. 5 for +5%. */
  bonus?: number;
  popular?: boolean;
}

export type PriceUnit = "1M" | "1K";
export type PriceMode = "standard" | "batch";

export interface EstimateInput {
  /** Millions of input tokens a month. */
  input: number;
  /** Millions of output tokens a month. */
  output: number;
  /** Share of input served from the cache, 0–1. */
  cachedShare: number;
}

/** A rate per 1M tokens in the chosen unit and mode. */
export const rate = (perMillion: number, unit: PriceUnit, mode: PriceMode, batchDiscount: number) => (perMillion / (unit === "1K" ? 1000 : 1)) * (mode === "batch" ? 1 - batchDiscount : 1);

/** "$3.00", "$0.003", "$0.00015": two decimals at least, more only when the number needs them. */
export const price = (dollars: number, currency = "USD", locale = "en-US") =>
  new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: dollars !== 0 && Math.abs(dollars) < 0.01 ? 6 : 2 }).format(dollars);

/** "200K", "1M", "8K" tokens. */
export const contextLabel = (tokens: number) => (tokens >= 1_000_000 ? `${+(tokens / 1_000_000).toFixed(1)}M` : `${Math.round(tokens / 1000)}K`);

export interface Estimate {
  input: number;
  cached: number;
  output: number;
  total: number;
}

/** Monthly dollars for a model at the given volume; the cached share falls back to full input price without a cache. */
export function estimate(m: PricedModel, v: EstimateInput, mode: PriceMode, batchDiscount: number): Estimate {
  const k = mode === "batch" ? 1 - batchDiscount : 1;
  const share = m.cached === undefined ? 0 : Math.min(1, Math.max(0, v.cachedShare));
  const input = v.input * (1 - share) * m.input * k;
  const cached = v.input * share * (m.cached ?? 0) * k;
  const output = v.output * (m.output ?? 0) * k;
  return { input, cached, output, total: input + cached + output };
}

/** Credits a pack gives, bonus included. */
export const packCredits = (p: PricePack, creditsPerDollar: number) => Math.round(p.price * creditsPerDollar * (1 + (p.bonus ?? 0) / 100));

/** The smallest pack that covers `credits`, or the largest when none does. */
export function bestPack(packs: PricePack[], credits: number, creditsPerDollar: number) {
  const sorted = [...packs].sort((a, b) => a.price - b.price);
  return sorted.find((p) => packCredits(p, creditsPerDollar) >= credits) ?? sorted[sorted.length - 1];
}
