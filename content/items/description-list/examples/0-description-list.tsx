"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DescriptionList, type DescriptionItem } from "@/components/ui/some-uiux/description-list/description-list";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Description List";

const ITEMS: DescriptionItem[] = [
  {
    label: "Status",
    value: (
      <Badge tone="success" dot size="sm">
        Succeeded
      </Badge>
    ),
  },
  { label: "Agent", value: "support-triage", hint: "Version 12, published by Ivo Brandt" },
  { label: "Model", value: "Model B (128k context)" },
  { label: "Started", value: "12 Dec 2026, 09:41:02 UTC" },
  { label: "Duration", value: "22.4 s" },
  { label: "Tokens", value: "14,388", hint: "11,902 in · 2,486 out" },
  { label: "Cost", value: "$0.041" },
  { label: "Run ID", value: "run_01JF8Q2W6ZK4N7C3TX9H5BDM2A", mono: true, copy: true },
  { label: "Trace ID", value: "4bf92f3577b34da6a3ce929d0e0e4736", mono: true, copy: true },
  { label: "Notes", value: null, wide: true },
];

type Layout = "columns" | "stacked" | "inline";
type Variant = "card" | "divided" | "striped" | "plain";

export default function DescriptionListExample() {
  const [layout, setLayout] = useState<Layout>("columns");
  const [columns, setColumns] = useState("1");
  const [variant, setVariant] = useState<Variant>("card");

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <DescriptionList
        title="Run 4821"
        description="Triage of the support inbox, started by the 09:40 schedule."
        headerAction={
          <Button variant="secondary" size="sm">
            Open trace
          </Button>
        }
        items={ITEMS}
        layout={layout}
        columns={columns === "2" ? 2 : 1}
        variant={variant}
      />

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as Layout)}
              options={[
                { value: "columns", label: "Columns" },
                { value: "stacked", label: "Stacked" },
                { value: "inline", label: "Inline" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Columns">
            <SegmentedControl
              aria-label="Columns"
              size="sm"
              value={columns}
              onValueChange={setColumns}
              options={[
                { value: "1", label: "One" },
                { value: "2", label: "Two" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Style">
            <SegmentedControl
              aria-label="Style"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as Variant)}
              options={[
                { value: "card", label: "Card" },
                { value: "divided", label: "Divided" },
                { value: "striped", label: "Striped" },
                { value: "plain", label: "Plain" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
