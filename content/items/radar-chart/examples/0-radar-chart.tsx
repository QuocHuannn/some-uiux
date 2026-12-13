"use client";

import { useState } from "react";
import { RadarChart, type RadarAxis, type RadarSeries } from "@/components/ui/some-uiux/radar-chart/radar-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Radar Chart";

const AXES: RadarAxis[] = [
  { key: "reasoning", label: "Reasoning" },
  { key: "coding", label: "Coding" },
  { key: "math", label: "Math" },
  { key: "tools", label: "Tool use" },
  { key: "context", label: "Long context recall" },
  { key: "instructions", label: "Instruction following" },
  { key: "safety", label: "Refusal accuracy" },
];

/** Pass rate (%) on the internal eval suite, 1,200 cases per capability. */
const MODELS: RadarSeries[] = [
  { key: "large", label: "Large v4", values: [86.4, 81.2, 77.9, 88.6, 74.1, 90.3, 92.8] },
  { key: "fast", label: "Fast v4", values: [71.8, 69.5, 58.2, 80.4, 61.7, 84.9, 90.1] },
  { key: "open", label: "Open 70B", values: [74.6, 72.8, 66.3, 63.9, 55.2, 79.4, 83.5] },
];
const TARGET: RadarSeries = { key: "target", label: "Launch bar", values: [75, 75, 65, 80, 65, 85, 90], dashed: true };

const pct = (n: number) => `${Number(n.toFixed(1))}%`;

export default function RadarExample() {
  const [models, setModels] = useState("3");
  const [scale, setScale] = useState("full");
  const [bar, setBar] = useState("off");

  const series = models === "0" ? [] : [...MODELS.slice(0, Number(models)), ...(bar === "on" ? [TARGET] : [])];
  return (
    <>
      <div className="w-full max-w-[640px]">
        <Card>
          <CardHeader>
            <CardTitle>Capability profile</CardTitle>
            <CardDescription>Pass rate on the internal eval suite, 1,200 cases per capability</CardDescription>
          </CardHeader>
          <CardContent>
            <RadarChart
              label="Eval pass rate by capability per model"
              axes={AXES}
              series={series}
              format={pct}
              min={scale === "full" ? 0 : 50}
              max={100}
              levels={scale === "full" ? 4 : 5}
              empty="No eval runs yet"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Models">
            <SegmentedControl aria-label="Models" size="sm" value={models} onValueChange={setModels} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "0", label: "Empty" }]} />
          </PanelRow>
          <PanelRow label="Scale">
            <SegmentedControl aria-label="Scale" size="sm" value={scale} onValueChange={setScale} options={[{ value: "full", label: "0 to 100%" }, { value: "zoom", label: "50 to 100%" }]} />
          </PanelRow>
          <PanelRow label="Launch bar">
            <SegmentedControl aria-label="Launch bar" size="sm" value={bar} onValueChange={setBar} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
