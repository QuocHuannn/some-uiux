"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { RangeHistogramSlider, type RangeHistogramValue } from "@/components/ui/some-uiux/range-histogram-slider/range-histogram-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Range Histogram Slider";

/** 480 nightly prices, the same on every render: most stays are cheap, a long tail is not. */
function prices() {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: 480 }, () => {
    const normal = Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
    return Math.min(400, Math.max(40, Math.round(Math.exp(4.75 + normal * 0.42))));
  });
}

const usd = (v: number) => `$${v}`;

export default function RangeHistogramSliderExample() {
  const data = useMemo(() => prices(), []);
  const [range, setRange] = useState<RangeHistogramValue>([80, 260]);
  const [bins, setBins] = useState("32");
  const [snap, setSnap] = useState("on");
  const inRange = data.filter((v) => v >= range[0] && v <= range[1]).length;

  return (
    <>
      <div className="mx-auto grid w-full max-w-[440px] gap-4 px-5 py-10">
        <RangeHistogramSlider
          label="Price per night"
          data={data}
          min={40}
          max={400}
          step={5}
          bins={Number(bins)}
          snapToBins={snap === "on"}
          value={range}
          onValueChange={setRange}
          formatValue={usd}
          name="price"
        />
        <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-[13px] text-muted-foreground">
          <span>Stays in this range</span>
          <span dir="auto" className="tabular-nums">
            <span className="font-medium text-foreground">{inRange}</span> of {data.length}
          </span>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Bars">
            <SegmentedControl
              aria-label="Bars"
              size="sm"
              value={bins}
              onValueChange={setBins}
              options={[
                { value: "16", label: "16" },
                { value: "32", label: "32" },
                { value: "48", label: "48" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Snap to bars">
            <SegmentedControl
              aria-label="Snap to bars"
              size="sm"
              value={snap}
              onValueChange={setSnap}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
