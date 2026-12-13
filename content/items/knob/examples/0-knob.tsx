"use client";

import { useState } from "react";
import { Knob, type KnobSize } from "@/components/ui/some-uiux/knob/knob";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Knob";

const pct = (v: number) => `${Math.round(v)}%`;
const times = (v: number) => `${v.toFixed(2)}×`;
const semis = (v: number) => (v === 0 ? "0 st" : `${v > 0 ? "+" : "−"}${Math.abs(v)} st`);

export default function KnobExample() {
  const [size, setSize] = useState<KnobSize>("lg");
  const [drag, setDrag] = useState<"circular" | "vertical">("circular");
  const [readout, setReadout] = useState<"auto" | "always" | "hidden">("always");
  const [stability, setStability] = useState(50);
  const [saved, setSaved] = useState(50);

  const common = { size, dragMode: drag, valueLabel: readout } as const;
  return (
    <>
      <div className="flex flex-col items-center gap-6 px-4 py-10">
        <div className="grid grid-cols-2 items-start justify-items-center gap-x-10 gap-y-6 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-8">
          <Knob {...common} label="Stability" value={stability} onValueChange={setStability} onValueCommit={setSaved} defaultValue={50} formatValue={pct} />
          <Knob {...common} label="Similarity" defaultValue={75} formatValue={pct} />
          <Knob {...common} label="Speed" min={0.5} max={2} step={0.05} defaultValue={1} anchor={1} formatValue={times} />
          <Knob {...common} label="Pitch" min={-12} max={12} defaultValue={0} anchor={0} formatValue={semis} />
        </div>
        <p className="text-center text-[12.5px] text-muted-foreground">
          Stability saved at <span className="font-medium text-foreground tabular-nums">{pct(saved)}</span>. Double-click a knob to reset it.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as KnobSize)} options={(["sm", "md", "lg", "xl"] as const).map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Drag">
            <SegmentedControl aria-label="Drag" size="sm" value={drag} onValueChange={(v) => setDrag(v as "circular" | "vertical")} options={[{ value: "circular", label: "Around" }, { value: "vertical", label: "Up and down" }]} />
          </PanelRow>
          <PanelRow label="Value">
            <SegmentedControl
              aria-label="Value"
              size="sm"
              value={readout}
              onValueChange={(v) => setReadout(v as "auto" | "always" | "hidden")}
              options={[
                { value: "always", label: "Always" },
                { value: "auto", label: "On turn" },
                { value: "hidden", label: "Hidden" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
