"use client";

import { useState } from "react";
import { AngleField } from "@/components/ui/some-uiux/angle-field/angle-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Angle Field";

export default function AngleFieldExample() {
  const [size, setSize] = useState<"sm" | "md">("md");
  const [layout, setLayout] = useState<"inline" | "stack">("inline");
  const [direction, setDirection] = useState(120);
  const [committed, setCommitted] = useState(120);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[340px] flex-col gap-5 px-4 py-8">
        <div
          aria-hidden="true"
          className="h-24 rounded-[12px] border border-border"
          style={{ background: `linear-gradient(${direction}deg, var(--su-accent, var(--primary)), color-mix(in srgb, var(--su-accent, var(--primary)) 10%, var(--card)))` }}
        />
        <AngleField label="Gradient direction" size={size} layout={layout} step={1} largeStep={15} defaultValue={120} value={direction} onValueChange={setDirection} onValueCommit={setCommitted} />
        <AngleField label="Shadow angle" size={size} layout={layout} step={5} largeStep={45} defaultValue={225} />
        <p className="text-[12.5px] text-muted-foreground">
          Gradient saved at <span className="font-medium text-foreground tabular-nums">{committed}°</span>. Drag around a dial (Shift for fine turns) or type degrees; 360 wraps to 0.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={[{ value: "sm", label: "sm" }, { value: "md", label: "md" }]} />
          </PanelRow>
          <PanelRow label="Layout">
            <SegmentedControl aria-label="Layout" size="sm" value={layout} onValueChange={(v) => setLayout(v as "inline" | "stack")} options={[{ value: "inline", label: "Inline" }, { value: "stack", label: "Stack" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
