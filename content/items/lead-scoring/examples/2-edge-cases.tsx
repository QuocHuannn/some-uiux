"use client";

import { useState } from "react";
import { LeadScoring, type Lead } from "@/components/ui/some-uiux/lead-scoring/lead-scoring";
import { SAMPLE_DESTINATIONS } from "@/components/ui/some-uiux/lead-scoring/lead-scoring-data";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const ODD: Lead[] = [
  { id: "long", name: "Alexandria Montgomery-Okonkwo", title: "Senior director of revenue operations and enablement", company: "International Federation of Regional Freight Cooperatives", arrived: "just now", reason: "A deliberately long reason that runs well past one line to check that the row truncates it cleanly instead of wrapping", score: 88, sentTo: ["pipeline"] },
  { id: "bare", name: "Sam Ito", title: "Analyst", company: "Ito & Co", arrived: "8m ago", reason: "No signals or breakdown yet, only a score", score: 41 },
  { id: "busy", name: "Rae Lindqvist", title: "CTO", company: "Lumenwork", arrived: "20m ago", reason: "Waiting on enrichment", pending: true, score: 0 },
  { id: "cold", name: "Noor Haddad", title: "Student", company: "Personal", arrived: "2d ago", reason: "Downloaded a template, no company domain", score: 9 },
];

export default function LeadScoringEdgeCases() {
  const [kind, setKind] = useState("odd");
  return (
    <>
      {kind === "odd" && <LeadScoring key="odd" className="mx-auto" leads={ODD} destinations={SAMPLE_DESTINATIONS} model={{ name: "Lumen 4 Pro" }} autoPlay={false} defaultExpandedId="long" />}
      {kind === "empty" && <LeadScoring key="empty" className="mx-auto" leads={[]} model={{ name: "Lumen 4 Pro" }} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "odd", label: "Long, bare, scoring and cold leads" },
                { value: "empty", label: "No leads" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
