"use client";

import { useState } from "react";
import { OnboardingSteps, DEFAULT_ONBOARDING_COMPLETED, DEFAULT_ONBOARDING_TASKS } from "@/components/ui/some-uiux/blocks/onboarding/onboarding-steps";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "All set";

const ALL = [...DEFAULT_ONBOARDING_COMPLETED, ...DEFAULT_ONBOARDING_TASKS].map(({ id, title }) => ({ id, title }));

export default function AllSetExample() {
  const [run, setRun] = useState(0);
  const [opened, setOpened] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-3 py-6">
      <OnboardingSteps key={run} tasks={[]} completed={ALL} defaultCompletedOpen={false} onDashboard={() => setOpened(true)} className="w-full max-w-md" />
      <p className="text-xs text-muted-foreground" aria-live="polite">{opened ? "onDashboard fired: open the app here." : "Every task done: the header turns into the all-set state."}</p>
      <ExamplePanel>
        <Button variant="secondary" size="sm" onClick={() => { setRun((n) => n + 1); setOpened(false); }}>
          Restart
        </Button>
      </ExamplePanel>
    </div>
  );
}
