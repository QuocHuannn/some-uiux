"use client";

import { useEffect, useRef, useState } from "react";
import { AgentTimeline, type TimelineHandoff, type TimelineRun, type TimelineStep } from "@/components/ui/some-uiux/agent-timeline/agent-timeline";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Following a live run";
export const flush = true;

const AGENTS: TimelineRun["agents"] = [
  { id: "triage", label: "Triage lead", short: "Lead", model: "Atlas 5", price: 4 },
  { id: "labels", label: "Labeler", model: "Atlas Mini 5", price: 0.6 },
  { id: "dupes", label: "Duplicate finder", short: "Dupes", model: "Nova 5", price: 1.2 },
];

type Event = { at: number } & ({ open: TimelineStep } | { close: string; tokens?: number } | { handoff: TimelineHandoff });

/** A backlog triage, streamed as events the way a backend would send them. */
const SCRIPT: Event[] = [
  { at: 0, open: { id: "a", agent: "triage", kind: "think", start: 0, title: "Read the 38 new issues" } },
  { at: 1.8, close: "a", tokens: 1800 },
  { at: 1.9, handoff: { from: "triage", to: "labels", at: 1.9, note: "Label the 38 issues" } },
  { at: 2.0, handoff: { from: "triage", to: "dupes", at: 2.0, note: "Find duplicates among them" } },
  { at: 2.0, open: { id: "b", agent: "triage", kind: "wait", start: 2.0, title: "Waiting on both helpers" } },
  { at: 2.1, open: { id: "c", agent: "labels", kind: "tool", tool: "Issue tracker", start: 2.1, title: "Fetched issue bodies" } },
  { at: 2.3, open: { id: "d", agent: "dupes", kind: "tool", tool: "Vector search", start: 2.3, title: "Searched past issues for each one" } },
  { at: 4.2, close: "c", tokens: 900 },
  { at: 4.2, open: { id: "e", agent: "labels", kind: "think", start: 4.2, title: "Chose area and severity labels" } },
  { at: 6.6, close: "d", tokens: 2400 },
  { at: 6.6, open: { id: "f", agent: "dupes", kind: "think", start: 6.6, title: "Confirmed 5 duplicates" } },
  { at: 7.9, close: "e", tokens: 2100 },
  { at: 8.0, handoff: { from: "labels", to: "triage", at: 8.0, note: "38 labelled issues" } },
  { at: 8.8, close: "f", tokens: 1300 },
  { at: 8.9, handoff: { from: "dupes", to: "triage", at: 8.9, note: "5 duplicates with links" } },
  { at: 8.9, close: "b" },
  { at: 9.0, open: { id: "g", agent: "triage", kind: "tool", tool: "Issue tracker", start: 9.0, title: "Applied labels and closed duplicates" } },
  { at: 10.6, close: "g", tokens: 600 },
];

export default function LiveRunExample() {
  const [run, setRun] = useState<TimelineRun>({ title: "Weekly backlog triage", agents: AGENTS, steps: [], handoffs: [] });
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState("Not started");
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const start = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const startedAt = Date.now();
    setRun({ title: "Weekly backlog triage", agents: AGENTS, steps: [], handoffs: [], startedAt });
    setLive(true);
    setStatus("Running");
    for (const ev of SCRIPT) {
      timers.current.push(
        window.setTimeout(() => {
          setRun((r) => {
            const now = (Date.now() - startedAt) / 1000;
            if ("open" in ev) return { ...r, steps: [...r.steps, { ...ev.open, start: now }] };
            if ("close" in ev) return { ...r, steps: r.steps.map((s) => (s.id === ev.close ? { ...s, end: now, tokens: ev.tokens ?? s.tokens } : s)) };
            return { ...r, handoffs: [...(r.handoffs ?? []), { ...ev.handoff, at: now }] };
          });
        }, ev.at * 1000),
      );
    }
    timers.current.push(
      window.setTimeout(() => {
        setLive(false);
        setStatus("Finished");
      }, 11000),
    );
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[760px] px-4 py-8 sm:px-8 sm:py-10">
        <AgentTimeline run={run} live={live} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={start}>
            {status === "Not started" ? "Start the run" : "Run it again"}
          </Button>
          <span role="status" className="text-[13px] text-muted-foreground">
            {status}
          </span>
        </div>
      </ExamplePanel>
    </>
  );
}
