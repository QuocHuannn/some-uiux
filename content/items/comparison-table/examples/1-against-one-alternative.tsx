"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ComparisonTable, type ComparisonSection } from "@/components/ui/some-uiux/blocks/marketing/comparison-table";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Against one alternative";

const SECTIONS: ComparisonSection[] = [
  {
    id: "plans",
    title: "Plans",
    rows: [
      { id: "free", feature: "Free plan", values: { ours: true, theirs: false } },
      { id: "billing", feature: "Billed by", values: { ours: "Usage, per run", theirs: "Seat, per month" } },
      { id: "minimum", feature: "Minimum contract", values: { ours: "None", theirs: "12 months" } },
    ],
  },
  {
    id: "data",
    title: "Your data",
    defaultOpen: false,
    rows: [
      { id: "export", feature: "Export every run as JSON", values: { ours: true, theirs: { value: "partial", note: "Last 30 days" } } },
      { id: "residency", feature: "Choose where your data is stored", values: { ours: true, theirs: false } },
      { id: "retention", feature: "Retention you set per workspace", values: { ours: true, theirs: true } },
    ],
  },
  {
    id: "support",
    title: "Support",
    defaultOpen: false,
    rows: [
      { id: "migration", feature: "Free migration of your existing agents and their run history", values: { ours: true, theirs: false } },
      { id: "response", feature: "First reply", values: { ours: "Under 4 hours", theirs: "2 business days" } },
    ],
  },
];

const DIFF_OPTIONS = [
  { value: "all", label: "All rows" },
  { value: "diff", label: "Differences" },
];
const LEGEND_OPTIONS = [
  { value: "show", label: "Show" },
  { value: "hide", label: "Hide" },
];

export default function AgainstOneAlternativeExample() {
  const [rows, setRows] = useState("all");
  const [legend, setLegend] = useState("show");
  return (
    <>
      <div className="mx-auto w-full max-w-2xl">
        <ComparisonTable
          title="Switching from your current tool"
          description="The parts that matter when you move a team, side by side. Open a section for the details."
          columns={[
            { id: "ours", name: "Agent desk", caption: "From $0", highlight: true },
            { id: "theirs", name: "Your current tool", caption: "From $45 per seat" },
          ]}
          sections={SECTIONS}
          differencesOnly={rows === "diff"}
          onDifferencesOnlyChange={(on) => setRows(on ? "diff" : "all")}
          legend={legend === "show"}
          cta={{ label: "Book a migration call", doneLabel: "Request sent" }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rows">
            <SegmentedControl aria-label="Rows" size="sm" value={rows} onValueChange={setRows} options={DIFF_OPTIONS} />
          </PanelRow>
          <PanelRow label="Legend">
            <SegmentedControl aria-label="Legend" size="sm" value={legend} onValueChange={setLegend} options={LEGEND_OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
