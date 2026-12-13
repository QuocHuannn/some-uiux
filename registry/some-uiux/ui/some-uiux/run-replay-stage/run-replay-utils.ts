/** @registry part-of="run-replay-stage" */
/**
 * The pure parts of Run Replay Stage: a recorded run, and what it looked like at any moment of its clock given the
 * visitor's decision on the ask.
 */
import type { ReactNode } from "react";
import type { ChartDatum, ChartSeries } from "@/components/ui/some-uiux/chart/chart";
import type { Actor, ActorState, Span } from "@/lib/some-uiux/types";

/** One recorded call. `found` is what it turned up, which builds into the answer. */
export interface ReplaySpan extends Span {
  found?: { title: string; text: string };
}

export interface ReplayChart {
  label: string;
  /** Key of the category field. */
  x: string;
  series: ChartSeries[];
  data: ChartDatum[];
  /** How many rows at the end grow in with the answer; the rows before are shown from the start. Default 1. */
  landsWithAnswer?: number;
  /** One colour per bar, in row order, to mark the rows the answer is about. */
  barColors?: string[];
  format?: (v: number) => string;
}

export interface ReplayRun {
  /** The question, shown in full from the first frame. */
  prompt: string;
  actors: Actor[];
  spans: ReplaySpan[];
  /** The run stops to ask a person. `decidedAt` and `decision` are what happened in the recording. */
  approval?: { actor: string; at: number; title: string; detail?: string; detailAs?: "code" | "text"; decidedAt?: number; decision?: "approved" | "denied" };
  answer?: { at: number; text: ReactNode };
  chart?: ReplayChart;
  /** What happens on a no: spans that do not run, the answer and chart after it. Without it a no stops the run at the ask. */
  denied?: { skip?: string[]; answer?: ReactNode; chart?: Partial<ReplayChart> };
}

export type Decision = "approved" | "denied" | null;

/** The clock's range: from the first call that landed to the end of the run. */
export function runBounds(run: ReplayRun) {
  const start = Math.min(...run.spans.map((s) => s.startedAt));
  const ends = run.spans.map((s) => s.endedAt ?? s.startedAt);
  const first = Math.min(...ends);
  const end = Math.max(...ends, run.answer?.at ?? 0, run.approval?.decidedAt ?? 0);
  return { start, first, end };
}

/** Clock time for a scroll progress. */
export const clockAt = (run: ReplayRun, p: number) => {
  const b = runBounds(run);
  return b.first + Math.min(1, Math.max(0, p)) * (b.end - b.first);
};
/** Scroll progress for a clock time. */
export const progressAt = (run: ReplayRun, t: number) => {
  const b = runBounds(run);
  return b.end === b.first ? 0 : Math.min(1, Math.max(0, (t - b.first) / (b.end - b.first)));
};

/** Every moment worth a stop: each call landing and the ask, in order. */
export function ticks(run: ReplayRun, decision: Decision): { at: number; ask: boolean }[] {
  const skip = decision === "denied" ? new Set(run.denied?.skip ?? []) : new Set<string>();
  const list = run.spans.filter((s) => !skip.has(s.id) && s.endedAt !== undefined).map((s) => ({ at: s.endedAt!, ask: false }));
  if (run.approval) list.push({ at: run.approval.at, ask: true });
  return list.sort((a, b) => a.at - b.at);
}

export interface ReplaySnapshot {
  t: number;
  /** The decision in force: the visitor's, or the recorded one once the clock is past it. */
  decision: Decision;
  /** The ask is open and nobody has decided. */
  waiting: boolean;
  /** A no without a denied branch: the run went no further. */
  stopped: boolean;
  actors: Actor[];
  spans: Span[];
  landed: number;
  total: number;
  /** The latest calls, newest last. */
  latest: { span: ReplaySpan; running: boolean; ms: number }[];
  found: { id: string; title: string; text: string }[];
  answer?: ReactNode;
  chart?: { spec: ReplayChart; data: ChartDatum[] };
}

