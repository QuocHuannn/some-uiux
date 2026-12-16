"use client";

import { useState } from "react";
import { RaceBarChart } from "@/components/ui/some-uiux/race-bar-chart/race-bar-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { FRAMES, GROUPS, ITEMS, runs } from "./demo-data";

export const title = "Race Bar Chart";

export default function RaceBarChartExample() {
  const [bars, setBars] = useState("8");
  const [speed, setSpeed] = useState("1400");
  return (
    <>
      <div className="w-full max-w-[640px]">
        <Card>
          <CardHeader>
            <CardTitle>Agent runs by template</CardTitle>
            <CardDescription>Runs so far this year, 2026. Invoice matcher is ours.</CardDescription>
          </CardHeader>
          <CardContent>
            <RaceBarChart label="Agent runs by template, year to date 2026" items={ITEMS} frames={FRAMES} groups={GROUPS} formatValue={runs} highlight="invoice" bars={Number(bars)} frameDuration={Number(speed)} totalLabel="Total runs" />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Bars">
            <SegmentedControl aria-label="Bars" size="sm" value={bars} onValueChange={setBars} options={[{ value: "5", label: "5" }, { value: "8", label: "8" }, { value: "12", label: "12" }]} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={[{ value: "2400", label: "Slow" }, { value: "1400", label: "Normal" }, { value: "700", label: "Fast" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
