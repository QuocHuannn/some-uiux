/**
 * Types, the sample plan and the built-in simulation for Agent Orchestrator. The simulation is an async generator, the
 * same shape a real run hook takes, so it doubles as a reference for the event order.
 */

import type { ReactNode } from "react";

export interface OrchestratorSubtask {
  id: string;
  /** Heads the lane. */
  title: string;
  /** Shown as this subtask's line in the lead's plan. */
  instruction?: string;
  /** Pin the subtask to a worker; otherwise it goes to the next worker in order. */
  workerId?: string;
}

export interface OrchestratorWorker {
  id: string;
  name: string;
  mark?: ReactNode;
}

export type OrchestratorEvent =
  | { type: "plan"; subtask: OrchestratorSubtask }
  | { type: "dispatch"; subtaskId: string; workerId?: string }
  | { type: "tool"; subtaskId: string; tool: string; target?: string }
  | { type: "toolResult"; subtaskId: string; text?: string }
  | { type: "output"; subtaskId: string; delta: string; newLine?: boolean }
  /** Each usage event adds to the count; without subtaskId it is charged to the lead. */
  | { type: "usage"; subtaskId?: string; tokens: number; cost: number }
  | { type: "error"; subtaskId: string; message: string; retryInMs?: number }
  | { type: "retry"; subtaskId: string }
  | { type: "result"; subtaskId: string; text: string }
  | { type: "fail"; subtaskId: string; message: string }
  | { type: "summary"; delta: string }
  | { type: "done" };

export interface OrchestratorRunContext {
  goal: string;
  plan: OrchestratorSubtask[];
  workers: OrchestratorWorker[];
  /** The live concurrency limit; read it before every dispatch. */
  concurrency: () => number;
  signal: AbortSignal;
}

export type OrchestratorRun = (context: OrchestratorRunContext) => AsyncIterable<OrchestratorEvent>;

export interface OrchestratorLaneResult {
  subtask: OrchestratorSubtask;
  worker?: OrchestratorWorker;
  status: "returned" | "failed" | "stopped";
  text: string;
  tokens: number;
  cost: number;
  ms: number;
}

export interface OrchestratorResult {
  summary: string;
  tokens: number;
  cost: number;
  wallMs: number;
  sequentialMs: number;
  speedup: number;
  lanes: OrchestratorLaneResult[];
}

/* ── Sample: release notes for a mobile app ── */

export const sampleGoal = "Draft the release notes for version 3.2 of the field app";

export const sampleLead: OrchestratorWorker = { id: "lead", name: "Atlas Max 5" };

export const sampleWorkers: OrchestratorWorker[] = [
  { id: "kestrel", name: "Kestrel K2" },
  { id: "nova", name: "Nova 5" },
  { id: "corvid", name: "Corvid Mini" },
  { id: "lumen", name: "Lumen 4 Pro" },
];

export const samplePlan: OrchestratorSubtask[] = [
  { id: "merged", title: "What merged since 3.1", instruction: "List the merged pull requests since the 3.1 tag and group them by screen", workerId: "kestrel" },
  { id: "crashes", title: "Crash rate in the beta", instruction: "Compare crash-free sessions between 3.1 and the 3.2 beta", workerId: "nova" },
  { id: "tickets", title: "Beta feedback from support", instruction: "Pull support tickets that mention the beta and sort them by theme", workerId: "corvid" },
  { id: "issues", title: "Known issues still open", instruction: "Find open issues tagged 3.2 that users could run into", workerId: "lumen" },
  { id: "screens", title: "Screens that look different", instruction: "Diff the store screenshots and flag the ones that need a new capture", workerId: "kestrel" },
];

interface SampleCall {
  tool: string;
  target?: string;
  ms: number;
  tokens: number;
  output: string;
  result?: string;
  /** This call fails once with the message, then succeeds on retry. */
  failOnce?: string;
}

