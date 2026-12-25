"use client";

import { useMemo, useState } from "react";
import { EnergyFlow } from "@/components/ui/some-uiux/energy-flow/energy-flow";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { dayOf } from "./demo-day";

export const title = "Energy Flow";

const USE = [0.4, 0.3, 0.3, 0.3, 0.3, 0.5, 1.2, 2.6, 1.8, 0.9, 0.7, 0.8, 1.4, 1.1, 0.8, 0.9, 1.3, 2.4, 3.6, 3.1, 2.2, 1.6, 0.9, 0.5];
const HOUSE = { panels: 6.4, sun: [6.2, 20.4] as [number, number], use: USE, battery: { size: 10, power: 4, start: 30 } };

export default function EnergyFlowExample() {
  const [sky, setSky] = useState("clear");
  const readings = useMemo(() => dayOf({ ...HOUSE, cloud: sky === "clear" ? 0.06 : 0.85 }, 11.25), [sky]);
  return (
    <>
      <EnergyFlow className="mx-auto" title="14 Orchard Lane" meta="Thursday 14 May" readings={readings} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Sky">
            <SegmentedControl size="sm" aria-label="Sky" value={sky} onValueChange={setSky} options={[{ value: "clear", label: "Clear" }, { value: "cloudy", label: "Cloudy" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
