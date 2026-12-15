"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExpandingSearch, type ExpandingSearchItem } from "@/components/ui/some-uiux/expanding-search/expanding-search";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "In a toolbar";

const FILES: ExpandingSearchItem[] = [
  "onboarding-flow.md",
  "pricing-experiments.csv",
  "q3-retention-report.pdf",
  "support-macros.json",
  "brand-voice-guidelines-for-agent-replies-and-escalations.md",
  "eval-set-refund-requests.jsonl",
  "eval-set-billing-disputes.jsonl",
  "eval-set-password-resets.jsonl",
  "weekly-digest-template.html",
].map((name, i) => ({ id: `f${i}`, title: name, meta: i % 2 ? "Edited yesterday" : "Edited 3 days ago", keywords: [name.split(".").pop() ?? ""] }));

const STATES = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
];

export default function ToolbarExample() {
  const [state, setState] = useState("default");
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <div className="mx-auto grid min-h-[340px] w-full max-w-lg content-start p-5">
        <div role="toolbar" aria-label="Files" className="flex items-center gap-2 rounded-[12px] bg-muted/50 p-1.5 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
          <span className={expanded ? "sr-only" : "min-w-0 flex-none truncate px-1.5 text-[13px] font-medium"}>Knowledge files</span>
          <ExpandingSearch size="sm" label="Search files" items={FILES} expandedWidth={320} maxResults={8} onExpandedChange={setExpanded} disabled={state === "disabled"} emptyHint="File names only; contents are not searched." className="min-w-0 flex-1" />
          <Button variant="secondary">
            Upload
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
