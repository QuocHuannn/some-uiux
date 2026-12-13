"use client";

import { useState } from "react";
import { RevealGroup, type RevealPreset } from "@/components/ui/some-uiux/reveal-group/reveal-group";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { FEATURES, FeatureCard } from "./features";

export const title = "Reveal Group";

export default function RevealGroupExample() {
  const [preset, setPreset] = useState<RevealPreset>("slide");
  const [run, setRun] = useState(0);

  return (
    <div className="w-full max-w-[720px] py-4">
      {/* A new key remounts the group, so Replay and a preset change play the reveal again. */}
      <RevealGroup key={`${preset}-${run}`} preset={preset} className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {FEATURES.map((f) => (
          <FeatureCard key={f.title} {...f} />
        ))}
      </RevealGroup>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Preset">
            <SegmentedControl
              size="sm"
              aria-label="Preset"
              value={preset}
              onValueChange={(v) => setPreset(v as RevealPreset)}
              options={[
                { value: "fade", label: "Fade" },
                { value: "slide", label: "Slide" },
                { value: "scale", label: "Scale" },
                { value: "blur-slide", label: "Blur" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Replay">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Play again
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
