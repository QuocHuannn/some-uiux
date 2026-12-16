"use client";

import { useRef, useState } from "react";
import { OnboardingIllustration, type OnboardingIllustrationStep } from "@/components/ui/some-uiux/onboarding-illustration/onboarding-illustration";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own steps";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Tidewave is a fictional podcast studio. The middle scene is drawn from our own shapes: a microphone on a stand.
const STEPS: OnboardingIllustrationStep[] = [
  { id: "show", scene: "workspace", title: "Name your show", description: "Pick a title and cover colour. You can change both before the first episode goes out.", label: "A studio window with a sidebar" },
  {
    id: "take",
    scene: [
      { x: 100, y: 18, w: 40, h: 66, r: 20, a: 1 },
      { x: 118, y: 84, w: 4, h: 22, r: 2 },
      { x: 94, y: 106, w: 52, h: 7, r: 3.5 },
      { x: 80, y: 46, w: 6, h: 30, r: 3, o: 0.55 },
      { x: 154, y: 46, w: 6, h: 30, r: 3, o: 0.55 },
      { x: 66, y: 54, w: 6, h: 14, r: 3, o: 0.35 },
      { x: 168, y: 54, w: 6, h: 14, r: 3, o: 0.35 },
    ],
    title: "Record a first take",
    description: "Ten seconds is enough to check your levels. Nothing is published until you say so.",
    label: "A microphone on a stand with sound bars on both sides",
  },
  { id: "guest", scene: "people", title: "Bring a co-host", description: "Send a link and they join the next session from their browser.", label: "Three people side by side" },
];

export default function OnboardingIllustrationOwnSteps() {
  const [step, setStep] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const tries = useRef(0);

  const finish = async () => {
    await sleep(900);
    tries.current += 1;
    if (tries.current === 1) throw new Error("The studio is still setting up another show. Try again in a moment.");
  };

  return (
    <>
      <OnboardingIllustration
        className="mx-auto"
        steps={STEPS}
        step={step}
        onStepChange={setStep}
        onFinish={finish}
        onSkip={() => (setSkipped(true), setStep(STEPS.length - 1))}
        finishLabel="Open the studio"
        aria-label="Welcome to Tidewave"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <span className="text-[12.5px] text-muted-foreground tabular-nums">
              step {step + 1} of {STEPS.length}
              {skipped ? ", skipped ahead once" : ""}; the first finish fails on purpose
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
