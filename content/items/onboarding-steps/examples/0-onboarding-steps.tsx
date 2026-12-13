"use client";

import { useState } from "react";
import { OnboardingSteps, DEFAULT_ONBOARDING_COMPLETED, DEFAULT_ONBOARDING_TASKS } from "@/components/ui/some-uiux/blocks/onboarding/onboarding-steps";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Onboarding Steps";

export default function OnboardingStepsExample() {
  const [fresh, setFresh] = useState(false);
  const [open, setOpen] = useState(true);
  const [done, setDone] = useState<string[]>([]);
  const tasks = fresh ? [...DEFAULT_ONBOARDING_COMPLETED, ...DEFAULT_ONBOARDING_TASKS] : DEFAULT_ONBOARDING_TASKS;
  return (
    <div className="flex w-full flex-col items-center gap-3 py-6">
      <OnboardingSteps
        key={fresh ? "fresh" : "started"}
        tasks={tasks}
        completed={fresh ? [] : DEFAULT_ONBOARDING_COMPLETED}
        completedOpen={open}
        onCompletedOpenChange={setOpen}
        onTaskComplete={(id) => setDone((d) => [...d, id])}
        onReset={() => setDone([])}
        className="w-full max-w-md"
      />
      <p className="font-mono text-xs text-muted-foreground">onTaskComplete: {done.length ? done.join(", ") : "—"}</p>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={fresh} className={fresh ? PRESSED : UNPRESSED} onClick={() => { setFresh((v) => !v); setDone([]); }}>
            Nothing completed yet
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={open} className={open ? PRESSED : UNPRESSED} onClick={() => setOpen((v) => !v)}>
            Completed group open
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
