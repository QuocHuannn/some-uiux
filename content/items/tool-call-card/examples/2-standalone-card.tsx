"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ToolCallCard } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { createAgentRun, useAgentSnapshot } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent, Span } from "@/lib/some-uiux/types";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Standalone card";

type Which = "success" | "failure" | "running";

const ACTORS: Actor[] = [
  { id: "lead", type: "agent", label: "Orchestrator", model: "Atlas Max 5", root: true },
  { id: "researcher", type: "agent", label: "Researcher", model: "Lumen 2 Pro" },
  { id: "coder", type: "agent", label: "Coder", model: "Nova 5" },
  { id: "writer", type: "agent", label: "Writer", model: "Atlas 5" },
  { id: "db", type: "tool", label: "Main DB" },
  { id: "pagebook", type: "tool", label: "Pagebook" },
];

interface Call {
  from: string;
  to: string;
  summary: string;
  input: unknown;
  output?: unknown;
  error?: string;
  ms: number;
}

/** The calls the simulated run makes, one after the other, in a loop. */
const CALLS: Call[] = [
  { from: "lead", to: "coder", summary: "Build chart", input: { task: "Build chart" }, output: { status: "done", tokens: 3517 }, ms: 1500 },
  { from: "lead", to: "researcher", summary: "Compare pricing", input: { task: "Compare pricing" }, error: "Agent stopped: context window exceeded", ms: 693 },
  {
    from: "coder",
    to: "db",
    summary: "select * from plans",
    input: { sql: "select plan, price, seats from plans order by price" },
    output: {
      rows: 3,
      columns: ["plan", "price", "seats"],
      sample: [
        ["Starter", 8, 5],
        ["Team", 29, 25],
        ["Scale", 99, 100],
      ],
    },
    ms: 2600,
  },
  { from: "writer", to: "pagebook", summary: "write: Report draft", input: { page: "Report draft", op: "write" }, output: { page_id: "8f2c…", blocks: 42 }, ms: 2200 },
];

const events = (i: number, call: Call, at: number): AgentEvent[] => [{ type: "span.start", id: `call-${i}`, from: call.from, to: call.to, summary: call.summary, input: call.input, at }];
const finish = (i: number, call: Call, at: number): AgentEvent => ({
  type: "span.end",
  id: `call-${i}`,
  outcome: call.error ? "failure" : "success",
  output: call.output,
  error: call.error,
  at,
});

const latest = (spans: Span[], which: Which) => {
  const wanted = spans.filter((s) => (which === "running" ? !s.outcome : s.outcome === which));
  const pick = wanted[wanted.length - 1];
  // Nothing running at this moment: show the last call that did.
  return pick ?? spans[spans.length - 1];
};

export default function ToolCallStandaloneExample() {
  const run = useMemo(() => createAgentRun(), []);
  const snap = useAgentSnapshot(run);
  const [which, setWhich] = useState<Which>("success");
  const n = useRef(0);
  const [started, setStarted] = useState(false);

  // Two finished calls are there when the page opens, so the first paint is the same every time.
  useEffect(() => {
    const now = Date.now();
    run.emit([
      ...ACTORS.map((actor): AgentEvent => ({ type: "actor", actor })),
      ...events(0, CALLS[0], now - 5000),
      finish(0, CALLS[0], now - 3500),
      ...events(1, CALLS[1], now - 3000),
      finish(1, CALLS[1], now - 2307),
    ]);
    n.current = 2;
  }, [run]);

  // The run goes on with more calls once the visitor touches the control.
  useEffect(() => {
    if (!started) return;
    let next: ReturnType<typeof setTimeout>;
    const step = () => {
      const i = n.current++;
      const call = CALLS[i % CALLS.length];
      const id = `call-${i}`;
      run.emit({ type: "span.start", id, from: call.from, to: call.to, summary: call.summary, input: call.input });
      // A started call always ends, even when the example unmounts first.
      setTimeout(() => run.emit({ type: "span.end", id, outcome: call.error ? "failure" : "success", output: call.output, error: call.error }), call.ms);
      next = setTimeout(step, call.ms + 1500);
    };
    next = setTimeout(step, 0);
    return () => clearTimeout(next);
  }, [run, started]);

  const span = latest(snap?.spans ?? [], which);

  return (
    <>
      <div className="mx-auto w-full max-w-[480px]">
        <ToolCallCard variant="card" span={span} actors={snap?.actors ?? []} onRetry={() => {}} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Show">
            <SegmentedControl
              aria-label="Show"
              size="sm"
              value={which}
              onValueChange={(v) => {
                setWhich(v as Which);
                setStarted(true);
              }}
              options={[
                { value: "success", label: "Latest successful call" },
                { value: "failure", label: "Latest failed call" },
                { value: "running", label: "Latest running call" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
