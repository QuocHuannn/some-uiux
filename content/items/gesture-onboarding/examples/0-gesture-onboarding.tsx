"use client";

import { useState } from "react";
import { GestureOnboarding } from "@/components/ui/some-uiux/gesture-onboarding/gesture-onboarding";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Gesture Onboarding";
export const flush = true;

export default function GestureOnboardingExample() {
  const [learned, setLearned] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [auto, setAuto] = useState<"on" | "off">("on");
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className="mx-auto w-full max-w-[440px] px-4 py-8 sm:py-10">
        <GestureOnboarding autoAdvance={auto === "on"} paused={paused} onStepComplete={(s) => setLearned((l) => (l.includes(s.label) ? l : [...l, s.label]))} onComplete={() => setFinished(true)} />
        <p className="mt-3 min-h-5 text-[12.5px] text-muted-foreground">
          {finished ? `onComplete fired · learned: ${learned.join(", ") || "none"}` : learned.length ? `onStepComplete: ${learned.join(", ")}` : "Try the gesture on the stage, or use the keys in each step's hint."}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Auto-advance">
            <SegmentedControl aria-label="Auto-advance" size="sm" value={auto} onValueChange={(v) => setAuto(v as "on" | "off")} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause hints
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
