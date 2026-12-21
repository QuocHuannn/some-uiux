"use client";

import { useState } from "react";
import { VectorField } from "@/components/ui/some-uiux/vector-field/vector-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Vector Field";

export default function VectorFieldExample() {
  const [layout, setLayout] = useState<"inline" | "stack">("inline");
  const [size, setSize] = useState<"sm" | "md">("md");
  const [frame, setFrame] = useState<number[]>([1200, 630]);
  const [linked, setLinked] = useState(true);
  const [saved, setSaved] = useState<number[]>([1200, 630]);
  const ratio = frame[1] ? frame[0] / frame[1] : 1;

  return (
    <>
      <div className="mx-auto flex w-full max-w-[420px] flex-col gap-5 px-4 py-8">
        <div className="flex h-28 items-center justify-center rounded-[12px] border border-dashed border-border">
          <div
            aria-hidden="true"
            className="max-h-20 max-w-[85%] rounded-[6px] bg-[color-mix(in_srgb,var(--chart-1,oklch(0.585_0.2_277))_16%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--chart-1,oklch(0.585_0.2_277))_45%,transparent)] transition-[aspect-ratio] duration-(--su-dur) motion-reduce:transition-none"
            style={{ aspectRatio: String(Math.max(0.2, Math.min(5, ratio))), height: ratio >= 1 ? undefined : "5rem", width: ratio >= 1 ? "85%" : undefined }}
          />
        </div>
        <VectorField
          label="Export size"
          axes={["W", "H"]}
          unit="px"
          min={16}
          max={4096}
          step={1}
          linkable
          linked={linked}
          onLinkedChange={setLinked}
          defaultValue={[1200, 630]}
          value={frame}
          onValueChange={setFrame}
          onValueCommit={setSaved}
          layout={layout}
          size={size}
        />
        <VectorField label="Inner padding" axes={["T", "R", "B", "L"]} min={0} max={96} defaultValue={[24, 32, 24, 32]} layout={layout} size={size} />
        <VectorField label="Scale" axes={["X", "Y", "Z"]} step={0.05} min={0} max={4} defaultValue={[1, 1, 1]} linkable defaultLinked layout={layout} size={size} />
        <p className="text-[12.5px] text-muted-foreground">
          Saved at <span className="font-medium text-foreground tabular-nums">{saved.join(" × ")} px</span>
          {linked ? ", proportions kept" : ""}. Drag a letter to scrub: Shift is coarser, Alt finer.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl aria-label="Layout" size="sm" value={layout} onValueChange={(v) => setLayout(v as "inline" | "stack")} options={[{ value: "inline", label: "Inline" }, { value: "stack", label: "Stack" }]} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={[{ value: "sm", label: "sm" }, { value: "md", label: "md" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
