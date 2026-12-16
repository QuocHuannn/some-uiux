"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { AiFeatureLaunch, AI_FEATURE_LAUNCH_STEPS } from "@/components/ui/some-uiux/ai-feature-launch/ai-feature-launch";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const LONG = [
  {
    id: "long",
    title: "A deliberately long step title that has to wrap onto a second line",
    description: "A description that also runs long, to check that the copy wraps cleanly and the card keeps the height of its tallest step.",
    benefits: [
      { icon: <Sparkles />, label: "A benefit label that is much longer than the forty-five characters it was written for" },
      { icon: <Sparkles />, label: "Short one" },
      { icon: <Sparkles />, label: "Another benefit that wraps on a phone" },
    ],
  },
  ...AI_FEATURE_LAUNCH_STEPS.slice(1),
];

export default function AiFeatureLaunchEdgeCases() {
  const [kind, setKind] = useState("long");
  return (
    <>
      {kind === "long" && <AiFeatureLaunch key="long" className="mx-auto" steps={LONG} workspaceName="The Very Long Workspace Name Collective" memberCount={1280} />}
      {kind === "one" && <AiFeatureLaunch key="one" className="mx-auto" steps={AI_FEATURE_LAUNCH_STEPS.slice(2)} defaultEnabled />}
      {kind === "none" && <AiFeatureLaunch key="none" className="mx-auto" steps={[]} badge={null} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "long", label: "Long text" },
                { value: "one", label: "One step, already on" },
                { value: "none", label: "No steps" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
