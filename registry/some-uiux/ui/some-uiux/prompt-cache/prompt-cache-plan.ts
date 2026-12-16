/** @registry part-of="prompt-cache" */
/** Pure cost and latency plan for the prompt cache illustration: one result per request from the prefix, the cache state and the prices. */

export interface PromptCacheSegment {
  id: string;
  label: string;
  tokens: number;
  /** CSS colour; defaults to the chart series. */
  color?: string;
}

export interface PromptCacheRequest {
  /** What the user asked; read in the request's description and passed to onRequest. */
  message?: string;
  /** Size of the new message, the part that is never cached. */
  tokens: number;
  /** Simulated seconds since the previous request. */
  gap?: number;
}

export interface PromptCachePrices {
  /** Dollars per million input tokens. */
  inputPrice: number;
  cacheWritePrice: number;
  cacheReadPrice: number;
}

export type PromptCacheKind = "write" | "hit" | "partial";

export interface PromptCacheResult {
  index: number;
  /** Simulated seconds since the first request. */
  time: number;
  kind: PromptCacheKind;
  /** Index of the first segment that did not match (segments.length on a full hit, 0 on a write). */
  breakAt: number;
  cachedTokens: number;
  writtenTokens: number;
  processedTokens: number;
  cost: number;
  uncachedCost: number;
  firstToken: number;
  uncachedFirstToken: number;
  /** This request carried an edit to the change segment. */
  changed: boolean;
  /** The cache was empty or had expired. */
  cold: boolean;
  message?: string;
}

export type FirstTokenModel = (tokens: { processed: number; cached: number }) => number;

/** Illustrative latency: a constant start-up cost, time to prefill uncached tokens, and a far smaller time per cached token. */
export const defaultFirstToken: FirstTokenModel = ({ processed, cached }) => 0.38 + processed / 36_000 + cached / 450_000;

/** Request times in simulated seconds (the first is 0). */
export function requestTimes(requests: PromptCacheRequest[]): number[] {
  let t = 0;
  return requests.map((r, i) => (i === 0 ? 0 : (t += Math.max(0, r.gap ?? 30))));
}

/**
 * Every request's outcome. Matching runs left to right and stops at the first segment whose version differs from the
 * cached one; `edits` lists the requests that carry an edit to segment `changeIndex`.
 */
export function planCache(segments: PromptCacheSegment[], requests: PromptCacheRequest[], prices: PromptCachePrices, ttl: number, edits: readonly number[], changeIndex: number, firstToken: FirstTokenModel = defaultFirstToken): PromptCacheResult[] {
  const times = requestTimes(requests);
  const prefix = segments.reduce((a, s) => a + s.tokens, 0);
  const versions = segments.map(() => 0);
  let cached: number[] | null = null;
  let lastUse = -Infinity;
  const M = 1_000_000;
  return requests.map((r, index) => {
    const time = times[index]!;
    const changed = edits.includes(index) && changeIndex >= 0;
    if (changed) versions[changeIndex]! += 1;
    const cold = cached === null || time - lastUse > ttl;
    let breakAt = 0;
    if (!cold && cached) {
      while (breakAt < segments.length && cached[breakAt] === versions[breakAt]) breakAt++;
    }
    const cachedTokens = segments.slice(0, breakAt).reduce((a, s) => a + s.tokens, 0);
    const writtenTokens = prefix - cachedTokens;
    const processedTokens = writtenTokens + r.tokens;
    const kind: PromptCacheKind = cold || breakAt === 0 ? "write" : breakAt === segments.length ? "hit" : "partial";
    cached = versions.slice();
    lastUse = time;
    return {
      index,
      time,
      kind,
      breakAt: kind === "write" ? 0 : breakAt,
      cachedTokens: kind === "write" ? 0 : cachedTokens,
      writtenTokens: kind === "write" ? prefix : writtenTokens,
      processedTokens: kind === "write" ? prefix + r.tokens : processedTokens,
      cost: ((kind === "write" ? 0 : cachedTokens) * prices.cacheReadPrice + (kind === "write" ? prefix : writtenTokens) * prices.cacheWritePrice + r.tokens * prices.inputPrice) / M,
      uncachedCost: ((prefix + r.tokens) * prices.inputPrice) / M,
      firstToken: firstToken({ processed: kind === "write" ? prefix + r.tokens : processedTokens, cached: kind === "write" ? 0 : cachedTokens }),
      uncachedFirstToken: firstToken({ processed: prefix + r.tokens, cached: 0 }),
      changed,
      cold,
      message: r.message,
    };
  });
}

/** Totals over the requests so far: input cost saved, and the first-token speedup on requests that read the cache. */
export function cacheSummary(results: PromptCacheResult[]) {
  const cost = results.reduce((a, r) => a + r.cost, 0);
  const uncached = results.reduce((a, r) => a + r.uncachedCost, 0);
  const hits = results.filter((r) => r.kind !== "write");
  const ft = hits.reduce((a, r) => a + r.firstToken, 0) / Math.max(1, hits.length);
  const uft = hits.reduce((a, r) => a + r.uncachedFirstToken, 0) / Math.max(1, hits.length);
  return { cost, uncached, saved: uncached > 0 ? 1 - cost / uncached : 0, hits: hits.length, firstToken: ft, uncachedFirstToken: uft, speedup: hits.length && ft > 0 ? uft / ft : 0 };
}
