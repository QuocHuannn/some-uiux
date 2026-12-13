"use client";

import { useState } from "react";
import { CategoryBar } from "@/components/ui/some-uiux/category-bar/category-bar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Category Bar";

const BANDS = ["Critical", "Needs attention", "Healthy"];
const band = (v: number) => (v < 40 ? BANDS[0] : v < 70 ? BANDS[1] : BANDS[2]);

export default function CategoryBarExample() {
  const [score, setScore] = useState("78");
  const [ticks, setTicks] = useState("on");
  const [legend, setLegend] = useState("on");
  const value = Number(score);

  return (
    <>
      <div className="w-full max-w-[460px]">
        <Card>
          <CardHeader>
            <CardTitle>Workspace health</CardTitle>
            <CardDescription>From eval pass rate, error rate and latency</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="flex items-baseline gap-2">
              <span className="text-[30px] leading-none font-semibold tracking-tight tabular-nums">{value}</span>
              <span className="text-[13px] text-muted-foreground">/ 100, {band(value)}</span>
            </p>
            <CategoryBar
              className="mt-5"
              label="Workspace health score bands"
              values={[40, 30, 30]}
              labels={BANDS}
              colors={["var(--chart-5, oklch(0.62 0.19 20))", "var(--chart-4, oklch(0.74 0.15 75))", "var(--chart-3, oklch(0.66 0.14 160))"]}
              marker={{ value, label: "This workspace" }}
              ticks={ticks === "on"}
              legend={legend === "on"}
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Score">
            <SegmentedControl aria-label="Score" size="sm" value={score} onValueChange={setScore} options={["0", "18", "52", "78", "100"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Ticks">
            <SegmentedControl aria-label="Ticks" size="sm" value={ticks} onValueChange={setTicks} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="Legend">
            <SegmentedControl aria-label="Legend" size="sm" value={legend} onValueChange={setLegend} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
