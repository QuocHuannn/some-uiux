---
name: some-uiux-agent-run-views
description: Build live views of an AI agent run with some-uiux - the event-fed run store (createAgentRun, useAgentRun) and the views that read it (AgentGraph, AgentLanes, AgentPlan, TraceWaterfall, ToolCallCard, ApprovalPrompt). Use when showing what agents are doing, streaming an agent SDK into the UI, or adding human approvals to an agent.
---

# Agent run views

One store holds the run; every view reads the same store, so a graph, a timeline and an approval card stay in step. You feed the store events. Your agent SDK's stream maps onto a few event types.

Install the store and the views you need (the store comes with any of them):

```bash
npx shadcn@latest add @some-uiux/agent-graph @some-uiux/agent-lanes @some-uiux/agent-plan @some-uiux/trace-waterfall @some-uiux/approval-prompt @some-uiux/tool-call-card
```

## 1. The data model

From `lib/some-uiux/types.ts`:

- `Actor` `{ id, type: "agent" | "tool" | "human", label, model?, state?, activity?, spend?, color?, root? }`. Agents get a provider logo from `model` ("Opus 5.5", "GPT-5").
- `Span`: one call from actor `from` to actor `to` (`startedAt`, `endedAt`, `outcome: "success" | "failure"`, `input`, `output`, `error`). No `outcome` means it is still running.
- `Task`: a larger piece of work by one agent, may end with a hand-off (`handoffTo`, `handoffItems`).
- `Approval`: a request that waits for a human (`title`, `detail`, `decision?: "approved" | "denied"`).

## 2. Create a run and feed it events

```tsx
"use client";
import { useEffect } from "react";
import { useAgentRun, useAgentSnapshot } from "@/lib/some-uiux/run";
import { AgentGraph } from "@/components/ui/some-uiux/agent-graph/agent-graph";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";

export function ResearchRun() {
  const run = useAgentRun({ maxSpans: 500 });
  const snapshot = useAgentSnapshot(run);

  useEffect(() => {
    run.emit([
      { type: "actor", actor: { id: "lead", type: "agent", label: "Lead", model: "Opus 5.5", root: true } },
      { type: "actor", actor: { id: "search", type: "tool", label: "Web search" } },
      { type: "task.start", id: "t1", actor: "lead", title: "Collect competitor pricing" },
      { type: "span.start", id: "c1", from: "lead", to: "search", input: { q: "pricing pages" } },
    ]);
    const done = setTimeout(() => {
      run.emit([
        { type: "span.end", id: "c1", output: { hits: 12 } },
        { type: "approval.request", id: "a1", actor: "lead", title: "Post the summary to #pricing", detail: "Summary: 3 competitors raised prices." },
      ]);
    }, 1200);
    return () => clearTimeout(done);
  }, [run]);

  return (
    <div className="grid gap-4">
      <AgentGraph run={run} height={360} />
      <ApprovalPrompt run={run} onDecision={(approval, decision) => console.log(approval.id, decision)} />
      <p className="text-sm text-muted-foreground">{snapshot?.spans.length ?? 0} calls so far</p>
    </div>
  );
}
```

Event types: `actor`, `actor.remove`, `span.start`, `span.end`, `task.start`, `task.end`, `task.item.restore`, `link`, `approval.request`, `approval.resolve`, `reset`. Pass an array to `emit` for one re-render. Events without `at` take the store's clock (`now` option, default `Date.now`).

Outside React (a websocket handler, a test), use `createAgentRun()`; it has the same `emit`, `getSnapshot` and `subscribe`.

## 3. Pick the views

| Question the screen answers | View | Install |
| --- | --- | --- |
| Who is working with whom, right now | `AgentGraph` (layouts `tree`, `horizontal`, `center`, `radial`) | `@some-uiux/agent-graph` |
| Where is every agent on a timeline | `AgentLanes` | `@some-uiux/agent-lanes` |
| What will the agent do, what is done | `AgentPlan` (steps, gates, Approve plan) | `@some-uiux/agent-plan` |
| Where did the time go | `TraceWaterfall` (critical path, filters, virtualised) | `@some-uiux/trace-waterfall` |
| What did one call send and return | `ToolCallCard` / `ToolCallGroup` | `@some-uiux/tool-call-card` |
| What needs a human | `ApprovalPrompt` | `@some-uiux/approval-prompt` |
| One agent's live status card | `AgentMonitor` | `@some-uiux/agent-monitor` |
| What moved between agents | `AgentHandoff` | `@some-uiux/agent-handoff` |

