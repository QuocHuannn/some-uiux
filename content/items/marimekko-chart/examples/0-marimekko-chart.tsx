"use client";

import { useState } from "react";
import { MarimekkoChart, type MarimekkoColumn } from "@/components/ui/some-uiux/marimekko-chart/marimekko-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Marimekko Chart";

const FORMATS = [
  { key: "paperback", label: "Paperback" },
  { key: "hardback", label: "Hardback" },
  { key: "ebook", label: "E-book" },
  { key: "audio", label: "Audio" },
];
const YEARS: Record<string, MarimekkoColumn[]> = {
  last: [
    { key: "fiction", label: "Fiction", values: [4200, 1900, 1600, 900] },
    { key: "crime", label: "Crime", values: [2600, 700, 1500, 800] },
    { key: "kids", label: "Children's", values: [2300, 1400, 200, 300] },
    { key: "nonfiction", label: "Non-fiction", values: [1500, 1700, 500, 1100] },
    { key: "poetry", label: "Poetry", values: [380, 210, 60, 40] },
  ],
  this: [
    { key: "fiction", label: "Fiction", values: [3900, 1700, 1900, 1400] },
    { key: "crime", label: "Crime", values: [2400, 600, 1800, 1200] },
    { key: "kids", label: "Children's", values: [2500, 1500, 300, 500] },
    { key: "nonfiction", label: "Non-fiction", values: [1300, 1500, 600, 1700] },
    { key: "poetry", label: "Poetry", values: [420, 260, 80, 60] },
  ],
};
const copies = (v: number) => `${v.toLocaleString("en-US")} copies`;

export default function MarimekkoChartExample() {
  const [year, setYear] = useState("this");
  return (
    <>
      <MarimekkoChart categories={FORMATS} data={YEARS[year]!} label="Books sold by genre and format" format={copies} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Year">
            <SegmentedControl
              aria-label="Year"
              size="sm"
              value={year}
              onValueChange={setYear}
              options={[
                { value: "last", label: "Last year" },
                { value: "this", label: "This year" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
