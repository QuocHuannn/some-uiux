"use client";

import { useEffect, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ActivityStack, type OperationState } from "@/components/ui/some-uiux/activity-stack/activity-stack";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Operation";

const STATES: { value: OperationState; label: string }[] = [
  { value: "queued", label: "Queued" },
  { value: "running", label: "Running" },
  { value: "cancelling", label: "Cancelling" },
  { value: "done", label: "Done" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function OperationExample() {
  const [state, setState] = useState<OperationState>("running");
  const [known, setKnown] = useState("known");
  const [startedAt, setStartedAt] = useState<Date>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setStartedAt(new Date(Date.now() - 76_000)), []);
  return (
    <>
      <div className="flex min-h-[18rem] items-start justify-center py-6">
        <ActivityStack
          defaultExpandedId="import"
          items={[
            {
              id: "import",
              kind: "operation",
              title: "Import customers",
              message: "customers-2026.csv",
              state,
              progress: known === "known" ? { done: 3200, total: 8000 } : null,
              error: "Row 3,204: email is not valid",
              startedAt,
              onCancel: () => setState("cancelling"),
            },
          ]}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(v) => setState(v as OperationState)} options={STATES} />
          </PanelRow>
          <PanelRow label="Progress">
            <SegmentedControl aria-label="Progress" size="sm" value={known} onValueChange={setKnown} options={[{ value: "known", label: "Known" }, { value: "unknown", label: "Unknown" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
