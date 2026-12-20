"use client";

import { useState } from "react";
import { ObservabilityTrace, type TraceSpan } from "@/components/ui/some-uiux/observability-trace/observability-trace";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const LONG: TraceSpan[] = [
  { id: "r", name: "POST /api/v2/organisations/:org/reports/quarterly/regenerate", service: "public-gateway", start: 0, duration: 1460 },
  { id: "a", name: "permissions.evaluate_policy_bundle", service: "authorisation-service", parent: "r", start: 12, duration: 88 },
  { id: "b", name: "reports.collect_every_department_ledger", service: "reporting-pipeline", parent: "r", start: 110, duration: 1300, error: "partial" },
  { id: "c", name: "ledger.fetch", service: "ledger", parent: "b", start: 130, duration: 640 },
  { id: "d", name: "ledger.fetch", service: "ledger", parent: "b", start: 790, duration: 600 },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("held");
  return (
    <>
      {kind === "held" && <ObservabilityTrace className="mx-auto" paused />}
      {kind === "long" && <ObservabilityTrace className="mx-auto" spans={LONG} />}
      {kind === "bare" && <ObservabilityTrace className="mx-auto" controls={false} hideMap speed={2} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "held", label: "Held" },
                { value: "long", label: "Long names" },
                { value: "bare", label: "No controls or map, 2×" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
