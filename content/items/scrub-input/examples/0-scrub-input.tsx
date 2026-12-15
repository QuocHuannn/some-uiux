"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ScrubInput } from "@/components/ui/some-uiux/scrub-input/scrub-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Scrub Input";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Rotate = () => (
  <svg {...S}>
    <path d="M13 8a5 5 0 1 1-1.46-3.54" />
    <path d="M13 2.5v3h-3" />
  </svg>
);
const Corner = () => (
  <svg {...S}>
    <path d="M3 13V8a5 5 0 0 1 5-5h5" />
  </svg>
);
const Drop = () => (
  <svg {...S}>
    <path d="M8 2.5s4.5 4.6 4.5 7.5a4.5 4.5 0 0 1-9 0C3.5 7.1 8 2.5 8 2.5z" />
  </svg>
);

const SIZES = [
  { value: "md", label: "md" },
  { value: "sm", label: "sm" },
];
const STATES = [
  { value: "default", label: "Default" },
  { value: "readonly", label: "Read only" },
  { value: "disabled", label: "Disabled" },
];

export default function ScrubInputExample() {
  const [size, setSize] = useState<"sm" | "md">("md");
  const [state, setState] = useState("default");
  const [box, setBox] = useState({ x: 120, y: 48, w: 320, h: 180, r: 0, radius: 12, opacity: 100 });
  const set = (k: keyof typeof box) => (v: number) => setBox((b) => ({ ...b, [k]: v }));
  const common = { size, readOnly: state === "readonly", disabled: state === "disabled" };

  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_136px] sm:items-start">
        <section aria-label="Layer" className="grid gap-2">
          <h3 className="text-[12px] font-medium text-muted-foreground">Layer</h3>
          <div className="grid grid-cols-2 gap-2">
            <ScrubInput label="X" value={box.x} onValueChange={set("x")} unit="px" {...common} />
            <ScrubInput label="Y" value={box.y} onValueChange={set("y")} unit="px" {...common} />
            <ScrubInput label="W" value={box.w} onValueChange={set("w")} min={0} unit="px" resetValue={320} {...common} />
            <ScrubInput label="H" value={box.h} onValueChange={set("h")} min={0} unit="px" resetValue={180} {...common} />
            <ScrubInput label={<Rotate />} aria-label="Rotation" value={box.r} onValueChange={set("r")} min={0} max={360} wrap track={false} unit="°" units={["°"]} resetValue={0} {...common} />
            <ScrubInput label={<Corner />} aria-label="Corner radius" value={box.radius} onValueChange={set("radius")} min={0} max={100} unit="px" {...common} />
          </div>
          <ScrubInput label={<Drop />} aria-label="Opacity" value={box.opacity} onValueChange={set("opacity")} min={0} max={100} unit="%" resetValue={100} {...common} />
        </section>
        <div className="grid h-[136px] place-items-center overflow-hidden rounded-[10px] bg-muted/50 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)]" aria-hidden="true">
          <div
            className="bg-primary"
            style={{
              width: Math.min(96, Math.max(8, box.w / 4)),
              height: Math.min(96, Math.max(8, box.h / 4)),
              borderRadius: box.radius / 2,
              opacity: box.opacity / 100,
              transform: `rotate(${box.r}deg)`,
            }}
          />
        </div>
        <p className="text-[12px] text-muted-foreground sm:col-span-2">Drag a label sideways. Shift is ten times coarser, Alt ten times finer, Escape cancels a drag. Double click W, H, rotation or opacity to reset.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={SIZES} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
