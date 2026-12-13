"use client";

import { useState } from "react";
import { PermissionGrant, type GrantRisk, type GrantStatus } from "@/components/ui/some-uiux/permission-grant/permission-grant";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Permission Grant";

const CASES: Record<GrantRisk, { capability: string; requester: string; reason: string; resource: string; reach: string[] }> = {
  low: {
    capability: "Read your calendar",
    requester: "Scheduler",
    reason: "To find a 30-minute slot next week that works for all four people.",
    resource: "calendar · work",
    reach: ["See the times and titles of your events", "See who else is invited"],
  },
  medium: {
    capability: "Send email as you",
    requester: "Outreach agent",
    reason: "To send the three follow-ups you approved in the draft review.",
    resource: "mail · sales@team.example",
    reach: ["Send messages from your address", "Read replies in the threads it starts", "It cannot delete or archive mail"],
  },
  high: {
    capability: "Run commands on the production database",
    requester: "Ops agent",
    reason: "To add the missing index the slow-query report points at.",
    resource: "db://orders-primary",
    reach: ["Create and drop indexes", "Read every table", "Lock tables while an index builds"],
  },
};

export default function Example() {
  const [risk, setRisk] = useState<GrantRisk>("low");
  const [status, setStatus] = useState<GrantStatus>("pending");
  const c = CASES[risk];
  return (
    <>
      <div className="mx-auto w-full max-w-md px-1 py-8 sm:px-0">
        <PermissionGrant {...c} risk={risk} status={status} onDecide={setStatus} onRevoke={() => setStatus("pending")} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Risk">
            <SegmentedControl
              size="sm"
              aria-label="Risk"
              value={risk}
              onValueChange={(v) => {
                setRisk(v as GrantRisk);
                setStatus("pending");
              }}
              options={[
                { value: "low", label: "Low" },
                { value: "medium", label: "Medium" },
                { value: "high", label: "High" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
