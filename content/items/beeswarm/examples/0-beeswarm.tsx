"use client";

import { useState } from "react";
import { Beeswarm, type BeeswarmDatum } from "@/components/ui/some-uiux/beeswarm/beeswarm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { METRICS, ROW_ORDER, RUNS, TIERS } from "./demo-data";

export const title = "Beeswarm";

const summarize = (items: BeeswarmDatum[], brushed: boolean) => {
  const cost = items.reduce((a, d) => a + (d.values.cost ?? 0), 0);
  const slow = items.filter((d) => (d.values.latency ?? 0) > 30).length;
  return `${items.length} ${brushed ? "selected " : ""}${items.length === 1 ? "run" : "runs"}, $${cost.toFixed(2)} in model cost, ${slow} over 30s`;
};

export default function BeeswarmExample() {
  const [metric, setMetric] = useState("latency");
  const [rows, setRows] = useState("none");
  return (
    <>
      <div className="w-full max-w-[680px]">
        <Card>
          <CardHeader>
            <CardTitle>Agent runs, last 24 hours</CardTitle>
            <CardDescription>Every run as a dot. Drag across the plot to select a range.</CardDescription>
          </CardHeader>
          <CardContent>
            <Beeswarm data={RUNS} metrics={METRICS} metric={metric} categories={TIERS} groupBy={rows === "none" ? null : rows} groupOrder={ROW_ORDER} label="Agent runs in the last 24 hours" summarize={summarize} />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Metric">
            <SegmentedControl aria-label="Metric" size="sm" value={metric} onValueChange={setMetric} options={METRICS.map((m) => ({ value: m.key, label: m.label }))} />
          </PanelRow>
          <PanelRow label="Rows">
            <SegmentedControl aria-label="Rows" size="sm" value={rows} onValueChange={setRows} options={[{ value: "none", label: "All" }, { value: "task", label: "Task" }, { value: "region", label: "Region" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
