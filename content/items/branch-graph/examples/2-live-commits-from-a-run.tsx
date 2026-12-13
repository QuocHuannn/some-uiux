"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BranchGraph, type Commit } from "@/components/ui/some-uiux/branch-graph/branch-graph";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Live commits from a run";

const NOW = Date.UTC(2026, 10, 24, 12, 0, 0);
const H = 60 * 60_000;
const builder = { name: "Builder", kind: "agent", model: "Atlas Max 5" } as const;
const B = "agent/digest";

const MAIN: Commit[] = [
  { id: "m0", message: "Set up the dashboard app", branch: "main", author: { name: "Maya Chen", kind: "human" }, at: NOW - 26 * H, sha: "18317e4" },
  { id: "m1", message: "Add the settings page shell", branch: "main", author: { name: "Theo Park", kind: "human" }, at: NOW - 2 * H, sha: "17317cb" },
];

const STEPS: { task: string; commit: Omit<Commit, "at" | "branch" | "author"> }[] = [
  { task: "Add the notification preferences form", commit: { id: "d1", message: "Add the notification preferences form", sha: "0844ecd", files: 3, additions: 120, deletions: 4, ci: "passed", parents: ["m1"] } },
  { task: "Checkpoint before changing the schema", commit: { id: "d2", message: "Checkpoint before changing the schema", sha: "0744eb4", checkpoint: true, ci: "passed" } },
  { task: "Store preferences per workspace", commit: { id: "d3", message: "Store preferences per workspace", sha: "0644e9b", files: 4, additions: 86, deletions: 31, ci: "passed" } },
  { task: "Send the weekly digest from the worker", commit: { id: "d4", message: "Send the weekly digest from the worker", sha: "0d44f4b", files: 2, additions: 64, deletions: 0, ci: "passed" } },
  { task: "Cover the digest job in tests", commit: { id: "d5", message: "Cover the digest job in tests", sha: "0c44f32", files: 1, additions: 48, deletions: 0, ci: "passed" } },
];
const START = [300, 2100, 3800, 5400, 7400];
const LAND = 900;
const IDLE = "Commits appear as the agent finishes each task";

export default function LiveCommitsExample() {
  const [landed, setLanded] = useState(0);
  const [status, setStatus] = useState(IDLE);
  const [run, setRun] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const play = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setLanded(0);
    setStatus(IDLE);
    STEPS.forEach((s, i) => {
      timers.current.push(setTimeout(() => setStatus(`Builder: ${s.task}…`), START[i]!));
      timers.current.push(
        setTimeout(() => {
          setLanded(i + 1);
          setStatus(IDLE);
        }, START[i]! + LAND),
      );
    });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the demo on mount
    play();
    return () => timers.current.forEach(clearTimeout);
  }, [play, run]);

  const commits: Commit[] = [
    ...MAIN,
    ...STEPS.slice(0, landed).map((s, i) => ({ ...s.commit, branch: B, author: builder, at: NOW - (STEPS.length - i) * 1000, agentId: "builder" }) as Commit),
  ];

  return (
    <div className="mx-auto w-full max-w-3xl px-1 py-6">
      <div className="flex w-full flex-col gap-3">
        <div className="flex items-center justify-end gap-2">
          <span aria-live="polite" className="mr-auto min-w-0 truncate font-mono text-[11.5px] text-muted-foreground">
            {status}
          </span>
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
        <BranchGraph commits={commits} head={B} title="Weekly digest" strategies={false} now={() => NOW} onRestore={() => {}} />
      </div>
    </div>
  );
}
