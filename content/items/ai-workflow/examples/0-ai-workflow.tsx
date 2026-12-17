"use client";

import { useMemo, useState } from "react";
import { AiWorkflow, type AiWorkflowStep } from "@/components/ui/some-uiux/ai-workflow/ai-workflow";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "AI Workflow";
export const flush = true;

const LOCKED = "The prep sheet is open in another session, so the row could not be written.";

const STEPS: AiWorkflowStep[] = [
  {
    id: "order",
    kind: "trigger",
    app: "form",
    title: "Cake order form sent",
    detail: "From the bakery site",
    activity: "Waiting for a sample order",
    sample: {
      ms: 380,
      result: {
        type: "fields",
        fields: [
          { label: "From", value: "Noor Haddad" },
          { label: "Pickup", value: "Saturday, 11:00" },
          { label: "Cake", value: "Two-tier lemon, feeds 20" },
          { label: "Notes", value: "One guest can't eat nuts" },
        ],
      },
    },
  },
  {
    id: "sheet",
    kind: "action",
    app: "sheet",
    title: "Add to the prep sheet",
    detail: "Saturday tab",
    activity: "Writing row 48",
    sample: { ms: 520, result: { type: "record", ref: "Row 48", title: "Two-tier lemon, Saturday 11:00", meta: "For Noor Haddad" } },
  },
  {
    id: "read",
    kind: "ai",
    app: "ai",
    title: "Read the notes with AI",
    detail: "Looks for diet needs",
    activity: "Reading the notes",
    sample: {
      ms: 980,
      result: {
        type: "label",
        label: "Nut-free",
        tone: "warning",
        confidence: 0.78,
        reason: "One guest can't eat nuts. Nothing else in the notes changes how the cake is made.",
      },
    },
  },
  {
    id: "diet",
    kind: "branch",
    app: "branch",
    title: "Split on diet needs",
    detail: "Any label but None",
    activity: "Picking a path",
    sample: { ms: 90, result: { type: "route", pathId: "care" } },
    paths: [
      {
        id: "care",
        label: "Needs care",
        steps: [
          {
            id: "text-baker",
            kind: "action",
            app: "phone",
            title: "Text the head baker",
            detail: "Ines, on the Saturday shift",
            activity: "Sending",
            sample: { ms: 640, result: { type: "message", to: "To Ines", text: "Saturday 11:00, lemon cake for Noor Haddad: one guest has a nut allergy. Please plan a nut-free board." } },
          },
          {
            id: "reply",
            kind: "ai",
            app: "ai",
            title: "Draft a reply with AI",
            detail: "For the customer to check",
            activity: "Writing",
            sample: {
              ms: 760,
              result: { type: "text", text: "Hi Noor, your lemon cake is booked for Saturday at 11:00. We'll bake it on a nut-free board and box it apart from the rest." },
            },
          },
        ],
      },
      {
        id: "plain",
        label: "Standard",
        steps: [
          {
            id: "post-orders",
            kind: "action",
            app: "chat",
            title: "Post in #orders",
            detail: "Team chat",
            sample: { ms: 410, result: { type: "message", to: "#orders", text: "New order for Saturday 11:00, nothing special to prepare." } },
          },
        ],
      },
    ],
  },
];

export default function AiWorkflowExample() {
  const [fail, setFail] = useState(false);
  const [steps, setSteps] = useState(STEPS);
  // The switch only changes what the sample run of the prep sheet step does.
  const shown = useMemo(() => steps.map((s) => (s.id === "sheet" && fail ? { ...s, sample: { ...s.sample, error: LOCKED } } : s)), [steps, fail]);
  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <AiWorkflow
          title="Route custom cake orders"
          description="Each new cake order from the bakery site starts it"
          steps={shown}
          onStepsChange={(next) => setSteps(next.map((s) => (s.id === "sheet" ? { ...s, sample: { ...s.sample, error: undefined } } : s)))}
          autoRun
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Test run">
            <Switch checked={fail} onCheckedChange={setFail} label="The prep sheet step fails" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
