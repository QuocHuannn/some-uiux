"use client";

import { useState } from "react";
import { HowItWorks, type HowItWorksStep } from "@/components/ui/some-uiux/how-it-works/how-it-works";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "How it works";
export const flush = true;

const STEPS: HowItWorksStep[] = [
  { title: "Connect your sources", text: "Pick the tools the agent may read. It starts read-only; you grant more later.", duration: "2 min" },
  { title: "Describe the job", text: "Say what done looks like in plain words. The agent drafts a plan you can edit.", duration: "5 min" },
  { title: "Review, then ship", text: "Watch the first runs step by step and approve anything that writes or sends.", duration: "1 day" },
  { title: "Let it run", text: "It works on a schedule and asks when unsure. Every run leaves a full trace." },
];

export default function HowItWorksExample() {
  const [count, setCount] = useState<"3" | "4">("3");
  return (
    <>
      <HowItWorks
        eyebrow="How it works"
        title="From sign-up to first run in an afternoon"
        lead="No pipelines to build. Connect, describe, review, and the agent takes it from there."
        steps={STEPS.slice(0, Number(count))}
        action={{ label: "Read the setup guide", href: "#guide" }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Steps">
            <SegmentedControl
              aria-label="Steps"
              size="sm"
              value={count}
              onValueChange={(v) => setCount(v as "3" | "4")}
              options={[
                { value: "3", label: "3 steps" },
                { value: "4", label: "4 steps" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
