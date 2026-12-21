"use client";

import { useState } from "react";
import { QuadrantChart, type QuadrantPoint } from "@/components/ui/some-uiux/quadrant-chart/quadrant-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Quadrant Chart";

const dish = (key: string, label: string, x: number, y: number, size: number): QuadrantPoint => ({ key, label, x, y, size });
const SEASONS: Record<string, QuadrantPoint[]> = {
  summer: [
    dish("tacos", "Fish tacos", 182, 64, 3900),
    dish("burger", "Smash burger", 241, 41, 5100),
    dish("salad", "Peach salad", 96, 71, 1400),
    dish("ramen", "Cold noodles", 133, 58, 2100),
    dish("ribs", "Short ribs", 58, 37, 1200),
    dish("pie", "Key lime pie", 77, 69, 900),
    dish("fries", "Loaded fries", 205, 72, 2600),
    dish("risotto", "Pea risotto", 41, 52, 600),
    dish("curry", "Green curry", 119, 33, 1700),
    dish("bowl", "Grain bowl", 164, 49, 2300),
  ],
  winter: [
    dish("tacos", "Fish tacos", 97, 61, 1900),
    dish("burger", "Smash burger", 228, 43, 4900),
    dish("salad", "Peach salad", 34, 66, 400),
    dish("ramen", "Cold noodles", 52, 55, 800),
    dish("ribs", "Short ribs", 171, 39, 4100),
    dish("pie", "Key lime pie", 61, 70, 700),
    dish("fries", "Loaded fries", 214, 71, 2800),
    dish("risotto", "Pea risotto", 129, 57, 1900),
    dish("curry", "Green curry", 188, 36, 3400),
    dish("bowl", "Grain bowl", 108, 50, 1500),
  ],
};
const QUADRANTS: [string, string, string, string] = ["Promote", "Feature", "Rethink", "Reprice"];

export default function QuadrantChartExample() {
  const [season, setSeason] = useState("summer");
  return (
    <>
      <QuadrantChart
        data={SEASONS[season]!}
        label="Menu dishes by orders and margin"
        xLabel="Orders per week"
        yLabel="Margin"
        sizeLabel="Revenue"
        quadrants={QUADRANTS}
        formatY={(v) => `${v}%`}
        formatSize={(v) => `$${v.toLocaleString("en-US")}`}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Season">
            <SegmentedControl
              aria-label="Season"
              size="sm"
              value={season}
              onValueChange={setSeason}
              options={[
                { value: "summer", label: "Summer" },
                { value: "winter", label: "Winter" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
