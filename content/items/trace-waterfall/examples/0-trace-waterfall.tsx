"use client";

import { useEffect, useMemo, useState } from "react";
import { TraceWaterfall } from "@/components/ui/some-uiux/trace-waterfall/trace-waterfall";
import { Button } from "@/components/ui/some-uiux/button";
import { createAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent, Span } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Trace Waterfall";

const human: Actor = { id: "you", type: "human", label: "You" };
const atlas = (id: string, label: string): Actor => ({ id, type: "agent", label, model: "Atlas Max 5" });
const nova = (id: string, label: string): Actor => ({ id, type: "agent", label, model: "Nova 5" });
const lumen = (id: string, label: string): Actor => ({ id, type: "agent", label, model: "Lumen 2 Pro" });
const tool = (label: string): Actor => ({ id: `tool-${label.toLowerCase().replace(/\s+/g, "-")}`, type: "tool", label });
const toolId = (label: string) => tool(label).id;

/* ---------- 1 · a recorded run, replayed ---------- */

const REPLAY_ACTORS: Actor[] = [human, atlas("lead", "Release lead"), atlas("researcher", "Researcher"), atlas("writer", "Writer"), tool("Ticketry")];

/** The release run, as events at ms after the replay starts. */
const REPLAY: { at: number; event: AgentEvent }[] = [
  { at: 0, event: { type: "span.start", id: "lead", from: "you", to: "lead", summary: "Ship web-app v3.2" } },
  { at: 750, event: { type: "span.start", id: "ticketry", from: "lead", to: toolId("Ticketry"), summary: "list issues: milestone:v3.2 status:done" } },
  { at: 1850, event: { type: "span.end", id: "ticketry", output: { issues: 14 } } },
  { at: 1900, event: { type: "span.start", id: "research", from: "lead", to: "researcher", summary: "Compare commits since v3.1" } },
  { at: 1900, event: { type: "span.start", id: "write", from: "lead", to: "writer", summary: "Draft the release notes" } },
  { at: 6000, event: { type: "span.end", id: "research" } },
  { at: 7000, event: { type: "span.end", id: "write" } },
  { at: 7600, event: { type: "span.end", id: "lead" } },
];

function useReplay(epoch: number): AgentRun {
  const run = useMemo(() => createAgentRun(), []);
  useEffect(() => {
    run.emit([{ type: "reset" }, ...REPLAY_ACTORS.map((actor): AgentEvent => ({ type: "actor", actor }))]);
    const timers = REPLAY.map(({ at, event }) => setTimeout(() => run.emit(event), at));
    return () => timers.forEach(clearTimeout);
  }, [run, epoch]);
  return run;
}

/* ---------- 2 · a live run ---------- */

const LIVE_AGENTS = [
  { actor: atlas("writer", "Writer"), jobs: ["Draft summary", "Draft summary"] },
  { actor: nova("coder", "Coder"), jobs: ["Build chart"] },
  { actor: lumen("researcher", "Researcher"), jobs: ["Compare pricing"] },
];

function useLiveRun(): AgentRun {
  const run = useMemo(() => createAgentRun({ maxSpans: 3 }), []);
  useEffect(() => {
    run.emit([{ type: "reset" }, { type: "actor", actor: human }, ...LIVE_AGENTS.map(({ actor }): AgentEvent => ({ type: "actor", actor }))]);
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let n = 0;
    const launch = () => {
      const { actor, jobs } = LIVE_AGENTS[n % LIVE_AGENTS.length];
      const id = `live-${n}`;
      const failed = n % 7 === 2;
      const dur = 450 + ((n * 373) % 900);
      run.emit({ type: "span.start", id, from: "you", to: actor.id, summary: jobs[n % jobs.length] });
      const t = setTimeout(() => {
        timers.delete(t);
        run.emit({ type: "span.end", id, outcome: failed ? "failure" : "success", error: failed ? "Rate limited, retry in 2s" : undefined });
      }, dur);
      timers.add(t);
      n += 1;
    };
    launch();
    const loop = setInterval(launch, 900);
    return () => {
      clearInterval(loop);
      timers.forEach(clearTimeout);
    };
  }, [run]);
  return run;
}

