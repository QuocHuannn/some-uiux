/** @registry part-of="mixture-of-experts" */
/** Pure routing plan for the mixture of experts illustration: gate scores, top-k choices, capacity and loads. */

export interface MoeTokenInput {
  /** Token text with its leading space, as a tokenizer writes it (" Lisbon"). */
  text: string;
  /** Router weights listed in the same order as the experts; any values of zero or more, scaled to sum to 1. */
  scores?: number[];
}

export interface MoeRoute {
  index: number;
  token: string;
  /** Normalized gate scores, one per expert (sum 1). */
  scores: number[];
  /** Chosen experts, best first (top k by score, ties in expert order). */
  experts: number[];
  /** Blend weights over the chosen experts that took the token, renormalized; 0 for a skipped one. */
  weights: number[];
  /** Chosen experts that were already full and skipped the token. */
  dropped: number[];
  /** Load of every expert after this token. */
  loads: number[];
}

export interface MoePlan {
  routes: MoeRoute[];
  capacity: number;
  /** Final load per expert. */
  loads: number[];
}

/** Stable sample scores for a token without its own: a small hash of the text spread over the experts. */
export function sampleScores(text: string, experts: number): number[] {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  const out: number[] = [];
  for (let e = 0; e < experts; e++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const u = ((h >>> 0) % 1000) / 1000;
    out.push(Math.pow(u, 3) + 0.02);
  }
  return out;
}

export function normalize(scores: number[]): number[] {
  const sum = scores.reduce((a, b) => a + Math.max(0, b), 0);
  return sum > 0 ? scores.map((s) => Math.max(0, s) / sum) : scores.map(() => 1 / scores.length);
}

/** Routes the words in order; each specialist holds ceil(factor × tokens × k ÷ experts) of them (no limit for Infinity). */
export function planRoutes(tokens: MoeTokenInput[], experts: number, k: 1 | 2, capacityFactor = 1): MoePlan {
  const capacity = Number.isFinite(capacityFactor) ? Math.max(1, Math.ceil((capacityFactor * tokens.length * k) / experts)) : Infinity;
  const loads = new Array<number>(experts).fill(0);
  const routes = tokens.map((t, index): MoeRoute => {
    const raw = t.scores && t.scores.length === experts ? t.scores : sampleScores(t.text, experts);
    const scores = normalize(raw);
    const order = scores.map((s, e) => ({ s, e })).sort((a, b) => b.s - a.s || a.e - b.e);
    const chosen = order.slice(0, Math.min(k, experts)).map((o) => o.e);
    const dropped: number[] = [];
    for (const e of chosen) {
      if (loads[e]! < capacity) loads[e]! += 1;
      else dropped.push(e);
    }
    const kept = chosen.filter((e) => !dropped.includes(e));
    const keptSum = kept.reduce((a, e) => a + scores[e]!, 0);
    const weights = chosen.map((e) => (dropped.includes(e) || keptSum === 0 ? 0 : scores[e]! / keptSum));
    return { index, token: t.text, scores, experts: chosen, weights, dropped, loads: loads.slice() };
  });
  return { routes, capacity, loads };
}

/** Mean load over the busiest expert's load: 100% means perfectly even. */
export function balanceOf(loads: number[]): number {
  const max = Math.max(0, ...loads);
  if (max === 0) return 1;
  return loads.reduce((a, b) => a + b, 0) / loads.length / max;
}
