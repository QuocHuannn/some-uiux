"use client";

import { useState } from "react";
import { CallInsights } from "@/components/ui/some-uiux/call-insights/call-insights";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function CallInsightsEdgeCases() {
  const [kind, setKind] = useState("long");
  return (
    <>
      {kind === "long" && (
        <CallInsights
          key="long"
          className="mx-auto"
          autoPlay={false}
          call={{ title: "Quarterly business review and renewal planning for the northern distribution network", company: "The Northern Distribution Cooperative of Independent Grocers", platform: "Conference room", date: "Apr 18, 2027", duration: 4380 }}
          speakers={[
            { id: "a", name: "Maximilian Oyelaran-Featherstone", title: "Senior enterprise account executive", side: "ours", talkTime: 61 },
            { id: "b", name: "Sun Li", title: "Director of procurement and vendor strategy", side: "theirs", talkTime: 39 },
          ]}
          moments={[
            { id: "x1", kind: "pricing", at: 30, speaker: "b", quote: "This quote is deliberately long, well past the twenty words a quote should have, to check that the well clamps it to two lines without growing.", length: 12 },
            { id: "x2", kind: "objection", at: 4340, speaker: "b", quote: "Right at the end of the call.", length: 4 },
          ]}
          nextSteps={[{ id: "n1", text: "Send the revised renewal terms with the regional volume discounts broken out by quarter", owner: "a", due: "Apr 22" }]}
        />
      )}
      {kind === "empty" && <CallInsights key="empty" className="mx-auto" moments={[]} summary="" nextSteps={[]} risk="low" />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "long", label: "Long text, two speakers" },
                { value: "empty", label: "Nothing flagged yet" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
