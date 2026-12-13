"use client";

import { useState } from "react";
import { BranchGraph, type Commit } from "@/components/ui/some-uiux/branch-graph/branch-graph";

export const title = "Branch Graph";

const NOW = Date.UTC(2026, 10, 24, 12, 0, 0);
const MIN = 60_000;
const H = 60 * MIN;

const coder = { name: "Coder", kind: "agent", model: "Atlas 5" } as const;
const reviewer = { name: "Reviewer", kind: "agent", model: "Nova 5" } as const;
const theo = { name: "Theo Park", kind: "human" } as const;
const maya = { name: "Maya Chen", kind: "human" } as const;

const COMMITS: Commit[] = [
  { id: "m1", message: "Ship the v2 client", branch: "main", author: maya, at: NOW - 75 * H, sha: "942e6fe", files: 14, additions: 640, deletions: 12 },
  { id: "m2", message: "Split the API client by resource", branch: "main", author: theo, at: NOW - 26 * H, sha: "952e717", files: 9, additions: 210, deletions: 184, ci: "passed" },
  { id: "a1", message: "Extract the request helper", branch: "agent/retry-backoff", parents: ["m2"], author: coder, at: NOW - 9 * H, sha: "1c24b8a", files: 4, additions: 46, deletions: 39, ci: "passed", agentId: "coder" },
  { id: "f1", message: "Parse due dates in the user's time zone", branch: "fix/timezone", parents: ["m2"], author: maya, at: NOW - 7 * H, sha: "14226d7", files: 2, additions: 19, deletions: 7, ci: "passed" },
  { id: "a2", message: "Cover 429 and 503 in the client tests", branch: "agent/retry-backoff", author: reviewer, at: NOW - 6 * H, sha: "1d24ba3", files: 1, additions: 54, deletions: 0, ci: "failed", agentId: "reviewer" },
  { id: "mg", message: "Merge fix/timezone", branch: "main", parents: ["m2", "f1"], author: maya, at: NOW - 5 * H, sha: "962e731" },
  { id: "a3", message: "Add jittered exponential backoff", branch: "agent/retry-backoff", author: coder, at: NOW - 3 * H, sha: "1e24bbc", files: 3, additions: 71, deletions: 12, ci: "passed", agentId: "coder" },
  { id: "m3", message: "Bump undici to 6.21", branch: "main", author: theo, at: NOW - 2 * H, sha: "972e74a", files: 2, additions: 4, deletions: 4, ci: "passed" },
  { id: "a4", message: "Respect Retry-After on 429 responses", branch: "agent/retry-backoff", author: coder, at: NOW - 20 * MIN, sha: "1724b0c", files: 2, additions: 38, deletions: 6, ci: "passed", agentId: "coder" },
];

export default function BranchGraphExample() {
  const [selected, setSelected] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-1 py-6">
      <BranchGraph
        commits={COMMITS}
        title="Retry rate-limited requests"
        number={217}
        autoplay
        now={() => NOW}
        onSelect={(c, agentId) => setSelected(`onSelect(${c.id}, ${agentId ?? "-"})`)}
      />
      <span aria-live="polite" className="sr-only">
        {selected}
      </span>
    </div>
  );
}
