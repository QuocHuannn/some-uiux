/** The failover story as a pure function of time: weights, health, checks, instance states and the request stream. */

export type CheckMark = "pass" | "fail";
export type RegionTone = "ok" | "warn" | "bad" | "busy";

/** Step lengths in ms at speed 1. */
export const FAILOVER_DURATIONS = [2600, 3400, 2600, 2800, 3200, 3600];

/** Time between two requests leaving the clients, and the two legs of their trip, in ms at speed 1. The story length is a multiple of it, so the stream loops without a seam. */
export const REQUEST_EVERY = 200;
export const LEG_IN = 620;
export const LEG_OUT = 760;
/** Most requests on screen at once. */
export const POOL = Math.ceil((LEG_IN + LEG_OUT) / REQUEST_EVERY) + 1;

export interface FailoverInput {
  /** Primary share of traffic while both regions are healthy, 0–1. */
  share: number;
  /** Instances per region. */
  instances: number;
  /** Primary instances that go down, in the order they fail (see failureOrder). */
  order: readonly number[];
}

export interface RegionFrame {
  status: { kind: "healthy" | "failing" | "out" | "repairing" | "passing" | "warming"; n: number; tone: RegionTone };
  /** Last three health checks, newest first. */
  checks: CheckMark[];
  /** Per instance: up or down. */
  up: boolean[];
  /** Share of this region's requests that fail, 0–1. */
  errors: number;
}

export interface FailoverFrame {
  /** Primary weight now, 0–1. */
  weight: number;
  primary: RegionFrame;
  secondary: RegionFrame;
  /** Share of all requests failing, 0–1. */
  errors: number;
  /** Share of the full load on the secondary, 0–1, for its latency. */
  secondaryLoad: number;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Deterministic 0–1 noise for a request index, so every replay routes the same requests the same way. */
export function noise(k: number, salt: number): number {
  const x = Math.sin(k * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Which instances fail and in what order: spread over the grid rather than in reading order. */
export function failureOrder(instances: number, down: number): number[] {
  return Array.from({ length: instances }, (_, k) => k)
    .sort((a, b) => noise(a, 7) - noise(b, 7))
    .slice(0, Math.min(instances, Math.max(1, down)));
}

export function failoverStarts(durations: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0, t = 0; i < durations.length; t += durations[i]!, i += 1) out.push(t);
  return out;
}

export function failoverFrame(atIn: number, starts: readonly number[], total: number, d: FailoverInput): FailoverFrame {
  const at = ((atIn % total) + total) % total;
  let i = 0;
  while (i + 1 < starts.length && at >= starts[i + 1]!) i += 1;
  const e = at - (starts[i] ?? 0);
  const n = d.instances;
  const allUp = Array.from({ length: n }, () => true);
  const { order } = d;
  const down = order.length;
  const upWith = (downCount: number) => allUp.map((_, k) => order.indexOf(k) < 0 || order.indexOf(k) >= downCount);
  const pass: CheckMark[] = ["pass", "pass", "pass"];
  const healthy: RegionFrame = { status: { kind: "healthy", n: 0, tone: "ok" }, checks: pass, up: allUp, errors: 0 };
  const errorsOf = (up: boolean[]) => up.filter((u) => !u).length / n;

  let weight = d.share;
  let primary = healthy;
  if (i === 1) {
    const downCount = Math.min(down, Math.max(0, Math.floor((e - 300) / 340) + 1));
    const fails = e >= 2400 ? 2 : e >= 1200 ? 1 : 0;
    const up = upWith(downCount);
    primary = {
      status: fails ? { kind: "failing", n: fails, tone: "warn" } : { kind: "healthy", n: 0, tone: "ok" },
      checks: pass.map((c, k) => (k < fails ? "fail" : c)),
      up,
      errors: errorsOf(up),
    };
  } else if (i === 2) {
    const up = upWith(down);
    const out = e >= 300;
    weight = d.share * (1 - smooth((e - 500) / 1400));
    primary = { status: out ? { kind: "out", n: 3, tone: "bad" } : { kind: "failing", n: 2, tone: "warn" }, checks: out ? ["fail", "fail", "fail"] : ["fail", "fail", "pass"], up, errors: errorsOf(up) };
  } else if (i === 3) {
    const back = Math.min(down, Math.max(0, Math.floor((e - 600) / 360) + 1));
    const up = upWith(down - back);
    weight = 0;
    primary = { status: { kind: "repairing", n: 0, tone: "busy" }, checks: ["fail", "fail", "fail"], up, errors: errorsOf(up) };
  } else if (i === 4) {
    const passes = e >= 2200 ? 3 : e >= 1300 ? 2 : e >= 400 ? 1 : 0;
    weight = 0;
    primary = {
      status: passes >= 3 ? { kind: "warming", n: 0, tone: "busy" } : passes ? { kind: "passing", n: passes, tone: "busy" } : { kind: "out", n: 3, tone: "bad" },
      checks: (["fail", "fail", "fail"] as CheckMark[]).map((c, k) => (k < passes ? "pass" : c)),
      up: allUp,
      errors: 0,
    };
  } else if (i === 5) {
    const ramp = smooth((e - 200) / 2800);
    weight = d.share * ramp;
    primary = { status: ramp >= 1 ? { kind: "healthy", n: 0, tone: "ok" } : { kind: "warming", n: Math.round(ramp * 100), tone: "busy" }, checks: pass, up: allUp, errors: 0 };
  }
  return { weight, primary, secondary: healthy, errors: weight * primary.errors, secondaryLoad: 1 - weight };
}

export interface RequestDot {
  /** Leg and progress along it, 0–1. */
  leg: "in" | "out";
  t: number;
  to: "primary" | "secondary";
  /** Turns into an error near the end of its trip. */
  error: boolean;
}

/**
 * Requests on screen at `at`: one leaves every REQUEST_EVERY ms, is routed by the weight when it reaches the manager,
 * and fails if its region's error share says so at that moment. Times before 0 wrap to the end of the story, so the
 * stream never gaps when it loops.
 */
export function requestsAt(at: number, starts: readonly number[], total: number, d: FailoverInput): (RequestDot & { k: number })[] {
  const out: (RequestDot & { k: number })[] = [];
  const life = LEG_IN + LEG_OUT;
  const last = Math.floor(at / REQUEST_EVERY);
  // Requests per loop: a request before 0 is the same request as the one that far before the end.
  const per = Math.round(total / REQUEST_EVERY);
  for (let k = last; k * REQUEST_EVERY > at - life; k -= 1) {
    const age = at - k * REQUEST_EVERY;
    if (age < 0) continue;
    const arrive = k * REQUEST_EVERY + LEG_IN;
    const f = failoverFrame(arrive, starts, total, d);
    const id = per > 0 ? ((k % per) + per) % per : k;
    const to = noise(id, 1) < f.weight ? "primary" : "secondary";
    const region = to === "primary" ? f.primary : f.secondary;
    const error = noise(id, 2) < region.errors;
    out.push(age < LEG_IN ? { k, leg: "in", t: age / LEG_IN, to, error } : { k, leg: "out", t: (age - LEG_IN) / LEG_OUT, to, error });
  }
  return out;
}
