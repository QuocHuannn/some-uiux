"use client";

import { useState } from "react";
import { OnboardingIllustration, type OnboardingIllustrationStep } from "@/components/ui/some-uiux/onboarding-illustration/onboarding-illustration";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const LONG: OnboardingIllustrationStep[] = [
  {
    id: "a",
    scene: "plan",
    title: "A deliberately long step title that keeps going to check how it wraps over two lines",
    description:
      "And a description that runs on for far longer than any real onboarding sentence should, to make sure the copy block grows instead of clipping and the buttons below still line up with each other.",
    label: "A week grid",
  },
  { id: "b", scene: "collect", title: "Short", description: "Brief.", label: "Three cards" },
];
const ONE: OnboardingIllustrationStep[] = [{ id: "only", scene: "workspace", title: "Just one step", description: "With a single step there are no dots, and the finish button shows straight away.", label: "An app window" }];

export default function OnboardingIllustrationEdgeCases() {
  const [kind, setKind] = useState("long");
  return (
    <>
      <OnboardingIllustration key={kind} className="mx-auto" steps={kind === "long" ? LONG : ONE} />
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
                { value: "one", label: "One step" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
