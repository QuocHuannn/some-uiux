/** Pure helpers for the Model Picker: grouping, search, filters and number formatting. */

export type ModelSpeed = "fast" | "balanced" | "deep";

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  description?: string;
  /** Context window in tokens. */
  context?: number;
  /** USD per 1M tokens. */
  price?: { input: number; output: number };
  speed?: ModelSpeed;
  tags?: string[];
  /** A small pill after the name, e.g. "Default" or "New". */
  badge?: string;
  disabled?: boolean;
  /** Replaces the description while the model is disabled. */
  disabledReason?: string;
}

export interface ModelGroup {
  provider: string;
  models: ModelOption[];
}

export const SPEED_LABEL: Record<ModelSpeed, string> = { fast: "Fast", balanced: "Balanced", deep: "Deep thinking" };
export const SPEED_BARS: Record<ModelSpeed, number> = { fast: 3, balanced: 2, deep: 1 };

/** 200000 -> "200k", 1000000 -> "1M", 1500000 -> "1.5M". */
export function formatContext(tokens: number): string {
  if (tokens >= 1_000_000) return `${+(tokens / 1_000_000).toFixed(2)}M`;
  if (tokens >= 1000) return `${+(tokens / 1000).toFixed(1)}k`;
  return String(tokens);
}

export function formatPrice(usd: number): string {
  return usd === 0 ? "Free" : `$${+usd.toFixed(3)}`;
}

/** Name hits rank 0, provider and tag hits 1, description hits 2; -1 for no match. Every word of the query must match. */
export function matchRank(m: ModelOption, query: string): number {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  const name = m.name.toLowerCase();
  const rest = [m.provider, ...(m.tags ?? [])].join(" ").toLowerCase();
  const desc = (m.description ?? "").toLowerCase();
  let rank = 0;
  for (const w of words) {
    if (name.includes(w)) continue;
    if (rest.includes(w)) rank = Math.max(rank, 1);
    else if (desc.includes(w)) rank = Math.max(rank, 2);
    else return -1;
  }
  return rank;
}

/** Filter by search and by capability chips (all chips must match), group by provider in the order given, name hits first. */
export function groupModels(models: ModelOption[], query: string, chips: string[]): ModelGroup[] {
  const order: string[] = [];
  const by: Record<string, { m: ModelOption; rank: number; at: number }[]> = {};
  models.forEach((m, at) => {
    if (!chips.every((c) => m.tags?.includes(c))) return;
    const rank = matchRank(m, query);
    if (rank < 0) return;
    if (!by[m.provider]) {
      by[m.provider] = [];
      order.push(m.provider);
    }
    by[m.provider].push({ m, rank, at });
  });
  return order.map((provider) => ({ provider, models: by[provider].sort((a, b) => a.rank - b.rank || a.at - b.at).map((x) => x.m) }));
}

/** Screen-reader text for a row, numbers in words. */
export function spokenModel(m: ModelOption): string {
  const parts = [m.provider];
  if (m.context !== undefined) parts.push(`${formatContext(m.context)} token context`);
  if (m.price) parts.push(`${formatPrice(m.price.input)} in \u00B7 ${formatPrice(m.price.output)} out per 1M tokens`);
  if (m.speed) parts.push(SPEED_LABEL[m.speed]);
  if (m.tags?.length) parts.push(m.tags.join(", "));
  return parts.join(". ");
}
