"use client";

import { useState } from "react";
import { ChoroplethExplorer, type ChoroplethMap } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-explorer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { METRICS } from "./demo-data";

export const title = "Edge cases";

/** Your own shapes: three sales territories of an invented campus, drawn in a 600 x 360 box, one with no data at all and one with long names inside. */
const CAMPUS: ChoroplethMap = {
  id: "campus",
  name: "North campus",
  regionNoun: "territories",
  subregionNoun: "buildings",
  viewBox: [600, 360],
  regions: [
    {
      id: "west",
      name: "West territory with a long name for the list",
      d: "M20 20H260V200L180 340H20Z",
      children: {
        origin: [20, 20, 1],
        shapes: [
          { id: "w1", name: "Library and the long-named research annex", d: "M0 0H240V90H0Z" },
          { id: "w2", name: "Workshop", d: "M0 90H240V180L200 250H0Z" },
          { id: "w3", name: "Gatehouse", d: "M0 250H200L160 320H0Z" },
        ],
      },
    },
    { id: "middle", name: "Middle", d: "M260 20H420V340H180L260 200Z" },
    { id: "east", name: "East", d: "M420 20H580V340H420Z" },
  ],
  data: {
    west: { revenue: 420000, growth: -3.5, penetration: 12.5 },
    middle: { revenue: 180000, growth: 0, penetration: null },
    east: { revenue: null, growth: null, penetration: null },
    w1: { revenue: 260000, growth: 4.1, penetration: 18 },
    w2: { revenue: 110000, growth: -9.8, penetration: 7.5 },
    w3: { revenue: 50000, growth: -14.2, penetration: null },
  },
};
const EMPTY: ChoroplethMap = { ...CAMPUS, id: "empty", regions: [], data: {} };

export default function ChoroplethEdgeCases() {
  const [data, setData] = useState("campus");
  return (
    <>
      <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6">
        <ChoroplethExplorer key={data} title="Campus sales" maps={[data === "campus" ? CAMPUS : EMPTY]} metrics={METRICS} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={setData}
              options={[
                { value: "campus", label: "Own shapes" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
