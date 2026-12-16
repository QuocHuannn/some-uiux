"use client";

import { useState } from "react";
import { SpendAlert } from "@/components/ui/some-uiux/spend-alert/spend-alert";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function SpendAlertEdgeCases() {
  const [kind, setKind] = useState("over");
  return (
    <>
      {kind === "over" && (
        <SpendAlert
          key="over"
          className="mx-auto"
          title="A deliberately long card title that has to truncate on a phone"
          project="Regional Cooperative of Independent Print Workshops"
          meter="Large-format plotter time"
          spent={3240}
          period={{ month: "September", day: 27, length: 30, renews: "1 October" }}
          initial={{ budget: 3000, threshold: 90, channels: { email: false, chat: false, pager: true } }}
        />
      )}
      {kind === "calm" && (
        <SpendAlert
          key="calm"
          className="mx-auto"
          spent={120}
          period={{ month: "February", day: 3, length: 28, renews: "1 March" }}
          initial={{ budget: 4000, threshold: 100, channels: { email: false, chat: false, pager: false } }}
        />
      )}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "over", label: "Over budget, pager only" },
                { value: "calm", label: "Early month, nothing on" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
