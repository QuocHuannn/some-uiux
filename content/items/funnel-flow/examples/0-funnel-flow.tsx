"use client";

import { useState } from "react";
import { FunnelFlow, type FunnelStage } from "@/components/ui/some-uiux/funnel-flow/funnel-flow";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Funnel Flow";

const SIGNUP: FunnelStage[] = [
  { label: "Visited pricing", value: 48210, previous: 41380 },
  { label: "Started signup", value: 12940, previous: 11020 },
  { label: "Verified email", value: 9870, previous: 8610 },
  { label: "Created first agent", value: 4120, previous: 4290 },
  { label: "Ran an agent 3 times", value: 2380, previous: 2210 },
  { label: "Upgraded to Team", value: 512, previous: 431 },
];

const ACTIVATION: FunnelStage[] = [
  { label: "Workspace created", value: 3240 },
  { label: "Connected a data source", value: 2160 },
  { label: "Invited a teammate", value: 1290 },
  { label: "Scheduled an automation that runs every weekday at 9:00 in the workspace time zone", value: 820 },
  { label: "Weekly active after 30 days", value: 604 },
];

export default function FunnelExample() {
  const [set, setSet] = useState("signup");
  const [align, setAlign] = useState<"center" | "start">("center");
  const [compare, setCompare] = useState("on");

  const data = set === "empty" ? [] : set === "signup" ? (compare === "on" ? SIGNUP : SIGNUP.map((s) => ({ label: s.label, value: s.value }))) : ACTIVATION;
  return (
    <>
      <div className="w-full max-w-[720px]">
        <Card>
          <CardHeader>
            <CardTitle>{set === "activation" ? "Workspace activation" : "Self-serve signup"}</CardTitle>
            <CardDescription>{set === "activation" ? "Workspaces created in October, followed for 30 days" : "Last 30 days against the 30 days before"}</CardDescription>
          </CardHeader>
          <CardContent>
            <FunnelFlow
              label={set === "activation" ? "Workspace activation funnel, October cohort" : "Self-serve signup funnel, last 30 days"}
              stages={data}
              unit={set === "activation" ? "workspaces" : "people"}
              align={align}
              currentLabel="Last 30 days"
              previousLabel="30 days before"
              empty="No visits in this period"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={set}
              onValueChange={setSet}
              options={[
                { value: "signup", label: "Signup" },
                { value: "activation", label: "Activation" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={align}
              onValueChange={(v) => setAlign(v as "center" | "start")}
              options={[
                { value: "center", label: "Funnel" },
                { value: "start", label: "Bars" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Compare">
            <SegmentedControl aria-label="Compare with the previous period" size="sm" value={compare} onValueChange={setCompare} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