/** The run at clock time t. */
export function snapshot(run: ReplayRun, tIn: number, chosen: Decision): ReplaySnapshot {
  const ask = run.approval;
  const recorded = ask?.decidedAt !== undefined && tIn >= ask.decidedAt ? (ask.decision ?? "approved") : null;
  const decision: Decision = chosen ?? recorded;
  const stopped = decision === "denied" && !run.denied && !!ask;
  const t = stopped ? Math.min(tIn, ask!.at) : tIn;
  const skip = decision === "denied" ? new Set(run.denied?.skip ?? []) : new Set<string>();
  const all = run.spans.filter((s) => !skip.has(s.id));
  const started = all.filter((s) => s.startedAt <= t);
  const spans: Span[] = started.map((s) => (s.endedAt !== undefined && s.endedAt <= t ? s : { ...s, endedAt: undefined, outcome: undefined }));
  const landedSpans = started.filter((s) => s.endedAt !== undefined && s.endedAt <= t);
  const waiting = !!ask && t >= ask.at && !decision;
  const answered = !!run.answer && t >= run.answer.at && !stopped;

  // Actors appear as the run reaches them; their state follows their calls.
  const seen = new Set<string>();
  for (const s of started) {
    seen.add(s.from);
    seen.add(s.to);
  }
  const root = run.actors.find((a) => a.root) ?? run.actors.find((a) => a.type === "agent");
  const actors = run.actors
    .filter((a) => a.type === "human" || seen.has(a.id))
    .map((a): Actor => {
      let state: ActorState = "idle";
      if (a.type !== "human") {
        const mine = started.filter((s) => s.to === a.id || s.from === a.id);
        const running = mine.some((s) => s.endedAt === undefined || s.endedAt > t);
        state = running ? "busy" : mine.length ? "finished" : "idle";
        if (a.id === root?.id && !answered && !stopped) state = "busy";
        if (waiting && a.id === ask!.actor) state = "blocked";
      }
      return { ...a, state };
    });

  const latest = started
    .slice()
    .sort((a, b) => a.startedAt - b.startedAt)
    .slice(-3)
    .map((s) => {
      const running = s.endedAt === undefined || s.endedAt > t;
      return { span: s, running, ms: (running ? t : s.endedAt!) - s.startedAt };
    });
  const found = landedSpans
    .filter((s) => s.found)
    .sort((a, b) => a.endedAt! - b.endedAt!)
    .map((s) => ({ id: s.id, ...s.found! }));

  let chart: ReplaySnapshot["chart"];
  if (run.chart) {
    const spec: ReplayChart = decision === "denied" && run.denied?.chart ? { ...run.chart, ...run.denied.chart } : run.chart;
    const lands = spec.landsWithAnswer ?? 1;
    const keys = spec.series.map((s) => s.key);
    const data = answered ? spec.data : spec.data.map((row, i) => (i >= spec.data.length - lands ? { ...row, ...Object.fromEntries(keys.map((k) => [k, 0])) } : row));
    chart = { spec, data };
  }
  const answer = answered ? (decision === "denied" ? (run.denied?.answer ?? run.answer?.text) : run.answer?.text) : undefined;
  return { t, decision, waiting, stopped, actors, spans, landed: landedSpans.length, total: all.length, latest, found, answer, chart };
}

/** "0:08" from ms since the start. */
export function clockLabel(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** "7.0s" for a landed call, "4s" for one still running. */
export const durationLabel = (ms: number, running: boolean) => (running ? `${Math.max(0, Math.floor(ms / 1000))}s` : `${(ms / 1000).toFixed(1)}s`);

/** The three still frames: working (half way to the ask), the ask, and done. */
export function frameTimes(run: ReplayRun) {
  const b = runBounds(run);
  const ask = run.approval?.at ?? (b.first + b.end) / 2;
  return { working: Math.round((b.first + ask) / 2000) * 1000, ask, done: run.answer?.at ?? b.end };
}