const SAMPLE_CALLS: Record<string, { calls: SampleCall[]; result: string }> = {
  merged: {
    calls: [
      { tool: "Read git log", target: "v3.1.0..main", ms: 900, tokens: 3100, output: "61 commits from 14 merged pull requests", result: "14 pull requests" },
      { tool: "Read pull requests", target: "#412–#447", ms: 1300, tokens: 8800, output: "Offline sync, the photo picker and the route map got the most changes", result: "Grouped by screen" },
      { tool: "Write findings", ms: 700, tokens: 1200, output: "Three user-facing changes, eleven fixes, no removals" },
    ],
    result: "Offline sync now retries in the background, the photo picker takes up to 20 images and the route map loads twice as fast.",
  },
  crashes: {
    calls: [
      { tool: "Query metrics", target: "crash_free_sessions, 14 days", ms: 1100, tokens: 2400, output: "3.1 sits at 99.1 percent, the beta at 99.6 percent", result: "2 series" },
      { tool: "Query metrics", target: "top crash signatures", ms: 1000, tokens: 2900, output: "The camera permission crash is gone; one new crash on tablets in landscape", result: "5 signatures" },
      { tool: "Write findings", ms: 600, tokens: 900, output: "Fewer crashes overall, one tablet crash still open" },
    ],
    result: "Crash-free sessions rose from 99.1 to 99.6 percent. One new tablet crash in landscape is still open.",
  },
  tickets: {
    calls: [
      { tool: "Search tickets", target: "tag:beta since:Nov 28", ms: 1000, tokens: 2600, output: "38 tickets, 9 of them about sync", result: "38 tickets", failOnce: "Help desk API returned 503" },
      { tool: "Read tickets", target: "9 sync tickets", ms: 1200, tokens: 6400, output: "Most people noticed that edits made offline no longer vanish" },
      { tool: "Write findings", ms: 600, tokens: 1100, output: "Sync praise, two asks for bulk photo delete" },
    ],
    result: "Beta testers mostly noticed that offline edits now stick. Two people asked for bulk delete in the photo picker.",
  },
  issues: {
    calls: [
      { tool: "Search issues", target: "label:3.2 is:open", ms: 800, tokens: 1900, output: "4 open issues, 1 visible to users", result: "4 issues" },
      { tool: "Read issue", target: "#451", ms: 900, tokens: 2300, output: "Map labels overlap on small phones in dark mode" },
    ],
    result: "One known issue is worth listing: map labels can overlap on small phones in dark mode.",
  },
  screens: {
    calls: [
      { tool: "Compare screenshots", target: "store set, 12 images", ms: 1400, tokens: 5200, output: "3 of 12 screenshots show the old photo picker", result: "3 changed" },
      { tool: "Write findings", ms: 500, tokens: 800, output: "Recapture the picker on phone, tablet and the dark set" },
    ],
    result: "Three store screenshots still show the old photo picker and need a new capture.",
  },
};

const SAMPLE_SUMMARY = [
  "Version 3.2 is mostly about working without a signal. Edits made offline now sync on their own when the connection returns, and beta testers noticed.",
  "",
  "- Offline sync retries in the background instead of dropping changes.",
  "- The photo picker takes up to 20 images at a time.",
  "- The route map opens about twice as fast.",
  "",
  "Crash-free sessions went from 99.1 to 99.6 percent. Before the store listing goes out, recapture three screenshots of the photo picker and mention one known issue with map labels in dark mode.",
].join("\n");

/** Price per 1K tokens for the sample workers (sample values, not real list prices). */
const SAMPLE_RATE: Record<string, number> = { lead: 0.006, kestrel: 0.003, nova: 0.0012, corvid: 0.0004, lumen: 0.0025 };

/* ── Simulation ── */

/** Waits ms of visible time: the demo holds still while the tab is hidden, like the clock on the card. */
function sleep(ms: number, signal: AbortSignal): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  if (signal.aborted) {
    reject(signal.reason);
    return promise;
  }
  let left = ms;
  let since = 0;
  let t: ReturnType<typeof setTimeout> | undefined;
  const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
  const finish = () => {
    signal.removeEventListener("abort", stop);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    resolve();
  };
  const arm = () => {
    since = performance.now();
    t = setTimeout(finish, left);
  };
  const onVisibility = () => {
    if (hidden()) {
      clearTimeout(t);
      left = Math.max(0, left - (performance.now() - since));
    } else arm();
  };
  const stop = () => {
    clearTimeout(t);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    reject(signal.reason);
  };
  signal.addEventListener("abort", stop, { once: true });
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
  if (!hidden()) arm();
  return promise;
}

/** Splits text into chunks of a few words, the way a model streams. */
function chunks(text: string, size = 3): string[] {
  const words = text.split(" ");
  const out: string[] = [];
  for (let i = 0; i < words.length; i += size) out.push(words.slice(i, i + size).join(" ") + (i + size < words.length ? " " : ""));
  return out;
}

