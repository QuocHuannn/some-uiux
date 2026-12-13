"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BranchConflicts, type ConflictAgent, type FileTouch } from "@/components/ui/some-uiux/branch-conflicts/branch-conflicts";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Branch Conflicts";

const AGENTS: ConflictAgent[] = [
  { id: "planner", name: "Planner", model: "Atlas Max 5", branch: "agent/plan-proration" },
  { id: "coder", name: "Coder", model: "Atlas 5", branch: "agent/proration" },
  { id: "tester", name: "Tester", model: "Nova 5", branch: "agent/proration-tests" },
];

const FILES = ["src/billing/proration.ts", "src/billing/invoice.ts", "src/api/plans.ts", "tests/proration.test.ts"];

const APPROACHES: Record<string, string> = {
  "src/billing/proration.ts#planner": "Prorate by the day, rounding each line down to the cent.",
  "src/billing/proration.ts#coder": "Prorate by the second and round once, on the invoice total.",
  "src/billing/invoice.ts#coder": "Add a proration line under the plan change, with the dates.",
  "src/billing/invoice.ts#tester": "Keep the invoice as is and show proration only in the email.",
};

const t = (file: string, agent: string, state: FileTouch["state"], a: number, b: number): FileTouch => ({ file, agent, state, lines: [a, b] });
const [PRO, INV, PLANS, TEST] = FILES;

/** The story, one step at a time: edits start, finish, and two of them collide. */
const STEPS: { at: number; touches: FileTouch[] }[] = [
  { at: 0, touches: [t(PRO, "planner", "writing", 12, 40), t(PLANS, "coder", "writing", 5, 18)] },
  { at: 900, touches: [t(PRO, "planner", "changed", 12, 40), t(PRO, "coder", "writing", 30, 58), t(PLANS, "coder", "changed", 5, 18), t(TEST, "tester", "writing", 1, 64)] },
  {
    at: 3600,
    touches: [t(PRO, "planner", "changed", 12, 40), t(PRO, "coder", "changed", 30, 58), t(INV, "coder", "writing", 40, 72), t(INV, "tester", "writing", 60, 80), t(PLANS, "coder", "changed", 5, 18), t(TEST, "tester", "changed", 1, 64)],
  },
  {
    at: 5000,
    touches: [t(PRO, "planner", "changed", 12, 40), t(PRO, "coder", "changed", 30, 58), t(INV, "coder", "changed", 40, 72), t(INV, "tester", "changed", 60, 80), t(PLANS, "coder", "changed", 5, 18), t(TEST, "tester", "changed", 1, 64)],
  },
];

export default function BranchConflictsExample() {
  const [touches, setTouches] = useState<FileTouch[]>(STEPS[0].touches);
  const [run, setRun] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const play = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setTouches(STEPS[0].touches);
    setRun((n) => n + 1);
    timers.current = STEPS.slice(1).map((s) => setTimeout(() => setTouches(s.touches), s.at));
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the demo on mount
    play();
    return () => timers.current.forEach(clearTimeout);
  }, [play]);

  return (
    <div className="mx-auto w-full max-w-4xl px-1 py-6 sm:px-4">
      <div className="mb-3 flex justify-end">
        <Button variant="ghost" size="sm" onClick={play}>
          Replay
        </Button>
      </div>
      {/* Keyed by run, so a replay clears the picks made on the last one. */}
      <BranchConflicts key={run} title="Prorated plan changes" agents={AGENTS} touches={touches} files={FILES} approaches={APPROACHES} />
    </div>
  );
}
