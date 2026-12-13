"use client";

import { useState } from "react";
import { GradientText } from "@/components/ui/some-uiux/text-animation/gradient-text";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Gradient Text";
export const flush = true;

const PALETTES = {
  theme: undefined,
  indigo: ["#6366f1", "#a855f7", "#8b5cf6", "#6366f1"],
  emerald: ["#059669", "#14b8a6", "#22c55e", "#059669"],
} as const;
type Palette = keyof typeof PALETTES;
type Motion = "enter" | "hover" | "loop" | "none";

export default function GradientTextExample() {
  const [palette, setPalette] = useState<Palette>("indigo");
  const [motion, setMotion] = useState<Motion>("loop");
  const [speed, setSpeed] = useState(8);
  const [run, setRun] = useState(0);
  const colors = PALETTES[palette] ? [...PALETTES[palette]] : undefined;

  return (
    <>
      <div key={run} className="flex min-h-[250px] flex-col items-center justify-center gap-6 px-4 pb-12 pt-[57px] text-center">
        <GradientText pill colors={colors} motion={motion} speed={speed} className="text-[13px] font-medium">
          New: Agent Avatar
        </GradientText>
        <h2 className="text-[48px] leading-tight font-semibold tracking-[-0.025em] text-foreground">
          Show your agents{" "}
          <GradientText colors={colors} motion={motion} speed={speed}>
            at work
          </GradientText>
        </h2>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Colours">
            <SegmentedControl
              aria-label="Colours"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as Palette)}
              options={[
                { value: "theme", label: "Theme" },
                { value: "indigo", label: "Indigo" },
                { value: "emerald", label: "Emerald" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Motion">
            <SegmentedControl
              aria-label="Motion"
              size="sm"
              value={motion}
              onValueChange={(v) => setMotion(v as Motion)}
              options={[
                { value: "enter", label: "Enter" },
                { value: "hover", label: "Hover" },
                { value: "loop", label: "Loop" },
                { value: "none", label: "None" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Speed">
            <span className="-my-0.5 flex items-center gap-2.5">
              <Slider aria-label="Speed" size="sm" className="w-[160px]" min={2} max={16} value={speed} onValueChange={setSpeed} formatValue={(v) => `${v}s`} />
              <span className="text-[12.5px] tabular-nums text-muted-foreground">{speed}s</span>
            </span>
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
