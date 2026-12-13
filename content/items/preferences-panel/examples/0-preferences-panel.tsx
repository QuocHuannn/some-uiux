"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PreferencesPanel, type PreferenceSection, type PreferenceValues } from "@/components/ui/some-uiux/preferences-panel/preferences-panel";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Preferences Panel";

const SECTIONS: PreferenceSection[] = [
  {
    heading: "Email",
    items: [
      { type: "switch", id: "digest", label: "Daily digest", description: "One email with everything you missed", value: true, current: false },
      {
        type: "choice",
        id: "digestTime",
        label: "Send it",
        value: "morning",
        current: "morning",
        options: [
          { value: "morning", label: "Morning" },
          { value: "noon", label: "Noon" },
          { value: "evening", label: "Evening" },
        ],
      },
      { type: "switch", id: "mentions", label: "Email me when I am mentioned", value: false, current: true },
    ],
  },
  {
    heading: "Quiet hours",
    items: [
      { type: "switch", id: "weekends", label: "Pause on weekends", value: true, current: true },
      {
        type: "select",
        id: "zone",
        label: "Time zone",
        description: "Quiet hours follow this clock",
        value: "lisbon",
        current: "utc",
        options: [
          { value: "utc", label: "UTC" },
          { value: "lisbon", label: "Lisbon (UTC+0)" },
          { value: "berlin", label: "Berlin (UTC+1)" },
          { value: "nairobi", label: "Nairobi (UTC+3)" },
          { value: "delhi", label: "Delhi (UTC+5:30)" },
          { value: "tokyo", label: "Tokyo (UTC+9)" },
        ],
      },
    ],
  },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function PreferencesPanelExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async (v: PreferenceValues) => {
    setLog(`onSubmit(${JSON.stringify(v)})`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("Your settings were not saved. Try again.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[600px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">I get too many emails from this workspace</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">Here is a quieter setup: one digest instead of single emails, and nothing on weekends. Change anything, then save.</p>
        <PreferencesPanel key={run} title="Notifications" sections={SECTIONS} onSubmit={onSubmit} disabled={closed} />
        <p className="min-h-5 font-mono text-[12px] break-words text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl
              aria-label="Send"
              size="sm"
              value={send}
              onValueChange={(v) => setSend(v as Send)}
              options={[
                { value: "works", label: "At once" },
                { value: "slow", label: "Slow" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Card">
            <SegmentedControl
              aria-label="Card"
              size="sm"
              value={closed ? "closed" : "open"}
              onValueChange={(v) => setClosed(v === "closed")}
              options={[
                { value: "open", label: "Open" },
                { value: "closed", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
