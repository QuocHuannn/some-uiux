"use client";

import { useState } from "react";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Chart";

const PASSED = [700, 695, 729, 783, 463, 517, 576, 532, 626, 655, 729, 685, 680, 507];
const RETRIED = [103, 103, 113, 123, 79, 64, 79, 64, 88, 128, 108, 98, 98, 59];
const FAILED = [39, 34, 40, 49, 20, 10, 20, 10, 25, 49, 40, 35, 35, 5];
const data = PASSED.map((passed, i) => ({ day: `Nov ${i + 1}`, Passed: passed, Retried: RETRIED[i]!, Failed: FAILED[i]! }));
const series = [
  { key: "Passed", label: "Passed" },
  { key: "Retried", label: "Retried" },
  { key: "Failed", label: "Failed", color: "var(--chart-5)" },
];
type Kind = "line" | "area" | "bar";
const TYPE_OPTIONS = [
  { value: "line", label: "Line" },
  { value: "area", label: "Area" },
  { value: "bar", label: "Bar" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function ChartExample() {
  const [type, setType] = useState<Kind>("bar");
  const [stacked, setStacked] = useState(true);
  const [legend, setLegend] = useState(true);
  return (
    <div className="grid gap-3">
      <div className="p-4">
        <Chart type={type} data={data} x="day" series={series} label="Runs by outcome" stacked={stacked} legend={legend} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Type">
            <SegmentedControl aria-label="Type" size="sm" value={type} onValueChange={(v) => setType(v as Kind)} options={TYPE_OPTIONS} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={stacked} icon={stacked ? <Check /> : undefined} className={stacked ? PRESSED : UNPRESSED} onClick={() => setStacked((v) => !v)}>
            Stacked
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={legend} icon={legend ? <Check /> : undefined} className={legend ? PRESSED : UNPRESSED} onClick={() => setLegend((v) => !v)}>
            Legend
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
