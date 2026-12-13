"use client";

import { useState } from "react";
import { FeatureGrid, type Feature } from "@/components/ui/some-uiux/blocks/marketing/feature-grid";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Feature Grid";
export const flush = true;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const FEATURES: Feature[] = [
  { title: "Receipt matching", text: "Each card charge is paired with its receipt by amount, date and merchant.", icon: <Icon d="M4 2.5h8v11l-2-1.25-2 1.25-2-1.25-2 1.25zM6.5 6h3M6.5 8.5h3" /> },
  { title: "Policy checks", text: "Set limits per category and team. Anything over is flagged before approval.", icon: <Icon d="M8 2 13 4v4c0 3-2.2 5.2-5 6-2.8-.8-5-3-5-6V4z" /> },
  { title: "Approvals in chat", text: "Managers approve or ask a question from the message, not a new tab.", icon: <Icon d="M3 8.5 6.5 12 13 4.5" /> },
  { title: "Nightly exports", text: "Coded expenses go to Ledgerly, Northbook or Tallybook every night.", icon: <Icon d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" /> },
  { title: "Per diems", text: "Daily allowances by country, prorated for the first and last day.", icon: <Icon d="M2.5 5.5h11v8h-11zM5 3v2.5M11 3v2.5M2.5 8.5h11" /> },
  { title: "Audit trail", text: "Every edit, approval and export is logged with who and when.", icon: <Icon d="M8 4.5V8l2.5 1.5M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z" /> },
];

export default function FeatureGridExample() {
  const [columns, setColumns] = useState<3 | 4>(3);
  const [marker, setMarker] = useState<"icon" | "number">("icon");
  return (
    <>
      <FeatureGrid spacing="tight" eyebrow="Features" title="What Northwind does at month end" features={FEATURES} columns={columns} marker={marker} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Columns">
            <SegmentedControl
              aria-label="Columns"
              size="sm"
              value={String(columns)}
              onValueChange={(v) => setColumns(Number(v) as 3 | 4)}
              options={[
                { value: "3", label: "3 columns" },
                { value: "4", label: "4 columns" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Marker">
            <SegmentedControl
              aria-label="Marker"
              size="sm"
              value={marker}
              onValueChange={(v) => setMarker(v as "icon" | "number")}
              options={[
                { value: "icon", label: "Icons" },
                { value: "number", label: "Numbers" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
