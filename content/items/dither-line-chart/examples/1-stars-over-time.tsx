"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DitherLineChart, type DitherPalette } from "@/components/ui/some-uiux/dither-line-chart/dither-line-chart";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Stars over time";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

// One point a day from April 1 to November 30: a slow climb, a launch on September 1, then a steady rise.
const DAYS = (() => {
  const out: { date: string; stars: number }[] = [];
  const start = Date.UTC(2026, 3, 1);
  const launch = Date.UTC(2026, 8, 1);
  for (let t = start, i = 0; t <= Date.UTC(2026, 10, 30); t += 86_400_000, i++) {
    const after = (t - launch) / 86_400_000;
    const stars = after < 0 ? i * 0.45 + (i * i) / 2400 : after < 3 ? 110 + after * 155 : 575 + (after - 3) * 4.3 + Math.max(0, after - 45) * 1.6;
    out.push({ date: new Date(t).toISOString().slice(0, 10), stars: Math.round(stars) });
  }
  return out;
})();
const SERIES = [{ key: "stars", label: "Stars" }];
const day = (v: string) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default function Example() {
  const [palette, setPalette] = useState<DitherPalette>("editorial");
  const [style, setStyle] = useState<"field" | "fade">("field");
  const [drift, setDrift] = useState(false);
  return (
    <>
      <div className="mx-auto w-full max-w-[680px]">
        <DitherLineChart
          data={DAYS}
          x="date"
          series={SERIES}
          palette={palette}
          areaStyle={style}
          field={{ drift }}
          line="smooth"
          smooth
          height={280}
          xTicks="month"
          formatX={day}
          yLabel="Stars"
          xLabel="Date"
          label="Stars of orbit-agents, April to November"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Palette">
            <SegmentedControl
              aria-label="Palette"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as DitherPalette)}
              options={[
                { value: "editorial", label: "Editorial" },
                { value: "cobalt", label: "Cobalt" },
                { value: "auto", label: "Auto" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Area">
            <SegmentedControl aria-label="Area" size="sm" value={style} onValueChange={(v) => setStyle(v as "field" | "fade")} options={[{ value: "field", label: "Field" }, { value: "fade", label: "Fade" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={drift ? <Check /> : undefined} className={drift ? PRESSED : UNPRESSED} aria-pressed={drift} disabled={style !== "field"} onClick={() => setDrift(!drift)}>
            Drift
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
