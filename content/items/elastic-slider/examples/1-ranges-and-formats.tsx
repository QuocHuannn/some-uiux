"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ElasticSlider } from "@/components/ui/some-uiux/elastic-slider/elastic-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Ranges and formats";

const long = (v: number) => `${v.toLocaleString("en-US")} tokens per minute`;
const short = (v: number) => (v >= 1000 ? `${Number((v / 1000).toFixed(1))}k` : String(v));

export default function ElasticSliderRanges() {
  const [temperature, setTemperature] = useState(0.7);
  const [saved, setSaved] = useState(0.7);
  const [format, setFormat] = useState("long");

  return (
    <>
      <div className="mx-auto grid w-full max-w-[420px] gap-8 px-5 py-10">
        <div className="grid gap-2">
          <ElasticSlider label="Temperature" value={temperature} onValueChange={setTemperature} onValueCommit={setSaved} min={0} max={2} step={0.01} largeStep={0.1} marks={[1]} />
          <div className="flex items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
            <span>
              Saved <span className="font-medium text-foreground tabular-nums">{saved.toFixed(2)}</span>
            </span>
            <Button variant="secondary" size="sm" onClick={() => setTemperature(0.7)} disabled={temperature === 0.7}>
              Reset
            </Button>
          </div>
        </div>
        <ElasticSlider label="Rate limit for this key" defaultValue={240000} min={0} max={1000000} step={1000} formatValue={format === "long" ? long : short} />
        <ElasticSlider label="Seats (fixed by your plan)" defaultValue={8} min={8} max={8} formatValue={(v) => `${v} seats`} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Format">
            <SegmentedControl
              aria-label="Format"
              size="sm"
              value={format}
              onValueChange={setFormat}
              options={[
                { value: "long", label: "Long" },
                { value: "short", label: "Short" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