Every view takes `run`, or the same data as plain props (`actors`, `spans`, `tasks`, `approvals`, `links`) when the state already lives elsewhere.

```tsx
"use client";
import type { AgentRun } from "@/lib/some-uiux/run";
import { AgentLanes } from "@/components/ui/some-uiux/agent-lanes/agent-lanes";
import { AgentPlan } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { TraceWaterfall } from "@/components/ui/some-uiux/trace-waterfall/trace-waterfall";

export function RunPanels({ run }: { run: AgentRun }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <AgentPlan
        run={run}
        title="Pricing report"
        steps={[
          { id: "t1", title: "Collect competitor pricing" },
          { id: "t2", title: "Write the summary" },
          { id: "t3", title: "Post to #pricing", gate: true },
        ]}
      />
      <AgentLanes run={run} window={10 * 60_000} />
      <TraceWaterfall run={run} className="lg:col-span-2" maxHeight={420} />
    </div>
  );
}
```

`AgentPlan` with `run`: a step whose `id` matches a task id takes that task's live status and times.

## 4. Stream from the server

Agent SDKs run on the server. Send one run event per line (NDJSON) and read lines into the run in the browser. The docs page https://someuiux.ventrarocket.vn/docs/adapters has the full `eventStream` helper and mappings for the Claude Agent SDK, the Vercel AI SDK and OpenAI Agents. The browser side:

```tsx
"use client";
import { useEffect } from "react";
import { useAgentRun } from "@/lib/some-uiux/run";
import type { AgentEvent } from "@/lib/some-uiux/types";
import { AgentGraph } from "@/components/ui/some-uiux/agent-graph/agent-graph";

export function LiveRun({ url, prompt }: { url: string; prompt: string }) {
  const run = useAgentRun();
  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      const res = await fetch(url, { method: "POST", body: JSON.stringify({ prompt }), signal: ctrl.signal });
      if (!res.body) return;
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (rest + value).split("\n");
        rest = lines.pop() ?? "";
        run.emit(lines.filter(Boolean).map((line) => JSON.parse(line) as AgentEvent));
      }
    })().catch(() => {});
    return () => ctrl.abort();
  }, [run, url, prompt]);
  return <AgentGraph run={run} />;
}
```

## 5. Send decisions back

`ApprovalPrompt` (and the approval buttons in `AgentLanes`) emit `approval.resolve` into the run. Forward new decisions to your server:

```ts
import type { AgentRun } from "@/lib/some-uiux/run";

export function forwardDecisions(run: AgentRun, url: string): () => void {
  const sent = new Set<string>();
  return run.subscribe(() => {
    for (const a of run.getSnapshot().approvals) {
      if (!a.decision || sent.has(a.id)) continue;
      sent.add(a.id);
      void fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: a.id, decision: a.decision }) });
    }
  });
}
```

Call it in the same effect as the reader and return its cleanup. The server keeps each pending approval until the decision arrives (the adapters page shows a `waitForDecision` map; it assumes one server process).

## Pitfalls

- One run per agent run. Do not create a store per view, or the views drift apart.
- Ids must be stable and unique per run: `span.end` with an unknown id is ignored, and a second `span.start` with the same id replaces the first.
- `maxSpans` (default 500) drops the oldest spans and tasks. Raise it for long runs, or page old spans into `TraceWaterfall` from your own store.
- `task.end` and `approval.resolve` are ignored once the task ended or the approval was decided: decisions cannot be flipped.
- Do not put secrets in `input`/`output`: views render them as JSON for anyone who can see the page.
- For screenshots, tests and replays, pass fixed clocks (`clock` on AgentGraph, `now` on ApprovalPrompt and TraceWaterfall) so times do not drift.
- More run views: `agent-board`, `run-trace`, `agent-tree`, `run-overview`, `subagent-list`. They read the same run.
