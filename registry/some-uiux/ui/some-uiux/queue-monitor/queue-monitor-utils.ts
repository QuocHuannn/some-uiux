/** @registry part-of="queue-monitor" */
export interface AgentQueue {
  id: string;
  /** "support-triage". */
  name: string;
  /** Jobs running now. */
  running: number;
  /** Concurrency limit in force: the override when there is one. null is no limit. */
  limit: number | null;
  /** The declared limit an override replaces. Set it while an override is active. */
  baseLimit?: number | null;
  /** Jobs waiting. */
  queued: number;
  /** How long the job at the head of the queue has waited, ms. null when nothing waits. */
  oldestWaitMs: number | null;
  /** Jobs finished per minute, oldest first (the last 30 minutes, say). */
  throughput: number[];
  paused: boolean;
}

export type QueueStatus = "paused" | "capacity" | "backed-up" | "idle" | "running";

// Adapted from triggerdotdev/trigger.dev (Apache-2.0, © 2023 Trigger.dev) apps/webapp/app/components/queues/{queue-thresholds.ts,QueueMetricCards.tsx} @0df2f58. Modified by some-uiux.

/** Head-of-line wait at which a queue reads as backed up. */
export const OLDEST_WAIT_WARNING_MS = 5 * 60_000;

/**
 * Running everything it is allowed to and still holding a backlog. A limit of 0 is zero capacity, not saturation:
 * `running >= 0` holds for every queue, so without the guard any backlog would read as at capacity.
 */
export function isAtCapacity({ running, queued, limit }: Pick<AgentQueue, "running" | "queued" | "limit">): boolean {
  if (limit == null || limit <= 0) return false;
  return running >= limit && queued > 0;
}

export function queueStatus(q: AgentQueue): QueueStatus {
  if (q.paused) return "paused";
  if (isAtCapacity(q)) return "capacity";
  if (q.oldestWaitMs != null && q.oldestWaitMs >= OLDEST_WAIT_WARNING_MS) return "backed-up";
  if (q.running === 0 && q.queued === 0) return "idle";
  return "running";
}

/** Needs a person: at capacity or backed up. Paused is a choice, not a fault. */
export const needsAttention = (q: AgentQueue) => ["capacity", "backed-up"].includes(queueStatus(q));

export function formatWait(ms: number | null): string {
  if (ms == null) return "–";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  if (ms < 3_600_000) return `${(ms / 60_000).toFixed(1)} min`;
  return `${(ms / 3_600_000).toFixed(1)} h`;
}

/** The limit an override asks for: a number, or a percent of the declared limit (rounded, at least 1). */
export function overrideValue(mode: "absolute" | "percent", value: number, base: number | null): number | null {
  if (!(value > 0)) return null;
  if (mode === "absolute") return Math.round(value);
  if (base == null || base <= 0) return null;
  return Math.max(1, Math.round((base * value) / 100));
}

/** Element-wise sum of series of the same length (shorter ones are aligned to the end). */
export function sumSeries(series: number[][]): number[] {
  const n = Math.max(0, ...series.map((s) => s.length));
  const out = Array.from({ length: n }, () => 0);
  for (const s of series) s.forEach((v, i) => (out[n - s.length + i]! += v));
  return out;
}

export const last = (s: number[]) => s[s.length - 1] ?? 0;
