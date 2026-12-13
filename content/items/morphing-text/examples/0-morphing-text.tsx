"use client";

import { useState } from "react";
import { MorphingText } from "@/components/ui/some-uiux/morphing-text/morphing-text";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Morphing Text";

export default function MorphingTextExample() {
  const [morph, setMorph] = useState(1200);
  const [hold, setHold] = useState(1800);

  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <MorphingText texts={["Plan", "Draft", "Review", "Ship"]} morphMs={morph} holdMs={hold} className="text-[56px] leading-none font-bold tracking-tight sm:text-[72px]" />
      <p className="text-[14px] text-muted-foreground">Four steps, one agent run</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Morph">
            <div className="flex items-center gap-3">
              <Slider size="sm" aria-label="Morph" min={600} max={2400} step={200} value={morph} onValueChange={setMorph} className="w-40" />
              <span className="text-[12px] text-muted-foreground tabular-nums">{(morph / 1000).toFixed(1)}s</span>
            </div>
          </PanelRow>
          <PanelRow label="Hold">
            <div className="flex items-center gap-3">
              <Slider size="sm" aria-label="Hold" min={600} max={4000} step={200} value={hold} onValueChange={setHold} className="w-40" />
              <span className="text-[12px] text-muted-foreground tabular-nums">{(hold / 1000).toFixed(1)}s</span>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
