"use client";

import { useState } from "react";
import { BranchGraph, type Commit } from "@/components/ui/some-uiux/branch-graph/branch-graph";

export const title = "Agent work with checkpoints";

const NOW = Date.UTC(2026, 10, 24, 12, 0, 0);
const MIN = 60_000;
const H = 60 * MIN;

const coder = { name: "Coder", kind: "agent", model: "Atlas 5" } as const;
const theo = { name: "Theo Park", kind: "human" } as const;
const maya = { name: "Maya Chen", kind: "human" } as const;
const B = "agent/react-19";

const COMMITS: Commit[] = [
  { id: "r0", message: "Drop Node 18 from CI", branch: "main", author: maya, at: NOW - 30 * H, sha: "8c2c24b" },
  { id: "r1", message: "Release 3.8.0", branch: "main", author: theo, at: NOW - 5 * H, sha: "8f2c297", ci: "passed" },
  { id: "c1", message: "Pin the test runner", branch: B, parents: ["r1"], author: coder, at: NOW - 50 * MIN, sha: "0442a7f", files: 1, additions: 2, deletions: 2, ci: "passed", agentId: "coder" },
  { id: "c2", message: "Checkpoint before the React 19 bump", branch: B, author: coder, at: NOW - 44 * MIN, sha: "0542a98", checkpoint: true, ci: "passed", agentId: "coder" },
  { id: "c3", message: "Replace forwardRef with ref props", branch: B, author: coder, at: NOW - 31 * MIN, sha: "0642ab1", files: 23, additions: 96, deletions: 140, ci: "passed", agentId: "coder" },
  { id: "c4", message: "Checkpoint before the router migration", branch: B, author: coder, at: NOW - 18 * MIN, sha: "0742aca", checkpoint: true, ci: "passed", agentId: "coder" },
  { id: "c5", message: "Move the router to the data API", branch: B, author: coder, at: NOW - 12 * MIN, sha: "0842ae3", files: 11, additions: 188, deletions: 241, ci: "failed", agentId: "coder" },
  { id: "c6", message: "Fix the two failing snapshot tests", branch: B, author: coder, at: NOW - 4 * MIN, sha: "0942afd", files: 2, additions: 12, deletions: 9, ci: "running", agentId: "coder" },
];

export default function CheckpointsExample() {
  const [restored, setRestored] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-1 py-6">
      <BranchGraph
        commits={COMMITS}
        title="Upgrade to React 19"
        strategies={false}
        now={() => NOW}
        onRestore={(c) => setRestored(`Restored to ${c.sha}: ${c.message}`)}
      />
      <span aria-live="polite" className="sr-only">
        {restored}
      </span>
    </div>
  );
}
