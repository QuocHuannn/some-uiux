"use client";

import { useEffect, useState } from "react";
import { QueueMonitor, type AgentQueue } from "@/components/ui/some-uiux/queue-monitor/queue-monitor";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Queue Monitor";

/** A smooth, repeatable series of `n` points around `base`. */
const wave = (n: number, base: number, amp: number, phase: number) => Array.from({ length: n }, (_, i) => Math.max(0, Math.round(base + amp * Math.sin(i / 3 + phase) + (amp / 2) * Math.sin(i / 1.3 + phase * 2))));

const QUEUES: AgentQueue[] = [
  { id: "q1", name: "support-triage", running: 16, limit: 16, queued: 42, oldestWaitMs: 192_000, throughput: wave(30, 38, 8, 0.4), paused: false },
  { id: "q2", name: "code-review", running: 8, limit: 12, queued: 0, oldestWaitMs: null, throughput: wave(30, 14, 4, 1.2), paused: false },
  { id: "q3", name: "research-crawl", running: 24, limit: 24, queued: 310, oldestWaitMs: 451_000, throughput: wave(30, 22, 6, 2.1), paused: false },
  { id: "q4", name: "eval-batch", running: 0, limit: 32, queued: 1_284, oldestWaitMs: 2_460_000, throughput: [...wave(18, 30, 6, 0.9), ...Array(12).fill(0)], paused: true },
  { id: "q5", name: "email-drafts", running: 3, limit: 10, queued: 2, oldestWaitMs: 4_100, throughput: wave(30, 6, 3, 3.3), paused: false },
  { id: "q6", name: "voice-callbacks", running: 5, limit: null, queued: 11, oldestWaitMs: 366_000, throughput: wave(30, 4, 2, 0.2), paused: false },
  { id: "q7", name: "embeddings", running: 0, limit: 8, baseLimit: 4, queued: 0, oldestWaitMs: null, throughput: [...wave(24, 9, 5, 1.7), 0, 0, 0, 0, 0, 0], paused: false },
];
const TREND = { queued: wave(30, 1_560, 140, 0.6), running: wave(30, 52, 6, 1.4) };

/** One live step: running jobs finish and start, the backlog moves, the head of each queue waits 2 s longer. */
function step(queues: AgentQueue[]): AgentQueue[] {
  return queues.map((q) => {
    if (q.paused) return { ...q, queued: q.queued + Math.round(Math.random() * 6), oldestWaitMs: (q.oldestWaitMs ?? 0) + 2_000, throughput: [...q.throughput.slice(1), 0] };
    const done = Math.max(0, Math.round((q.throughput[q.throughput.length - 1] ?? 0) * (0.85 + Math.random() * 0.3) + (Math.random() - 0.5) * 2));
    const arriving = Math.round(done * (0.8 + Math.random() * 0.45));
    const cap = q.limit ?? q.running + 4;
    const queued = Math.max(0, q.queued + arriving - Math.min(done, q.queued));
    const running = Math.min(cap, Math.max(0, q.running + Math.round((Math.random() - 0.45) * 3) + (queued > 0 ? 1 : 0)));
    return { ...q, running, queued, oldestWaitMs: queued === 0 ? null : queued < q.queued ? Math.max(1_000, (q.oldestWaitMs ?? 0) * 0.6) : (q.oldestWaitMs ?? 0) + 2_000, throughput: [...q.throughput.slice(1), done] };
  });
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
type Data = "queues" | "empty";

export default function QueueMonitorExample() {
  const [data, setData] = useState<Data>("queues");
  const [live, setLive] = useState(false);
  const [{ queues, trend }, setState] = useState({ queues: QUEUES, trend: TREND });
  const setQueues = (f: (qs: AgentQueue[]) => AgentQueue[]) => setState((s) => ({ ...s, queues: f(s.queues) }));

  // Ticks every 2 s while Live is on and the tab is visible.
  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setState(({ queues: qs, trend: t }) => {
        const next = step(qs);
        return { queues: next, trend: { queued: [...t.queued.slice(1), next.reduce((s, q) => s + q.queued, 0)], running: [...t.running.slice(1), next.reduce((s, q) => s + q.running, 0)] } };
      });
    }, 2_000);
    return () => window.clearInterval(id);
  }, [live]);

  return (
    <>
      <div className="mx-auto w-full max-w-[920px] px-1 py-6 sm:px-0">
        <QueueMonitor
          queues={data === "queues" ? queues : []}
          trend={data === "queues" ? trend : undefined}
          onPauseChange={async (q, paused) => {
            await wait(500);
            setQueues((qs) => qs.map((x) => (x.id === q.id ? { ...x, paused } : x)));
          }}
          onOverride={async (q, limit) => {
            await wait(500);
            setQueues((qs) => qs.map((x) => (x.id === q.id ? { ...x, limit: limit ?? (x.baseLimit !== undefined ? x.baseLimit : x.limit), baseLimit: limit == null ? undefined : x.baseLimit !== undefined ? x.baseLimit : x.limit } : x)));
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              size="sm"
              aria-label="Data"
              value={data}
              onValueChange={(v) => setData(v as Data)}
              options={[
                { value: "queues", label: "Queues" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Live">
            <Switch checked={live} onCheckedChange={setLive} aria-label="Live updates" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
