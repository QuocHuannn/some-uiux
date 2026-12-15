"use client";

import { useMemo, useState } from "react";
import { Streamgraph, type StreamOffset } from "@/components/ui/some-uiux/streamgraph/streamgraph";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { TOPICS, weeksOf } from "./data";

export const title = "Streamgraph";

const RANGES = [
  { value: "12", label: "12 weeks" },
  { value: "26", label: "26 weeks" },
  { value: "52", label: "52 weeks" },
];
const OFFSETS = [
  { value: "wiggle", label: "Wiggle" },
  { value: "silhouette", label: "Silhouette" },
  { value: "zero", label: "Zero" },
];

export default function StreamgraphExample() {
  const [range, setRange] = useState("26");
  const [offset, setOffset] = useState<StreamOffset>("wiggle");
  const data = useMemo(() => weeksOf(Number(range)), [range]);
  return (
    <>
      <Streamgraph data={data} series={TOPICS} label="Support tickets by topic" unit="tickets" categoryLabel="Week" offset={offset} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Range">
            <SegmentedControl aria-label="Range" size="sm" value={range} onValueChange={setRange} options={RANGES} />
          </PanelRow>
          <PanelRow label="Offset">
            <SegmentedControl aria-label="Offset" size="sm" value={offset} onValueChange={(v) => setOffset(v as StreamOffset)} options={OFFSETS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
