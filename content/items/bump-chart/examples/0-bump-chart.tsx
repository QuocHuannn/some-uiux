"use client";

import { useState } from "react";
import { BumpChart, type BumpSeries } from "@/components/ui/some-uiux/bump-chart/bump-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Bump Chart";

const WEEKS = ["Wk 1", "Wk 2", "Wk 3", "Wk 4", "Wk 5", "Wk 6", "Wk 7", "Wk 8"];
const STORES: Record<string, BumpSeries[]> = {
  riverside: [
    { key: "flat-white", label: "Flat white", values: [412, 398, 405, 377, 360, 352, 341, 338] },
    { key: "chai", label: "Spiced chai", values: [180, 214, 266, 301, 344, 371, 402, 431] },
    { key: "cold-brew", label: "Cold brew", values: [356, 341, 298, 262, 231, 214, 190, 176] },
    { key: "mocha", label: "Mocha", values: [240, 251, 233, 247, 262, 258, 270, 264] },
    { key: "matcha", label: "Matcha latte", values: [205, 197, 221, 236, 228, 249, 239, 255] },
    { key: "filter", label: "Filter", values: [262, 230, 214, 198, 207, 189, 201, 185] },
  ],
  station: [
    { key: "flat-white", label: "Flat white", values: [520, 534, 511, 529, 545, 538, 551, 560] },
    { key: "chai", label: "Spiced chai", values: [140, 166, 189, 230, 251, 290, 312, 341] },
    { key: "cold-brew", label: "Cold brew", values: [301, 288, 260, 241, 220, 203, 188, 170] },
    { key: "mocha", label: "Mocha", values: [198, 205, 214, 209, 226, 219, 230, 236] },
    { key: "matcha", label: "Matcha latte", values: [151, 149, 172, 168, 181, 193, 188, 202] },
    { key: "filter", label: "Filter", values: [410, 402, 388, 371, 366, 342, 330, 318] },
  ],
};
const cups = (v: number) => `${v} cups`;

export default function BumpChartExample() {
  const [store, setStore] = useState("riverside");
  return (
    <>
      <BumpChart periods={WEEKS} series={STORES[store]!} label="Best-selling drinks by week" format={cups} highlightKey="chai" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Store">
            <SegmentedControl
              aria-label="Store"
              size="sm"
              value={store}
              onValueChange={setStore}
              options={[
                { value: "riverside", label: "Riverside" },
                { value: "station", label: "Station" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
