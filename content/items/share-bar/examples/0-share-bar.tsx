"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ShareBar, type ShareBarItem } from "@/components/ui/some-uiux/share-bar/share-bar";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Share Bar";

type Data = "cost" | "tokens";

const DATA: Record<Data, { title: string; caption: string; items: ShareBarItem[]; format: (n: number) => string }> = {
  cost: {
    title: "Run #482",
    caption: "Total cost",
    items: [
      { key: "coder", label: "Coder", value: 6.9 },
      { key: "researcher", label: "Researcher", value: 4.12 },
      { key: "planner", label: "Planner", value: 1.84 },
      { key: "reviewer", label: "Reviewer", value: 0.97 },
      { key: "writer", label: "Writer", value: 0.41 },
    ],
    format: (n) => `$${n.toFixed(2)}`,
  },
  tokens: {
    title: "Tokens this month",
    caption: "Total tokens",
    items: [
      { key: "atlas-5", label: "Atlas 5", value: 4_180_000 },
      { key: "atlas-max-5", label: "Atlas Max 5", value: 2_410_000 },
      { key: "atlas-mini-5", label: "Atlas Mini 5", value: 1_760_000 },
      { key: "embeddings", label: "Embeddings", value: 640_000 },
      { key: "other", label: "Other", value: 230_000 },
    ],
    format: (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : `${Math.round(n / 1e3)}K`),
  },
};

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function ShareBarExample() {
  const [data, setData] = useState<Data>("cost");
  const [expanded, setExpanded] = useState(false);
  const d = DATA[data];
  return (
    <>
      <div className="mx-auto w-full max-w-xl py-2 [--chart-1:oklch(0.585_0.2_277)] [--chart-3:oklch(0.66_0.14_160)] [--chart-4:oklch(0.74_0.15_75)] [--chart-5:oklch(0.62_0.19_20)]">
        <ShareBar title={d.title} caption={d.caption} items={d.items} format={d.format} expanded={expanded} onExpandedChange={setExpanded} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={data} onValueChange={(v) => setData(v as Data)} options={[{ value: "cost", label: "Cost by agent" }, { value: "tokens", label: "Tokens by model" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={expanded ? <Check /> : undefined} className={expanded ? PRESSED : UNPRESSED} aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>
            Breakdown
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
