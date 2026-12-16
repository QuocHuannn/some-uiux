"use client";

import { useEffect, useRef, useState } from "react";
import { AgentTasks, type AgentTask } from "@/components/ui/some-uiux/agent-tasks/agent-tasks";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your task store";

const REPOS = [
  { name: "shop/storefront", branches: ["main"], defaultBranch: "main" },
  { name: "shop/warehouse-api", branches: ["main", "staging"], defaultBranch: "staging" },
];
const MODELS = [
  { id: "atlas-5", name: "Atlas 5" },
  { id: "kestrel-k2", name: "Kestrel K2" },
];

// Fixed timestamps keep the server render stable; a real store passes what its backend returns.
const T = Date.UTC(2026, 11, 15, 14, 0, 0);
const START: AgentTask[] = [
  {
    id: "t-31",
    title: "Show the delivery estimate on the cart drawer, including the very long names some regional couriers use",
    repo: "shop/storefront",
    branch: "agent/cart-delivery-estimate-with-a-branch-name-that-keeps-going",
    model: "atlas-5",
    status: "ready",
    startedAt: T,
    finishedAt: T + 412_000,
    files: [{ path: "src/cart/drawer/delivery-estimate.tsx", additions: 48, deletions: 2 }],
    checks: [
      { name: "Tests", state: "passed" },
      { name: "Visual diff", state: "failed" },
    ],
  },
  { id: "t-30", title: "Drop the unused coupon table", repo: "shop/warehouse-api", branch: "agent/drop-coupons", model: "kestrel-k2", status: "cancelled", startedAt: T - 900_000, finishedAt: T - 840_000 },
];

export default function AgentTasksStore() {
  const [tasks, setTasks] = useState<AgentTask[]>(START);
  const [start, setStart] = useState("fail");
  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  }, [start]);
  const [log, setLog] = useState("Nothing yet.");
  const seq = useRef(32);

  return (
    <>
      <AgentTasks
        className="mx-auto"
        tasks={tasks}
        repositories={REPOS}
        models={MODELS}
        defaultFilter="all"
        onStart={async (req) => {
          const { promise, resolve } = Promise.withResolvers<void>();
          setTimeout(resolve, 600);
          await promise;
          if (startRef.current === "fail") {
            setStart("ok");
            throw new Error("Every runner is busy. Try again in a minute.");
          }
          setLog(`onStart: ${req.repo}@${req.branch}, ${req.model}`);
          setTasks((list) => [{ id: `t-${seq.current++}`, title: req.prompt, repo: req.repo, branch: "agent/queued", model: req.model, status: "queued", startedAt: Date.now(), step: "Waiting for a runner" }, ...list]);
        }}
        onCancel={(t) => {
          setLog(`onCancel: ${t.id}`);
          setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, status: "cancelled", finishedAt: Date.now() } : x)));
        }}
        onRetry={(t) => {
          setLog(`onRetry: ${t.id}`);
          setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, status: "queued", startedAt: Date.now(), finishedAt: undefined, step: "Waiting for a runner" } : x)));
        }}
        onArchive={(t) => setLog(`onArchive: ${t.id}`)}
        onCreatePullRequest={async (t) => {
          const { promise, resolve } = Promise.withResolvers<void>();
          setTimeout(resolve, 800);
          await promise;
          setLog(`onCreatePullRequest: ${t.id}`);
          return { number: 1207, url: "https://example.com/pulls/1207" };
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next start">
            <SegmentedControl
              aria-label="Next start"
              size="sm"
              value={start}
              onValueChange={setStart}
              options={[
                { value: "fail", label: "Fails once" },
                { value: "ok", label: "Works" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
