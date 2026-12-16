"use client";

import { useState } from "react";
import { ScrollStory, type ScrollStoryStep } from "@/components/ui/some-uiux/scroll-story/scroll-story";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own card";

const STEPS: ScrollStoryStep[] = [
  { id: "pick", label: "Pick", title: "Choose the plants", body: "Tell us the room and the light; we suggest four that will cope." },
  { id: "pot", label: "Pot", title: "Potted the day before", body: "Every plant is repotted in fresh soil the evening before it ships." },
  { id: "care", label: "Care", title: "Reminders that fit the plant", body: "Watering nudges follow each plant's own thirst, not a fixed calendar." },
  { id: "swap", label: "Swap", title: "Struggling? Swap it", body: "Send a photo within sixty days and a healthy one goes out the same week." },
];

/** A card driven only by the --su-s0…--su-s3 properties: four tiles fill and a counter follows the scroll. */
function PlantCard() {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border bg-card p-5">
      <p className="text-sm font-medium">Your plant box</p>
      <div className="grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <div key={s.id} className="relative h-24 overflow-hidden rounded-xl border bg-muted">
            <span className="absolute inset-0 origin-bottom bg-[var(--chart-3)]" style={{ scale: `1 var(--su-s${i}, 0)`, opacity: 0.6 }} />
            <span className="absolute inset-x-0 bottom-2 text-center text-xs font-medium">{s.label}</span>
          </div>
        ))}
      </div>
      <p className="font-mono text-xs text-muted-foreground" data-su-text="done">
        0 of 4 ready
      </p>
    </div>
  );
}

export default function ScrollStoryOwnCardExample() {
  const [at, setAt] = useState(0);
  return (
    <>
      <ScrollStory
        className="mx-auto max-w-4xl"
        label="Plant box walkthrough"
        steps={STEPS}
        renderProduct={() => <PlantCard />}
        frameText={(p) => ({ done: `${Math.min(4, Math.floor(p + 0.28))} of 4 ready` })}
        onStepChange={setAt}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onStepChange">
            <span className="font-mono text-xs text-muted-foreground">
              {at} ({STEPS[at]?.id})
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
