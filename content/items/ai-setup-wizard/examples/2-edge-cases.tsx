"use client";

import { useState } from "react";
import { Database, Globe } from "lucide-react";
import { AiSetupWizard } from "@/components/ui/some-uiux/ai-setup-wizard/ai-setup-wizard";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function AiSetupWizardEdgeCases() {
  const [kind, setKind] = useState("long");
  return (
    <>
      {kind === "long" && (
        <AiSetupWizard
          key="long"
          className="mx-auto"
          autoPlay={false}
          featureName="Regional Operations Knowledge Assistant"
          audience="Answers for 1,240 people across every regional operations team, warehouse and depot"
          sources={[
            { id: "warehouse", name: "Warehouse management database with a very long name", description: "Every pick list, bin and transfer since the migration", total: 2_480_115, noun: "records", mark: <Database /> },
            { id: "site", name: "Public site", description: "Marketing pages", total: 86, noun: "pages", mark: <Globe /> },
          ]}
          models={[
            { id: "a", name: "Lumen 4 Pro with extended context", note: "Longest documents" },
            { id: "b", name: "Kestrel K2" },
            { id: "c", name: "Lumen Swift 2", note: "Lowest cost per answer by a wide margin" },
          ]}
          guardrails={[{ id: "cite", label: "Always link the exact record or page the answer is based on, even for short answers", defaultOn: true }]}
          suggestions={["Which depots ran out of pallets last quarter, and how long did each wait for a transfer?"]}
        />
      )}
      {kind === "bare" && <AiSetupWizard key="bare" className="mx-auto" autoPlay={false} logo={null} audience="" featureName="HR Helper" suggestions={[]} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "long", label: "Long text, two sources" },
                { value: "bare", label: "No logo, audience or suggestions" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
