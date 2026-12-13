"use client";

import { useState } from "react";
import { WaterfallChart, type WaterfallStep } from "@/components/ui/some-uiux/waterfall-chart/waterfall-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Waterfall Chart";

/** Monthly recurring revenue, October to November (USD). */
const MRR: WaterfallStep[] = [
  { label: "October MRR", value: 184200 },
  { label: "New customers", value: 21400 },
  { label: "Expansion", value: 12850 },
  { label: "Contraction", value: -4300 },
  { label: "Churn", value: -9750 },
  { label: "Subtotal", type: "subtotal" },
  { label: "Annual prepay shift", value: -2100 },
  { label: "November MRR", type: "total" },
];

/** Monthly inference spend, last month to this month (USD). Increases are bad news here. */
const COST: WaterfallStep[] = [
  { label: "October spend", value: 48600 },
  { label: "More agent runs", value: 9200 },
  { label: "Longer contexts", value: 4100 },
  { label: "Prompt caching", value: -6800 },
  { label: "Moved triage to a smaller model", value: -7450 },
  { label: "Batch discount", value: -2300 },
  { label: "November spend", type: "total" },
];

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(n);

export default function WaterfallExample() {
  const [set, setSet] = useState("mrr");
  const [axis, setAxis] = useState<"zero" | "fit">("fit");
  const [layout, setLayout] = useState<"auto" | "vertical" | "horizontal">("auto");

  const cost = set === "cost";
  return (
    <>
      <div className="w-full max-w-[760px]">
        <Card>
          <CardHeader>
            <CardTitle>{cost ? "Inference spend bridge" : "MRR bridge"}</CardTitle>
            <CardDescription>{cost ? "What moved the monthly model bill, October to November" : "October to November, USD"}</CardDescription>
          </CardHeader>
          <CardContent>
            <WaterfallChart
              label={cost ? "Inference spend from October to November" : "Monthly recurring revenue from October to November"}
              steps={set === "empty" ? [] : cost ? COST : MRR}
              format={usd}
              goodWhen={cost ? "down" : "up"}
              baseline={axis}
              orientation={layout}
              runningLabel={cost ? "Spend" : "MRR"}
              empty="No billing data for this period"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={set} onValueChange={setSet} options={[{ value: "mrr", label: "Revenue" }, { value: "cost", label: "Spend" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
          <PanelRow label="Axis">
            <SegmentedControl aria-label="Axis" size="sm" value={axis} onValueChange={(v) => setAxis(v as "zero" | "fit")} options={[{ value: "fit", label: "Fit" }, { value: "zero", label: "From zero" }]} />
          </PanelRow>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as typeof layout)}
              options={[{ value: "auto", label: "Auto" }, { value: "vertical", label: "Columns" }, { value: "horizontal", label: "Rows" }]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
