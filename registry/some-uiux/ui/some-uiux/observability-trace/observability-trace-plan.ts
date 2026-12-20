/** Trace maths and the story as a pure function of time: where the playhead is, what each span and service shows. */

export interface TraceSpan {
  id: string;
  name: string;
  service: string;
  /** Parent span id; the span without one is the root. */
  parent?: string;
  /** Start and duration in ms from the start of the trace. */
  start: number;
  duration: number;
  /** A failed span: true, or a short badge such as "timeout" or "503". */
  error?: boolean | string;
}

/** A span in tree order; `parent` is normalised (orphans hang off the root). */
export interface TraceRow extends TraceSpan {
  depth: number;
  end: number;
  /** Time not covered by children. */
  self: number;
}

/** Orders spans as a tree (parent first, children by start) with depth and self time. Spans with a missing parent hang off the root. */
export function traceRows(spans: readonly TraceSpan[]): TraceRow[] {
  if (!spans.length) return [];
  const ids = new Set(spans.map((s) => s.id));
  const root = spans.find((s) => !s.parent || !ids.has(s.parent)) ?? spans[0]!;
  const kids = new Map<string, TraceSpan[]>();
  for (const s of spans) {
    if (s === root) continue;
    const p = s.parent && ids.has(s.parent) ? s.parent : root.id;
    kids.set(p, [...(kids.get(p) ?? []), s]);
  }
  const out: TraceRow[] = [];
  const seen = new Set<string>();
  const walk = (s: TraceSpan, depth: number, parent: string | undefined) => {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    const children = [...(kids.get(s.id) ?? [])].sort((a, b) => a.start - b.start);
    // Self time: the span minus the union of its children.
    let covered = 0;
    let reach = s.start;
    for (const c of children) {
      const a = Math.max(reach, c.start);
      const b = Math.min(s.start + s.duration, c.start + c.duration);
      if (b > a) covered += b - a;
      reach = Math.max(reach, c.start + c.duration);
    }
    out.push({ ...s, parent, depth, end: s.start + s.duration, self: Math.max(0, s.duration - covered) });
    for (const c of children) walk(c, depth + 1, s.id);
  };
  walk(root, 0, undefined);
  return out;
}

/** The chain that set the total: from each span, the child that ended last, then whatever ended before that child began. */
export function criticalPath(rows: readonly TraceRow[]): Set<string> {
  const on = new Set<string>();
  const visit = (r: TraceRow) => {
    on.add(r.id);
    let t = r.end + 0.001;
    const children = rows.filter((c) => c.parent === r.id);
    for (;;) {
      const next = children.filter((c) => c.end <= t && !on.has(c.id)).sort((a, b) => b.end - a.end)[0];
      if (!next) break;
      visit(next);
      t = next.start + 0.001;
    }
  };
  if (rows[0]) visit(rows[0]);
  return on;
}

export interface StoryStep {
  kind: "request" | "fanout" | "slow" | "finish" | "error" | "path";
  /** Trace window the playhead sweeps, in ms (equal for the settled steps). */
  from: number;
  to: number;
  /** Story length in ms at speed 1. */
  duration: number;
}

const SWEEP = 6;
const REST = 300;

/** Steps for a trace: sweeps up to the slow span, through it and to the end, then the error and the critical path. */
export function traceSteps(rows: readonly TraceRow[], slowId: string | undefined): StoryStep[] {
  const total = rows[0]?.end ?? 0;
  const slow = rows.find((r) => r.id === slowId);
  const first = rows[1]?.start ?? total * 0.05;
  const s0 = Math.min(first + 1, slow?.start ?? total);
  const s1 = Math.max(s0, slow?.start ?? s0);
  const s2 = Math.max(s1, slow?.end ?? s1);
  const sweep = (kind: StoryStep["kind"], from: number, to: number): StoryStep => ({ kind, from, to, duration: Math.max(1300, (to - from) * SWEEP) + REST });
  const steps = [sweep("request", 0, s0), sweep("fanout", s0, s1), sweep("slow", s1, s2), sweep("finish", s2, total)];
  if (rows.some((r) => r.error)) steps.push({ kind: "error", from: total, to: total, duration: 2600 });
  steps.push({ kind: "path", from: total, to: total, duration: 3000 });
  return steps;
}

export interface TraceFrame {
  step: StoryStep["kind"];
  /** Playhead in trace ms. */
  head: number;
  /** Per row: share of the bar drawn (0–1) and whether its row is visible yet. */
  rows: { p: number; shown: number }[];
  /** Critical path highlighted. */
  path: boolean;
  /** Packets on the service map: edge index and 0–1 progress. */
  packets: { edge: number; t: number }[];
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeEnds = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.1 ? 5 * t * t : t > 0.9 ? 1 - 5 * (1 - t) * (1 - t) : t);
const PACKET = 420;

/** Story time when the playhead reaches trace time `t`. */
function storyAt(t: number, steps: readonly StoryStep[], starts: readonly number[]): number {
  for (let i = 0; i < steps.length; i += 1) {
    const s = steps[i]!;
    if (s.to > s.from && t <= s.to) return (starts[i] ?? 0) + ((t - s.from) / (s.to - s.from)) * (s.duration - REST);
  }
  return Infinity;
}

export function traceFrame(at: number, steps: readonly StoryStep[], starts: readonly number[], rows: readonly TraceRow[], edgeOf: readonly number[]): TraceFrame {
  let i = 0;
  while (i + 1 < starts.length && at >= starts[i + 1]!) i += 1;
  const s = steps[i]!;
  const e = at - (starts[i] ?? 0);
  const head = s.to > s.from ? s.from + (s.to - s.from) * easeEnds(clamp01(e / (s.duration - REST))) : s.to;
  const packets: TraceFrame["packets"] = [];
  const frameRows = rows.map((r, k) => {
    const p = r.duration > 0 ? clamp01((head - r.start) / r.duration) : head >= r.start ? 1 : 0;
    const begin = storyAt(r.start, steps, starts);
    const edge = edgeOf[k] ?? -1;
    if (edge >= 0 && at >= begin && at < begin + PACKET) packets.push({ edge, t: (at - begin) / PACKET });
    return { p, shown: head >= r.start ? clamp01((at - begin) / 160) : 0 };
  });
  return { step: s.kind, head, rows: frameRows, path: s.kind === "path", packets };
}
