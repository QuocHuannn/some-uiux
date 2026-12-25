"use client";

import { useState } from "react";
import { AiSearchBar, type AiSearchResult } from "@/components/ui/some-uiux/ai-search-bar/ai-search-bar";
import { searchSamples, SAMPLE_RESULTS, streamDemoAnswer } from "@/components/ui/some-uiux/ai-search-bar/ai-search-bar-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const EXTRA: AiSearchResult[] = [
  { id: "long-1", group: "help", title: "A help article with a remarkably long title about customs paperwork that has to truncate", description: "A section name that is also far too long for the row", meta: "Guide" },
  { id: "loose-1", group: "billing", title: "Customs invoice template", description: "From a group the card does not know", meta: "File" },
  ...Array.from({ length: 6 }, (_, i) => ({ id: `ship-x${i}`, group: "shipments", title: `Order #49${i}10`, description: `Customs review, lane ${i + 1}`, meta: `${i + 1} days` })),
];
const ALL = [...SAMPLE_RESULTS, ...EXTRA];

export default function AiSearchBarEdgeCases() {
  const [kind, setKind] = useState("long");
  return (
    <>
      {kind === "long" && <AiSearchBar key="long" className="mx-auto" search={(q) => searchSamples(q, ALL, 12)} answer={streamDemoAnswer} model={{ name: "Lumen 4 Pro" }} recent={["customs"]} placeholder="Try “customs” for long rows, many results and an unknown group" />}
      {kind === "empty" && <AiSearchBar key="empty" className="mx-auto" search={(q) => searchSamples(q)} answer={streamDemoAnswer} model={{ name: "Lumen 4 Pro" }} recent={[]} suggestions={[]} placeholder="No recent searches or suggestions" />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "long", label: "Long text, many results" },
                { value: "empty", label: "Nothing to suggest" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
