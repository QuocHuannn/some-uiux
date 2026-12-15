"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { InlineEdit } from "@/components/ui/some-uiux/inline-edit/inline-edit";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Inline Edit";

const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];
const STATES = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
];

export default function InlineEditExample() {
  const [outcome, setOutcome] = useState("ok");
  const [state, setState] = useState("default");
  const [name, setName] = useState("Onboarding concierge");
  const [about, setAbout] = useState("Greets new workspace members, answers setup questions and books a call when a question needs a person.");

  /** A save that takes a moment, like a request, and fails when the demo says so. */
  const save = (apply: (v: string) => void) => (next: string) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const fails = outcome === "fail";
    setTimeout(() => {
      if (fails) return reject(new Error("offline"));
      apply(next);
      resolve();
    }, 900);
    return promise;
  };

  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-2 p-5">
        <span className="text-[12px] font-medium text-muted-foreground">Agent</span>
        <InlineEdit
          as="h2"
          label="Agent name"
          value={name}
          onSave={save(setName)}
          maxLength={60}
          disabled={state === "disabled"}
          validate={(v) => (v ? null : "Give the agent a name.")}
        />
        <InlineEdit as="p" variant="body" multiline label="Description" value={about} onSave={save(setAbout)} placeholder="Add a description" disabled={state === "disabled"} className="text-muted-foreground" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next save">
            <SegmentedControl aria-label="Next save" size="sm" value={outcome} onValueChange={setOutcome} options={OUTCOMES} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
