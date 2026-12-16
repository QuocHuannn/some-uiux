/** Pure helpers for Retention Explorer: retention rates, size-weighted averages, cohort trends and colour steps. No React. */

export interface RetentionCohort {
  /** Row label: "Jan '26". */
  label: string;
  /** How many signed up in the cohort. */
  size: number;
  /** How many were still active in period 1, 2, 3…; null (or missing) for periods the cohort has not reached yet. */
  retained: (number | null)[];
}

export interface RetentionSegment {
  id: string;
  label: string;
  /** Oldest cohort first. Give every segment the same cohort labels so the grid can rewash in place. */
  cohorts: RetentionCohort[];
}

export type Rates = (number | null)[][];

/** Share still active per cohort and period, null where the cohort has not got there. */
export function ratesOf(cohorts: RetentionCohort[], periods: number): Rates {
  return cohorts.map((c) => Array.from({ length: periods }, (_, p) => {
    const v = c.retained[p];
    return v === null || v === undefined || c.size <= 0 ? null : Math.min(1, Math.max(0, v / c.size));
  }));
}

/** The longest run of periods any cohort in any segment has reached. */
export function periodCount(segments: RetentionSegment[]): number {
  return Math.max(0, ...segments.flatMap((s) => s.cohorts.map((c) => c.retained.length)));
}

/** Size-weighted average retention per period over the cohorts that reached it. */
export function averageOf(cohorts: RetentionCohort[], periods: number): (number | null)[] {
  return Array.from({ length: periods }, (_, p) => {
    let kept = 0;
    let base = 0;
    for (const c of cohorts) {
      const v = c.retained[p];
      if (v === null || v === undefined || c.size <= 0) continue;
      kept += v;
      base += c.size;
    }
    return base > 0 ? kept / base : null;
  });
}

/**
 * The trend at one period: the weighted rate of the newest `n` cohorts that reached it against the oldest `n`, in
 * points. Null when fewer than 2n cohorts reached the period.
 */
export function trendAt(cohorts: RetentionCohort[], period: number, n = 3): { rate: number | null; change: number | null } {
  const reached = cohorts.filter((c) => c.size > 0 && c.retained[period] !== null && c.retained[period] !== undefined);
  const rate = (cs: RetentionCohort[]) => {
    const base = cs.reduce((s, c) => s + c.size, 0);
    return base > 0 ? cs.reduce((s, c) => s + (c.retained[period] ?? 0), 0) / base : null;
  };
  const all = rate(reached);
  if (reached.length < n * 2) return { rate: all, change: null };
  const newest = rate(reached.slice(-n));
  const oldest = rate(reached.slice(0, n));
  return { rate: all, change: newest !== null && oldest !== null ? newest - oldest : null };
}

/** Seven colour steps, chosen to stay clear of the middle of the ramp so cell text keeps its contrast either way. */
export const STEP_MIX = [8, 17, 27, 37, 57, 71, 85];
/** The first step whose cells take card-coloured text. */
export const INK_FLIP = 4;

/** The colour step of a rate on a scale from `lo` to `hi`. */
export function stepOf(rate: number, lo: number, hi: number): number {
  const t = hi - lo > 1e-9 ? (rate - lo) / (hi - lo) : 1;
  return Math.min(STEP_MIX.length - 1, Math.max(0, Math.floor(t * STEP_MIX.length)));
}

/** The lowest and highest rate in every segment, so colours mean the same thing across a segment switch. */
export function rateRange(all: Rates[]): [number, number] {
  let lo = 1;
  let hi = 0;
  for (const rates of all) for (const row of rates) for (const v of row) if (v !== null) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  return lo > hi ? [0, 1] : [lo, hi];
}

export const pct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`;
export const signedPts = (v: number) => `${v < 0 ? "\u2212" : "+"}${Math.abs(v * 100).toFixed(1)} pts`;
