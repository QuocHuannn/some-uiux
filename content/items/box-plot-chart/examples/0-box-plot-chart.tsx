"use client";

import { useState } from "react";
import { BoxPlotChart, type BoxGroup } from "@/components/ui/some-uiux/box-plot-chart/box-plot-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Box Plot Chart";

/** A repeatable value in (0, 1): a fixed hash stands in for randomness, so server and client draw the same boxes. */
const hash = (i: number, k: number) => {
  const x = Math.sin(i * 91.7 + k * 233.3) * 24634.6345;
  return Math.min(0.999, Math.max(0.001, x - Math.floor(x)));
};
/** Minutes from order to doorstep: a skewed spread around `typical`, with a few long waits in the tail. */
const waits = (k: number, typical: number, spread: number, tail: number) =>
  Array.from({ length: 60 }, (_, i) => {
    const u = hash(i, k);
    const long = hash(i, k + 50) < tail ? 18 + 30 * hash(i, k + 90) : 0;
    return Math.round(typical + spread * (u - 0.4) * (1 + u) + long);
  });

const KITCHENS = [
  { key: "harbour", label: "Harbour St" },
  { key: "market", label: "Old Market" },
  { key: "uni", label: "University" },
  { key: "airport", label: "Airport Rd" },
  { key: "hill", label: "Hillside" },
];
const SHIFTS: Record<string, BoxGroup[]> = {
  lunch: KITCHENS.map((d, k) => ({ ...d, values: waits(k, [24, 31, 19, 38, 27][k]!, [12, 16, 9, 20, 14][k]!, [0.04, 0.08, 0.02, 0.1, 0.05][k]!) })),
  dinner: KITCHENS.map((d, k) => ({ ...d, values: waits(k + 7, [29, 35, 22, 33, 41][k]!, [14, 18, 10, 16, 22][k]!, [0.06, 0.1, 0.03, 0.05, 0.12][k]!) })),
  late: KITCHENS.map((d, k) => ({ ...d, values: waits(k + 13, [21, 26, 17, 30, 23][k]!, [8, 12, 7, 15, 10][k]!, [0.02, 0.05, 0.01, 0.08, 0.03][k]!) })),
};
const minutes = (v: number) => `${Math.round(v)} min`;

export default function BoxPlotChartExample() {
  const [shift, setShift] = useState("lunch");
  const [orientation, setOrientation] = useState<"vertical" | "horizontal">("vertical");
  return (
    <>
      <BoxPlotChart data={SHIFTS[shift]!} label="Delivery time by kitchen" orientation={orientation} format={minutes} showMean />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shift">
            <SegmentedControl
              aria-label="Shift"
              size="sm"
              value={shift}
              onValueChange={setShift}
              options={[
                { value: "lunch", label: "Lunch" },
                { value: "dinner", label: "Dinner" },
                { value: "late", label: "Late night" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Orientation">
            <SegmentedControl
              aria-label="Orientation"
              size="sm"
              value={orientation}
              onValueChange={(v) => setOrientation(v as "vertical" | "horizontal")}
              options={[
                { value: "vertical", label: "Upright" },
                { value: "horizontal", label: "Sideways" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
