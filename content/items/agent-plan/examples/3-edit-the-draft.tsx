"use client";

import { useEffect, useRef, useState } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Edit the draft";
export const flush = true;

const DRAFT: PlanStep[] = [
  { id: "list", title: "List upload folders untouched for 18 months" },
  { id: "cost", title: "Estimate what each folder costs per month in hot storage" },
  { id: "copy", title: "Copy the coldest folders to archive storage" },
  { id: "verify", title: "Compare checksums on a 2% sample of copied files" },
  { id: "delete", title: "Delete the originals from hot storage" },
];

/** What a finished step reports, for the steps the draft starts with. Steps you add finish without a line. */
const RESULT: Record<string, string> = {
  list: "212 folders, 3.8 TB",
  cost: "About $410 a month, most of it in 31 folders",
  copy: "31 folders copied, 2.9 TB",
  verify: "1,604 files checked, all match",
  delete: "2.9 TB freed",
};

const BEAT = 1300;

export default function EditTheDraftExample() {
  const [steps, setSteps] = useState(DRAFT);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);

  const patch = (id: string, change: Partial<PlanStep>) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...change } : s)));

  /** Runs the plan as you left it: one step at a time, in your order. */
  const approve = () => {
    stop();
    steps.forEach((step, i) => {
      timers.current.push(setTimeout(() => patch(step.id, { status: "active", startedAt: Date.now() }), i * BEAT));
      timers.current.push(setTimeout(() => patch(step.id, { status: "done", endedAt: Date.now(), detail: RESULT[step.id] }), (i + 1) * BEAT - 120));
    });
  };
  const reset = () => {
    stop();
    setSteps(DRAFT);
  };

  return (
    <>
      <div className="px-4 py-10 sm:px-17">
        <AgentPlan
          title="Archive old photo uploads"
          goal="Folders nobody has opened in 18 months still sit in hot storage. Move them to archive storage without losing a file."
          steps={steps}
          onStepsChange={setSteps}
          onApprove={approve}
        />
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] text-muted-foreground">Rename, drag, remove or add steps, then approve.</span>
          <Button variant="secondary" size="sm" onClick={reset}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
