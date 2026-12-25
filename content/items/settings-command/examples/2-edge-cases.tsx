"use client";

import { useState } from "react";
import { SettingsCommand, SAMPLE_VALUES } from "@/components/ui/some-uiux/settings-command/settings-command";
import { SAMPLE_FIELDS, SAMPLE_GROUPS } from "@/components/ui/some-uiux/settings-command/settings-command-data";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function SettingsCommandEdgeCases() {
  const [kind, setKind] = useState("narrow");
  return (
    <>
      {kind === "narrow" && <SettingsCommand key="narrow" className="mx-auto h-[560px] max-w-[380px]" />}
      {kind === "invalid" && (
        <SettingsCommand
          key="invalid"
          className="mx-auto max-w-[880px]"
          heading="Settings with values that cannot be saved yet"
          groups={SAMPLE_GROUPS}
          fields={SAMPLE_FIELDS}
          saved={{ ...SAMPLE_VALUES, "company-name": "", "booking-page": "Copper Kettle!", "reply-to": "office" }}
          pinned={[]}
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
                { value: "narrow", label: "Narrow card" },
                { value: "invalid", label: "Saved values that fail" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
