/** @registry part-of="model-router" */
// Original some-uiux design. Routing-strategy vocabulary cross-checked against BerriAI/litellm (MIT, © 2023 Berri AI)
// litellm/ui/litellm-dashboard/src/components/routing_groups/strategy.ts @7490ecc; no code taken.

/** A model the gateway can send to. */
export interface RouterModel {
  id: string;
  /** "Atlas 4". */
  model: string;
  /** "Arcwell". */
  provider: string;
  /** Two letters for the mark. Default: the provider's first two letters. */
  monogram?: string;
}

export type FallbackTrigger = "error" | "timeout" | "rate-limit";
export type RouteStrategy = "fallback" | "balance";

export interface RouteTarget {
  modelId: string;
  /** Balance only: share of traffic, any positive scale (they are normalised). */
  weight: number;
  /** Seconds before the call counts as timed out. */
  timeoutSec: number;
}

export interface ModelRoute {
  id: string;
  name: string;
  /** Which requests take this route, as written in the gateway: `model = "chat-default"`. */
  match: string;
  /** The catch-all route: always last, cannot be deleted or rematched. */
  catchAll?: boolean;
  strategy: RouteStrategy;
  targets: RouteTarget[];
  /** Fallback: what moves a request on to the next model. */
  fallbackOn: FallbackTrigger[];
  /** Retries on the same model before moving on (fallback) or picking another (balance). */
  retries: number;
  cache: { enabled: boolean; ttlSec: number };
  /** Last 24 hours: requests each model answered, and how many of those came to it as a fallback. */
  traffic?: { modelId: string; requests: number; fallbacks?: number }[];
}

export type HopOutcome = "ok" | "error" | "timeout" | "rate-limit" | "cached" | "skipped";

export interface TestHop {
  modelId: string;
  outcome: HopOutcome;
  /** Time the attempt took. */
  ms?: number;
  /** HTTP status, when there was one. */
  status?: number;
  /** Attempts on this model (1 + retries used). */
  attempts?: number;
}

export const TRIGGERS: { value: FallbackTrigger; label: string; hint: string }[] = [
  { value: "error", label: "Errors", hint: "5xx from the provider" },
  { value: "timeout", label: "Timeouts", hint: "No answer in time" },
  { value: "rate-limit", label: "Rate limits", hint: "429 from the provider" },
];

export const CACHE_TTLS = [
  { value: "300", label: "5 minutes" },
  { value: "3600", label: "1 hour" },
  { value: "86400", label: "24 hours" },
];

export const SERIES = ["var(--chart-1, oklch(0.585 0.2 277))", "var(--chart-3, oklch(0.66 0.14 160))", "var(--chart-4, oklch(0.74 0.15 75))", "var(--chart-2, oklch(0.62 0 0))", "var(--chart-5, oklch(0.62 0.19 20))"];

export const monogramOf = (m: Pick<RouterModel, "provider" | "monogram">) => (m.monogram ?? m.provider.replace(/[^A-Za-z0-9]/g, "").slice(0, 2)).slice(0, 2);

/** Weights as whole percents that add up to 100 (largest remainder). Zero weights stay zero. */
export function shares(weights: number[]): number[] {
  const total = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (total <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (Math.max(0, w) / total) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((s, v) => s + v, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i] as const)
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left > 0 && weights[i]! > 0) {
        out[i]! += 1;
        left -= 1;
      }
    });
  return out;
}

/** Move item `from` to `to` in a copy. */
export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

export const sameRoutes = (a: ModelRoute[], b: ModelRoute[]) => JSON.stringify(a) === JSON.stringify(b);

export interface RouteErrors {
  name?: string;
  match?: string;
  targets?: string;
  weights?: string;
}

export function validateRoute(r: ModelRoute, others: ModelRoute[]): RouteErrors {
  const e: RouteErrors = {};
  if (!r.name.trim()) e.name = "Name the route.";
  else if (others.some((o) => o.name.trim().toLowerCase() === r.name.trim().toLowerCase())) e.name = "Another route has this name.";
  if (!r.catchAll && !r.match.trim()) e.match = "Say which requests take this route.";
  if (r.targets.length === 0) e.targets = "Add at least one model.";
  if (r.strategy === "balance" && r.targets.length > 0 && r.targets.every((t) => !(t.weight > 0))) e.weights = "Give at least one model a weight above zero.";
  return e;
}

export const hasErrors = (e: RouteErrors) => Object.values(e).some(Boolean);

export const OUTCOME_TEXT: Record<HopOutcome, string> = {
  ok: "Answered",
  cached: "Answered from cache",
  error: "Error",
  timeout: "Timed out",
  "rate-limit": "Rate limited",
  skipped: "Not tried",
};

/** "1.2 s", "840 ms". */
export const msText = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(ms >= 10_000 ? 0 : 1)} s` : `${Math.round(ms)} ms`);

/**
 * What a gateway would do for one request on this route, given how each model behaves: walk the chain (fallback) or
 * start at the heaviest model and go down by weight (balance; models with weight 0 get no traffic), retry, and stop at
 * the first answer. A failure that is not one of `fallbackOn` ends the request unanswered, in both strategies.
 * Models after the end are "skipped".
 */
export function simulate(route: ModelRoute, behaviour: (modelId: string) => { outcome: Exclude<HopOutcome, "skipped" | "cached">; ms: number }): TestHop[] {
  if (route.cache.enabled && route.targets.length > 0 && behaviour("__cache__").outcome === "ok") return [{ modelId: route.targets[0]!.modelId, outcome: "cached", ms: 12, status: 200, attempts: 0 }];
  const order = route.strategy === "balance" ? route.targets.filter((t) => t.weight > 0).sort((a, b) => b.weight - a.weight) : route.targets;
  const hops: TestHop[] = [];
  let answered = false;
  for (const t of order) {
    if (answered) {
      hops.push({ modelId: t.modelId, outcome: "skipped" });
      continue;
    }
    const b = behaviour(t.modelId);
    const outcome = b.outcome === "timeout" ? "timeout" : b.outcome;
    const attempts = outcome === "ok" ? 1 : 1 + route.retries;
    const ms = outcome === "timeout" ? t.timeoutSec * 1000 * attempts : b.ms * attempts;
    hops.push({ modelId: t.modelId, outcome, ms, status: outcome === "ok" ? 200 : outcome === "rate-limit" ? 429 : outcome === "error" ? 503 : undefined, attempts });
    if (outcome === "ok") answered = true;
    else if (!route.fallbackOn.includes(outcome)) {
      answered = true; // The failure does not trigger a fallback: the request ends here, unanswered.
    }
  }
  return hops;
}