/* ---------- 3 · a long run ---------- */

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LONG_TOTAL = 590_000;
const LONG_CALLS = 991;
const LONG_FAILED = 41;
const LONG_TOOLS = ["Web search", "Huddle", "Shell", "Shell", "Ticketry", "Shell", "Forge", "Forge", "Shell", "Huddle", "Forge", "Main DB"];

/** 991 calls: an orchestrator, 20 batches handed to three agents, and the tool calls inside each batch. */
function buildLong(): { actors: Actor[]; spans: Span[] } {
  const rand = rng(11);
  const t0 = 1_700_000_000_000;
  const agents = [atlas("researcher", "Researcher"), nova("coder", "Coder"), atlas("writer", "Writer")];
  const toolActors = [...new Set(LONG_TOOLS)].map(tool);
  const spans: Span[] = [];
  const batches = 20;
  const perBatch = Math.floor((LONG_CALLS - 1 - batches) / batches);
  let extra = LONG_CALLS - 1 - batches - perBatch * batches;
  let cursor = 0;
  let nTool = 0;
  for (let b = 0; b < batches; b++) {
    const agent = agents[b % agents.length];
    const batchId = `batch-${b}`;
    const start = cursor;
    const count = perBatch + (extra-- > 0 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      nTool += 1;
      const label = i === 0 && b === 0 ? "Web search" : LONG_TOOLS[Math.floor(rand() * LONG_TOOLS.length)];
      const slow = rand() < 0.03;
      const dur = slow ? 2200 + rand() * 2200 : 240 + rand() * 420;
      const from = cursor;
      spans.push({
        id: `call-${nTool}`,
        from: agent.id,
        to: toolId(label),
        startedAt: t0 + from,
        endedAt: t0 + from + dur,
        outcome: "success",
        summary: `${label.toLowerCase()} #${nTool}`,
      });
      cursor = from + dur + 4;
    }
    spans.push({ id: batchId, from: "orchestrator", to: agent.id, startedAt: t0 + start, endedAt: t0 + cursor, outcome: "success", summary: `Batch ${b + 1}` });
  }
  // Scale the run to its total, then mark the failures.
  const k = LONG_TOTAL / cursor;
  for (const s of spans) {
    s.startedAt = t0 + Math.round((s.startedAt - t0) * k);
    s.endedAt = t0 + Math.round(((s.endedAt as number) - t0) * k);
  }
  const calls = spans.filter((s) => s.id.startsWith("call-")).slice(80);
  for (let i = 0; i < LONG_FAILED; i++) {
    const s = calls[Math.floor(((i + 0.5) * calls.length) / LONG_FAILED)];
    s.outcome = "failure";
    s.error = "Request timed out";
  }
  spans.unshift({ id: "audit", from: "you", to: "orchestrator", startedAt: t0, endedAt: t0 + LONG_TOTAL, outcome: "success", summary: "Quarterly pricing audit" });
  return { actors: [human, atlas("orchestrator", "Orchestrator"), ...agents, ...toolActors], spans };
}

export default function TraceWaterfallExample() {
  const [epoch, setEpoch] = useState(0);
  const replay = useReplay(epoch);
  const live = useLiveRun();
  const long = useMemo(() => buildLong(), []);

  return (
    <div className="grid gap-6 py-2">
      <TraceWaterfall run={replay} title="Release run · replayed" defaultCriticalPath />
      <TraceWaterfall run={live} title="Shared run · live" />
      <TraceWaterfall spans={long.spans} actors={long.actors} title="Pricing audit · long run" />
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setEpoch((e) => e + 1)}>
            Restart replay
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
