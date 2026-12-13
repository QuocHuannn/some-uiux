/** @registry part-of="capability-ladder" */
import type { ReactNode } from "react";

/** The four rungs, in the order every gap climbs them. */
export type Rung = "reuse" | "install" | "build" | "hire";
export type RungState = "done" | "skipped" | "active" | "waiting" | "failed" | "pending";

export interface GapStep {
  rung: Rung;
  state: RungState;
  /** What the agent said about this rung. A pending rung without text reads "Not reached". */
  text?: ReactNode;
}

export interface Gap {
  id: string;
  title: ReactNode;
  /** What happened on each rung. A rung that is missing is pending. */
  steps: GapStep[];
  /** Overrides the label read from the steps ("Building", "Needs you", "Hired a bot"). */
  label?: ReactNode;
}

/** working: a rung in progress; needs-you: a rung waits on a person; closed: a rung got it done; stuck: a rung failed; queued: nothing started. */
export type GapState = "working" | "needs-you" | "closed" | "stuck" | "queued";

export interface GapStatus {
  state: GapState;
  label: ReactNode;
  /** The rung the state comes from, null while queued. */
  rung: Rung | null;
}

export const RUNGS: Rung[] = ["reuse", "install", "build", "hire"];

export const RUNG_LABEL: Record<Rung, string> = { reuse: "Reuse", install: "Install", build: "Build", hire: "Hire" };

/** A rung's state in words, for the button name ("Build in progress"). */
export const STATE_WORDS: Record<RungState, string> = {
  done: "done",
  skipped: "skipped",
  active: "in progress",
  waiting: "needs you",
  failed: "failed",
  pending: "not reached",
};

const WORKING: Record<Rung, string> = { reuse: "Reusing", install: "Installing", build: "Building", hire: "Hiring" };
const CLOSED: Record<Rung, string> = { reuse: "Reused a tool", install: "Installed a tool", build: "Built a tool", hire: "Hired a bot" };
const STUCK: Record<Rung, string> = { reuse: "Reuse failed", install: "Install failed", build: "Build failed", hire: "Hire failed" };

/** The gap's four rungs in order; a rung missing from `steps` comes back pending. */
export function rungsOf(gap: Pick<Gap, "steps">): GapStep[] {
  return RUNGS.map((rung) => gap.steps.find((s) => s.rung === rung) ?? { rung, state: "pending" });
}

/**
 * The gap's state, label and rung, read from its steps. A person comes first: a rung that waits on you wins over one
 * in progress, then a failed rung, then a done one. Nothing started reads as queued.
 */
export function gapStatus(gap: Gap): GapStatus {
  const rungs = rungsOf(gap);
  const find = (state: RungState) => rungs.find((s) => s.state === state);
  const last = (state: RungState) => [...rungs].reverse().find((s) => s.state === state);
  let status: GapStatus;
  const waiting = find("waiting");
  const active = find("active");
  const failed = last("failed");
  const done = last("done");
  if (waiting) status = { state: "needs-you", label: "Needs you", rung: waiting.rung };
  else if (active) status = { state: "working", label: WORKING[active.rung], rung: active.rung };
  else if (done) status = { state: "closed", label: CLOSED[done.rung], rung: done.rung };
  else if (failed) status = { state: "stuck", label: STUCK[failed.rung], rung: failed.rung };
  else status = { state: "queued", label: "Queued", rung: null };
  return gap.label != null ? { ...status, label: gap.label } : status;
}

/** The four segments in words: "Reuse skipped, Install skipped, Build in progress, Hire not reached". */
export function rungsText(gap: Pick<Gap, "steps">): string {
  return rungsOf(gap)
    .map((s) => `${RUNG_LABEL[s.rung]} ${STATE_WORDS[s.state]}`)
    .join(", ");
}
