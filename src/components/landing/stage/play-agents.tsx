"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Button } from "@/components/ui/some-uiux/button";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { TimelineScrubber } from "@/components/ui/some-uiux/timeline-scrubber/timeline-scrubber";
import { TraceWaterfall } from "@/components/ui/some-uiux/trace-waterfall/trace-waterfall";
import type { Actor, Span } from "@/lib/some-uiux/types";

/*
 * Agents: a recorded multi-agent run you can play or scrub. The scrubber's value is the run's clock: every span that
 * started by then is drawn, running or finished, and the lead's plan ticks off with it.
 */

const T0 = Date.UTC(2026, 11, 9, 9, 0);
const RUN_MS = 9000;

const ACTORS: Actor[] = [
  { id: "you", type: "human", label: "You" },
  { id: "lead", type: "agent", label: "Lead", model: "Atlas 5" },
  { id: "researcher", type: "agent", label: "Researcher", model: "Nova 5" },
  { id: "writer", type: "agent", label: "Writer", model: "Atlas 5" },
  { id: "tickets", type: "tool", label: "search_tickets" },
  { id: "docs", type: "tool", label: "read_docs" },
  { id: "metrics", type: "tool", label: "query_metrics" },
  { id: "template", type: "tool", label: "fetch_template" },
  { id: "links", type: "tool", label: "check_links" },
  { id: "mail", type: "tool", label: "send_email" },
];

interface Rec {
  id: string;
  from: string;
  to: string;
  start: number;
  end: number;
  summary: string;
  failed?: string;
}
const RECORD: Rec[] = [
  { id: "root", from: "you", to: "lead", start: 0, end: 9000, summary: "Ship the weekly support digest" },
  { id: "s1", from: "lead", to: "tickets", start: 300, end: 1500, summary: "312 tickets this week" },
  { id: "s2", from: "lead", to: "researcher", start: 1600, end: 6100, summary: "Top 5 issues with links" },
  { id: "s3", from: "researcher", to: "docs", start: 1900, end: 3000, summary: "Read 8 help articles" },
  { id: "s4", from: "researcher", to: "metrics", start: 3100, end: 4700, summary: "Reopen rate by issue" },
  { id: "s5", from: "lead", to: "writer", start: 1700, end: 7600, summary: "Digest draft, 420 words" },
  { id: "s6", from: "writer", to: "template", start: 2000, end: 2500, summary: "digest-v4" },
  { id: "s7", from: "writer", to: "links", start: 6300, end: 6700, summary: "", failed: "2 links timed out" },
  { id: "s8", from: "writer", to: "links", start: 6800, end: 7400, summary: "14 links OK" },
  { id: "s9", from: "lead", to: "mail", start: 7800, end: 8800, summary: "Sent to support-leads" },
];

const PLAN: { id: string; title: string; from: number; to: number }[] = [
  { id: "p1", title: "Pull this week’s tickets", from: 300, to: 1500 },
  { id: "p2", title: "Find the top issues", from: 1600, to: 6100 },
  { id: "p3", title: "Draft the digest", from: 1700, to: 7600 },
  { id: "p4", title: "Send it to the leads", from: 7800, to: 8800 },
];

function spansAt(ms: number): Span[] {
  return RECORD.filter((r) => r.start <= ms).map((r) => {
    const ended = r.end <= ms;
    return {
      id: r.id,
      from: r.from,
      to: r.to,
      startedAt: T0 + r.start,
      ...(ended ? { endedAt: T0 + r.end, outcome: r.failed ? ("failure" as const) : ("success" as const), summary: r.summary || undefined, error: r.failed } : {}),
    };
  });
}

const fmt = (s: number) => `${s.toFixed(1)}s`;

export default function PlayAgents() {
  const reduced = useReducedMotion();
  // Reduced motion opens on the finished run; otherwise it plays once from a third of the way in, so the first look
  // has a run to see, not an empty trace.
  const [sec, setSec] = useState(reduced ? RUN_MS / 1000 : 3);
  const [playing, setPlaying] = useState(!reduced);
  const clock = useRef(sec);
  useEffect(() => {
    clock.current = sec;
  }, [sec]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let pos = clock.current;
    const tick = (t: number) => {
      pos = Math.min(RUN_MS / 1000, pos + (t - last) / 1000);
      last = t;
      setSec(Math.round(pos * 20) / 20);
      if (pos >= RUN_MS / 1000) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const ms = sec * 1000;
  const spans = useMemo(() => spansAt(ms), [ms]);
  const plan: PlanStep[] = PLAN.map((p) => ({
    id: p.id,
    title: p.title,
    status: ms >= p.to ? "done" : ms >= p.from ? "active" : "pending",
    startedAt: ms >= p.from ? T0 + p.from : undefined,
    endedAt: ms >= p.to ? T0 + p.to : undefined,
  }));
  const ended = sec >= RUN_MS / 1000;

  const toggle = () => {
    if (ended) setSec(0);
    setPlaying((p) => !p);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto overscroll-contain p-4 sm:p-5 2xl:grid-cols-[minmax(0,1fr)_260px]">
        <TraceWaterfall spans={spans} actors={ACTORS} now={T0 + ms} title="Weekly digest run" maxHeight={380} axisHint={false} className="min-w-0" />
        <div className="hidden 2xl:block">
          <AgentPlan steps={plan} title="Lead’s plan" now={() => T0 + ms} collapsible={false} announce={false} />
        </div>
      </div>
      <div className="flex flex-none items-center gap-4 border-t bg-muted/30 px-4 pt-9 pb-4 sm:px-5">
        <Button
          variant="secondary"
          size="sm"
          onClick={toggle}
          aria-label={playing ? "Pause the run" : ended ? "Replay the run" : "Play the run"}
          icon={
            playing ? (
              <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <rect x="4" y="3.5" width="2.5" height="9" rx="0.75" />
                <rect x="9.5" y="3.5" width="2.5" height="9" rx="0.75" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M5 3.5v9l7-4.5-7-4.5Z" />
              </svg>
            )
          }
          className="-mt-5 flex-none"
        />
        <TimelineScrubber
          min={0}
          max={RUN_MS / 1000}
          step={0.1}
          bigStep={1}
          tickEvery={1}
          value={sec}
          onValueChange={(v) => {
            setPlaying(false);
            setSec(v);
          }}
          label="Run time"
          formatTick={(v) => `${v}s`}
          formatValue={fmt}
          className="min-w-0 flex-1"
        />
        <span aria-hidden="true" className="-mt-5 w-12 flex-none text-right font-mono text-[12.5px] text-muted-foreground tabular-nums">
          {fmt(sec)}
        </span>
      </div>
    </div>
  );
}
