"use client";

import { useState } from "react";
import { SankeyChart, type SankeyLink, type SankeyNode } from "@/components/ui/some-uiux/sankey-chart/sankey-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Sankey Chart";

/** Tokens (millions) from each team, through the model the router picked, to how the request ended. */
const TOKEN_NODES: SankeyNode[] = [
  { id: "support", label: "Support" },
  { id: "research", label: "Research" },
  { id: "sales", label: "Sales" },
  { id: "platform", label: "Platform" },
  { id: "large", label: "Large v4" },
  { id: "fast", label: "Fast v4" },
  { id: "open", label: "Open 70B" },
  { id: "done", label: "Completed" },
  { id: "cached", label: "Served from cache" },
  { id: "retried", label: "Retried" },
  { id: "failed", label: "Failed" },
];
const TOKEN_LINKS: SankeyLink[] = [
  { source: "support", target: "fast", value: 182 },
  { source: "support", target: "large", value: 46 },
  { source: "support", target: "open", value: 24 },
  { source: "research", target: "large", value: 138 },
  { source: "research", target: "open", value: 52 },
  { source: "sales", target: "fast", value: 64 },
  { source: "sales", target: "large", value: 21 },
  { source: "platform", target: "open", value: 38 },
  { source: "platform", target: "fast", value: 17 },
  { source: "large", target: "done", value: 171 },
  { source: "large", target: "cached", value: 18 },
  { source: "large", target: "retried", value: 11 },
  { source: "large", target: "failed", value: 5 },
  { source: "fast", target: "done", value: 176 },
  { source: "fast", target: "cached", value: 74 },
  { source: "fast", target: "retried", value: 9 },
  { source: "fast", target: "failed", value: 4 },
  { source: "open", target: "done", value: 89 },
  { source: "open", target: "retried", value: 16 },
  { source: "open", target: "failed", value: 9 },
];

/** Spend (USD) by model to the cost line it lands on. Two columns. */
const SPEND_NODES: SankeyNode[] = [
  { id: "large", label: "Large v4" },
  { id: "fast", label: "Fast v4" },
  { id: "open", label: "Open 70B" },
  { id: "embed", label: "Embed v3" },
  { id: "input", label: "Input tokens" },
  { id: "output", label: "Output tokens" },
  { id: "cache", label: "Cache reads" },
];
const SPEND_LINKS: SankeyLink[] = [
  { source: "large", target: "input", value: 2140 },
  { source: "large", target: "output", value: 3260 },
  { source: "large", target: "cache", value: 210 },
  { source: "fast", target: "input", value: 690 },
  { source: "fast", target: "output", value: 820 },
  { source: "fast", target: "cache", value: 160 },
  { source: "open", target: "input", value: 410 },
  { source: "open", target: "output", value: 380 },
  { source: "embed", target: "input", value: 240 },
];

const tokens = (n: number) => `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n)}M`;
const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export default function SankeyExample() {
  const [set, setSet] = useState("tokens");
  const [color, setColor] = useState<"source" | "target">("source");

  const spend = set === "spend";
  return (
    <>
      <div className="w-full max-w-[820px]">
        <Card>
          <CardHeader>
            <CardTitle>{spend ? "Spend by model and cost line" : "Where the tokens went"}</CardTitle>
            <CardDescription>{spend ? "November, USD" : "Last 30 days, millions of tokens, by team, model and outcome"}</CardDescription>
          </CardHeader>
          <CardContent>
            <SankeyChart
              key={set}
              label={spend ? "Spend in November by model and cost line" : "Tokens in the last 30 days by team, model and outcome"}
              nodes={set === "empty" ? [] : spend ? SPEND_NODES : TOKEN_NODES}
              links={set === "empty" ? [] : spend ? SPEND_LINKS : TOKEN_LINKS}
              columns={spend ? ["Model", "Cost line"] : ["Team", "Model", "Outcome"]}
              format={spend ? usd : tokens}
              linkColor={color}
              height={spend ? 260 : 320}
              empty="No usage in this period"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={set}
              onValueChange={setSet}
              options={[
                { value: "tokens", label: "Tokens" },
                { value: "spend", label: "Spend" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Ribbons">
            <SegmentedControl
              aria-label="Ribbon colour"
              size="sm"
              value={color}
              onValueChange={(v) => setColor(v as "source" | "target")}
              options={[
                { value: "source", label: "By source" },
                { value: "target", label: "By target" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