/** How long the simulation waits for a dispatch or return packet to land before going on. */
export const PACKET_MS = 460;

/**
 * The default run hook. Plans each subtask in turn, starts lanes while the live limit allows, plays two or three
 * scripted tool calls per lane with token counts, lets the ticket search fail once (HTTP 503, retried after 2s) and
 * ends with the lead streaming its summary. Subtasks without a script get a generic read and write. Prices are sample
 * values.
 */
export async function* simulateOrchestration({ plan, workers, concurrency, signal }: OrchestratorRunContext): AsyncGenerator<OrchestratorEvent> {
  const events: OrchestratorEvent[] = [];
  let wake: (() => void) | null = null;
  const push = (e: OrchestratorEvent) => {
    events.push(e);
    wake?.();
    wake = null;
  };
  const rateOf = (wid?: string) => SAMPLE_RATE[wid ?? ""] ?? 0.002;

  // 1. The lead plans.
  yield { type: "usage", tokens: 1800, cost: 1.8 * rateOf("lead") };
  for (const subtask of plan) {
    await sleep(420, signal);
    yield { type: "plan", subtask };
  }
  await sleep(300, signal);

  // 2. Workers, at most concurrency() at a time.
  const queue = [...plan];
  let active = 0;
  let finished = 0;
  let nextWorker = 0;
  const work = async (subtask: OrchestratorSubtask) => {
    const workerId = subtask.workerId ?? workers[nextWorker++ % Math.max(1, workers.length)]?.id;
    const script = SAMPLE_CALLS[subtask.id] ?? {
      calls: [
        { tool: "Read sources", ms: 1000, tokens: 2400, output: `Collected what is known about ${subtask.title.toLowerCase()}` },
        { tool: "Write findings", ms: 600, tokens: 900, output: "Findings written for the lead" },
      ],
      result: `Findings for ${subtask.title.toLowerCase()} are ready.`,
    };
    try {
      push({ type: "dispatch", subtaskId: subtask.id, workerId });
      await sleep(PACKET_MS, signal);
      for (const call of script.calls) {
        push({ type: "tool", subtaskId: subtask.id, tool: call.tool, target: call.target });
        if (call.failOnce) {
          await sleep(call.ms * 0.6, signal);
          push({ type: "error", subtaskId: subtask.id, message: call.failOnce, retryInMs: 2000 });
          await sleep(2000, signal);
          push({ type: "retry", subtaskId: subtask.id });
          push({ type: "tool", subtaskId: subtask.id, tool: call.tool, target: call.target });
        }
        await sleep(call.ms * 0.4, signal);
        let first = true;
        for (const delta of chunks(call.output)) {
          push({ type: "output", subtaskId: subtask.id, delta, newLine: first });
          first = false;
          await sleep((call.ms * 0.6) / Math.max(1, chunks(call.output).length), signal);
        }
        push({ type: "usage", subtaskId: subtask.id, tokens: call.tokens, cost: (call.tokens / 1000) * rateOf(workerId) });
        push({ type: "toolResult", subtaskId: subtask.id, text: call.result });
      }
      push({ type: "result", subtaskId: subtask.id, text: script.result });
      await sleep(PACKET_MS, signal);
    } catch {
      // Aborted: the run is over.
    } finally {
      active--;
      finished++;
      wake?.();
      wake = null;
    }
  };

  while (finished < plan.length) {
    while (queue.length && active < Math.max(1, Math.min(4, concurrency()))) {
      active++;
      void work(queue.shift()!);
    }
    while (events.length) yield events.shift()!;
    if (signal.aborted) return;
    if (finished >= plan.length) break;
    // Wait for the next event, a finished lane, or a short tick so a raised limit releases queued lanes at once.
    const { promise, resolve } = Promise.withResolvers<void>();
    wake = resolve;
    const t = setTimeout(resolve, 120);
    await promise;
    clearTimeout(t);
  }
  while (events.length) yield events.shift()!;
  if (signal.aborted) return;

  // 3. The lead merges.
  await sleep(300, signal);
  for (const delta of chunks(SAMPLE_SUMMARY, 4)) {
    yield { type: "summary", delta };
    await sleep(70, signal);
  }
  yield { type: "usage", tokens: 4200, cost: 4.2 * rateOf("lead") };
  yield { type: "done" };
}
