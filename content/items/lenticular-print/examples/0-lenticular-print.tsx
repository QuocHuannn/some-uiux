"use client";

import { useState } from "react";
import { LenticularPrint } from "@/components/ui/some-uiux/lenticular-print/lenticular-print";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Lenticular Print";

const FRAMES = [
  { src: "/demo/workspace/harbour-morning.webp", alt: "Boats moored at the quay in early light", label: "First light" },
  { src: "/demo/workspace/bridge-dusk.webp", alt: "The stone bridge with its lamps lit", label: "Last light" },
];

export default function LenticularPrintExample() {
  const [interaction, setInteraction] = useState("drag");
  const [ribs, setRibs] = useState("36");
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <LenticularPrint label="Postcard of the harbour town" frames={FRAMES} defaultValue={38} interaction={interaction as "drag" | "hover"} lenses={Number(ribs)} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Interaction">
            <SegmentedControl aria-label="Interaction" size="sm" value={interaction} onValueChange={setInteraction} options={[{ value: "drag", label: "Drag" }, { value: "hover", label: "Follow mouse" }]} />
          </PanelRow>
          <PanelRow label="Ribs">
            <SegmentedControl aria-label="Ribs" size="sm" value={ribs} onValueChange={setRibs} options={[{ value: "16", label: "16" }, { value: "36", label: "36" }, { value: "64", label: "64" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
