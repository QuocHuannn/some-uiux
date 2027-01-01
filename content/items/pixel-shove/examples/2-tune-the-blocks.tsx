"use client";

import { useState } from "react";
import { PixelShove } from "@/components/ui/some-uiux/pixel-shove/pixel-shove";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tune the blocks";
export const flush = true;

const POSES = {
  whole: undefined,
  drift: [{ from: [0.2, 0.62], to: [0.8, 0.44] }],
  burst: [{ at: [0.6, 0.5], force: 1.3 }],
} as const;
type Pose = keyof typeof POSES;
const percent = (v: number) => `${Math.round(v * 100)}%`;

export default function TuneTheBlocksExample() {
  const [cell, setCell] = useState(20);
  const [reach, setReach] = useState(6);
  const [strength, setStrength] = useState(1);
  const [split, setSplit] = useState(0.06);
  const [pose, setPose] = useState<Pose>("drift");
  return (
    <>
      <div className="px-4 py-6 sm:px-8 sm:py-8">
        <PixelShove
          src="/demo/records/low-season.webp"
          alt="Cut-paper coast with coral sandbanks and a small paper boat on green water"
          cell={cell}
          reach={reach}
          strength={strength}
          split={split}
          pose={POSES[pose]}
          className="mx-auto aspect-square max-w-[420px]"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="At rest">
            <SegmentedControl
              aria-label="At rest"
              size="sm"
              value={pose}
              onValueChange={(v) => setPose(v as Pose)}
              options={[
                { value: "whole", label: "Whole" },
                { value: "drift", label: "Pushed" },
                { value: "burst", label: "Thrown" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Block">
            <div className="w-48">
              <Slider aria-label="Block" size="sm" value={cell} onValueChange={setCell} min={8} max={56} step={4} formatValue={(v) => `${v}px`} />
            </div>
          </PanelRow>
          <PanelRow label="Reach">
            <div className="w-48">
              <Slider aria-label="Reach" size="sm" value={reach} onValueChange={setReach} min={2} max={12} step={1} formatValue={(v) => `${v} blocks`} />
            </div>
          </PanelRow>
          <PanelRow label="Strength">
            <div className="w-48">
              <Slider aria-label="Strength" size="sm" value={strength} onValueChange={setStrength} min={0.2} max={2} step={0.1} formatValue={percent} />
            </div>
          </PanelRow>
          <PanelRow label="Colour split">
            <div className="w-48">
              <Slider aria-label="Colour split" size="sm" value={split} onValueChange={setSplit} min={0} max={0.5} step={0.02} formatValue={percent} />
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
