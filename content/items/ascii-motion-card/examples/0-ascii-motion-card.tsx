"use client";

import { useState } from "react";
import { AsciiMotionCard, type AsciiMotionTone } from "@/components/ui/some-uiux/ascii-motion-card/ascii-motion-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "ASCII Motion Card";
export const flush = true;

type Surface = "studio" | "adaptive";

export default function AsciiMotionCardExample() {
  const [tone, setTone] = useState<AsciiMotionTone>("emerald");
  const [surface, setSurface] = useState<Surface>("studio");
  return (
    <div className="mx-auto w-full max-w-[440px] px-4 py-10">
      <AsciiMotionCard
        tone={tone}
        surface={surface}
        title="Tide tables, drawn in type"
        description="Each pattern is a few lines of math over a grid of characters. Move over the plate to brighten it; click for a ripple."
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl
              size="sm"
              aria-label="Tone"
              value={tone}
              onValueChange={(v) => setTone(v as AsciiMotionTone)}
              options={[
                { value: "emerald", label: "Emerald" },
                { value: "cobalt", label: "Cobalt" },
                { value: "amber", label: "Amber" },
                { value: "mono", label: "Mono" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Surface">
            <SegmentedControl
              size="sm"
              aria-label="Surface"
              value={surface}
              onValueChange={(v) => setSurface(v as Surface)}
              options={[
                { value: "studio", label: "Studio" },
                { value: "adaptive", label: "Adaptive" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
