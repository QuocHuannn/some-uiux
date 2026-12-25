export interface RolloutEnvironment {
  id: string;
  name: string;
  /** People this environment serves. */
  users: number;
  /** Production gets the ramp-step check. */
  production?: boolean;
}

export interface RolloutSegment {
  id: string;
  label: string;
  /** People in the segment: one number for every environment, or per environment id. Segment members always get the flag. */
  users: number | Record<string, number>;
}

export interface RolloutState {
  /** 0–100: share of everyone not already in a chosen segment. */
  percent: number;
  segments: string[];
}

export type RolloutValue = Record<string, RolloutState>;

export interface RolloutIssue {
  env: string;
  kind: "jump" | "ahead" | "pullback";
  from: number;
  to: number;
  /** jump: the next ramp step; ahead: the previous environment's percentage. The one-tap fix sets it. */
  fix?: number;
  /** ahead: the environment it would overtake. */
  prev?: string;
  /** pullback: at most this many people lose the feature (segments counted as if they did not overlap). */
  lost?: number;
}

/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/feature-flag-rollout/feature-flag-rollout.tsx @51b9077 (the checking half). Rewritten: segment sizes may differ per environment, overlapping segments are bounded (a range, not a sum), bad numbers are clamped instead of read as NaN, unknown environment ids are ignored, and the readback says "up to" when segments may overlap. */

export const DEFAULT_STEPS: readonly number[] = [1, 5, 10, 25, 50, 100];

const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const count = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
/** A percentage clamped to 0–100; anything that is not a finite number is 0. */
export const clampPercent = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n * 10) / 10)) : 0);

/** The state of one environment, read defensively from a value object (prototype keys and bad shapes become empty). */
export function stateOf(value: RolloutValue | undefined, env: string): RolloutState {
  const raw = value && typeof value === "object" && own(value, env) ? value[env] : undefined;
  if (!raw || typeof raw !== "object") return { percent: 0, segments: [] };
  return { percent: clampPercent(raw.percent), segments: Array.isArray(raw.segments) ? [...new Set(raw.segments.filter((s): s is string => typeof s === "string"))] : [] };
}

export const segmentUsers = (segment: RolloutSegment, env: string) => (typeof segment.users === "object" && segment.users !== null ? (own(segment.users, env) ? count(segment.users[env]) : 0) : count(segment.users));

export interface Reach {
  /** Fewest people who get it (segments overlap completely). */
  min: number;
  /** Most people who get it (segments do not overlap). */
  max: number;
  total: number;
}

/**
 * People who get the flag: everyone in the chosen segments plus `percent` of the rest. Segments may overlap, so the reach
 * is a range: at least the biggest segment, at most their sum (never more than the environment).
 */
export function rolloutReach(env: RolloutEnvironment, state: RolloutState, segments: readonly RolloutSegment[]): Reach {
  const total = count(env.users);
  const sizes = segments.filter((s) => state.segments.includes(s.id)).map((s) => Math.min(total, segmentUsers(s, env.id)));
  const low = Math.min(total, sizes.reduce((a, b) => Math.max(a, b), 0));
  const high = Math.min(total, sizes.reduce((a, b) => a + b, 0));
  const p = clampPercent(state.percent) / 100;
  // Segment members all get it and the percentage samples the rest, so reach grows with the people inside segments:
  // the fewest when the segments overlap completely, the most when they do not overlap at all.
  const reach = (inSegments: number) => inSegments + Math.round((total - inSegments) * p);
  return { min: reach(low), max: reach(high), total };
}

/** Rollout changes worth a second look: a production jump past the next ramp step, an environment ahead of the one before it, and a pullback. */
export function checkRollout(environments: readonly RolloutEnvironment[], saved: RolloutValue, draft: RolloutValue, segments: readonly RolloutSegment[] = [], steps: readonly number[] = DEFAULT_STEPS): RolloutIssue[] {
  const ramp = [...new Set(steps.map(clampPercent))].filter((s) => s > 0).sort((a, b) => a - b);
  const issues: RolloutIssue[] = [];
  environments.forEach((env, i) => {
    const before = stateOf(saved, env.id);
    const after = stateOf(draft, env.id);
    const next = ramp.find((s) => s > before.percent);
    if (env.production && next !== undefined && after.percent > next) issues.push({ env: env.id, kind: "jump", from: before.percent, to: after.percent, fix: next });
    const prev = environments[i - 1];
    if (prev) {
      const prevPercent = stateOf(draft, prev.id).percent;
      if (after.percent > prevPercent) issues.push({ env: env.id, kind: "ahead", from: before.percent, to: after.percent, fix: prevPercent, prev: prev.name });
    }
    // A lower percentage or a dropped segment takes the flag from someone (flag services hash people into the percentage),
    // unless everyone has it now. The count is an upper estimate: members of a dropped segment outside the new percentage,
    // plus the percentage points given up among everyone outside the old segments.
    const total = count(env.users);
    const dropped = Math.min(total, segments.filter((s) => before.segments.includes(s.id) && !after.segments.includes(s.id)).reduce((sum, s) => sum + segmentUsers(s, env.id), 0));
    if ((after.percent < before.percent || dropped > 0) && after.percent < 100 && total > 0) {
      const outside = Math.max(0, total - rolloutReach(env, { percent: 0, segments: before.segments }, segments).min);
      const lost = Math.min(total, Math.round(dropped * (1 - after.percent / 100) + (Math.max(0, before.percent - after.percent) / 100) * outside));
      issues.push({ env: env.id, kind: "pullback", from: before.percent, to: after.percent, lost });
    }
  });
  return issues;
}

/** True when two values roll out the same way (segment order and unknown keys do not matter). */
export function sameRollout(environments: readonly RolloutEnvironment[], a: RolloutValue, b: RolloutValue) {
  return environments.every((env) => {
    const x = stateOf(a, env.id);
    const y = stateOf(b, env.id);
    return x.percent === y.percent && x.segments.length === y.segments.length && x.segments.every((s) => y.segments.includes(s));
  });
}
