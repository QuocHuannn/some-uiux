"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ComparisonTable, type ComparisonColumn, type ComparisonSection } from "@/components/ui/some-uiux/blocks/marketing/comparison-table";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Comparison table";

/** Generic categories on purpose: never name a real competitor in demo data. */
const COLUMNS: ComparisonColumn[] = [
  { id: "desk", name: "Agent desk", caption: "$19 per seat", highlight: true },
  { id: "suite", name: "Legacy suite", caption: "$45 per seat" },
  { id: "scripts", name: "In-house scripts", caption: "Engineer time" },
  { id: "chat", name: "Chat assistant", caption: "$20 per seat" },
];

const SECTIONS: ComparisonSection[] = [
  {
    id: "build",
    title: "Building agents",
    rows: [
      { id: "builder", feature: "Visual builder", values: { desk: true, suite: true, scripts: false, chat: false } },
      { id: "models", feature: "Models to choose from", values: { desk: "40+", suite: "3", scripts: "Any", chat: "1" } },
      { id: "tools", feature: "Tool calls", hint: "Agents read and write in the apps you already use", values: { desk: true, suite: { value: "partial", note: "Five built-in tools" }, scripts: true, chat: { value: "partial", note: "Browsing only" } } },
      { id: "memory", feature: "Long-term memory", values: { desk: true, suite: false, scripts: { value: "partial", note: "If you build it" }, chat: true } },
    ],
  },
  {
    id: "run",
    title: "Running them",
    rows: [
      { id: "schedule", feature: "Schedules and triggers", values: { desk: true, suite: true, scripts: true, chat: false } },
      { id: "approvals", feature: "Approval before an agent acts", values: { desk: true, suite: { value: "partial", note: "Email only" }, scripts: false, chat: false } },
      { id: "replay", feature: "Replay a run from any step", values: { desk: true, suite: false, scripts: false, chat: false } },
      { id: "retries", feature: "Retries and fallbacks", values: { desk: true, suite: true, scripts: true, chat: false } },
    ],
  },
  {
    id: "trust",
    title: "Security",
    rows: [
      { id: "sso", feature: "Single sign-on", values: { desk: true, suite: true, scripts: { value: "partial", note: "Your own setup" }, chat: { value: "partial", note: "Top plan" } } },
      { id: "audit", feature: "Audit log", values: { desk: true, suite: true, scripts: false, chat: false } },
      { id: "training", feature: "Your data never trains models", values: { desk: true, suite: true, scripts: true, chat: true } },
    ],
  },
];

const HEIGHTS = [
  { value: "page", label: "Page" },
  { value: "capped", label: "Capped" },
];
const SIZES = [
  { value: "four", label: "Four" },
  { value: "two", label: "Two" },
];

export default function ComparisonTableExample() {
  const [height, setHeight] = useState("capped");
  const [size, setSize] = useState("four");
  return (
    <>
      <ComparisonTable
        title="How Agent desk compares"
        description="Everything a team needs to put agents to work, without stitching tools together or paying for a whole suite."
        columns={size === "two" ? COLUMNS.slice(0, 2) : COLUMNS}
        sections={SECTIONS}
        maxHeight={height === "capped" ? "min(640px, 80vh)" : undefined}
        cta={{ label: "Start free trial", doneLabel: "Trial started" }}
        footnote="Compared with each product's public pricing and docs on 1 December 2026."
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Height">
            <SegmentedControl aria-label="Height" size="sm" value={height} onValueChange={setHeight} options={HEIGHTS} />
          </PanelRow>
          <PanelRow label="Columns">
            <SegmentedControl aria-label="Columns" size="sm" value={size} onValueChange={setSize} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
