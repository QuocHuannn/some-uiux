"use client";

import { useState } from "react";
import { OnboardingChecklist, type ChecklistStep } from "@/components/ui/some-uiux/blocks/onboarding/onboarding-checklist";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Onboarding Checklist";
export const flush = true;

const ALL = ["workspace", "agent", "teammate", "budget", "review"];

export default function OnboardingChecklistExample() {
  const [done, setDone] = useState<string[]>(["workspace"]);
  const [snooze, setSnooze] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const has = (id: string) => done.includes(id);
  const mark = (id: string) => setDone((d) => (d.includes(id) ? d : [...d, id]));

  const steps: ChecklistStep[] = [
    { id: "workspace", title: "Create your workspace", done: has("workspace") },
    {
      id: "agent",
      title: "Connect your first agent",
      description: "Point an agent at Relaybox so its runs show up here.",
      cta: { label: "Connect agent" },
      how: "Install the SDK, set RELAYBOX_KEY in the agent's environment and start a run. It appears here within a few seconds.",
      done: has("agent"),
    },
    { id: "teammate", title: "Invite a teammate", cta: { label: "Invite" }, description: "Teammates can approve plans and read runs.", done: has("teammate") },
    { id: "budget", title: "Set a monthly budget", description: "Runs pause before they go over it.", cta: { label: "Set budget" }, locked: has("agent") ? false : "Connect an agent first", done: has("budget") },
    { id: "review", title: "Review your first run", description: "Open a finished run and read its trace.", cta: { label: "Open a run" }, done: has("review") },
  ];

  return (
    <>
      <div className="flex justify-center px-4 py-4">
        {!dismissed && (
          <OnboardingChecklist
            className="w-[384px] max-w-full"
            steps={steps}
            description="From an empty workspace to your first reviewed run."
            onStepAction={mark}
            onSnooze={snooze ? () => setDismissed(true) : undefined}
            onDismiss={snooze ? () => setDismissed(true) : undefined}
          />
        )}
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-3">
          <Toggle size="sm" variant="outline" pressed={snooze} onPressedChange={setSnooze}>
            Snooze and dismiss
          </Toggle>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setDone(ALL)}>
              Complete all
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setDone(["workspace"]);
                setDismissed(false);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
