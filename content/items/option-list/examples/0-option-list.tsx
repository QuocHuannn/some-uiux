"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { OptionList, type AnswerOption } from "@/components/ui/some-uiux/option-list/option-list";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Option List";

const OPTIONS: AnswerOption[] = [
  { id: "preview", label: "Preview environment", description: "A fresh URL for this branch. Gone when the branch merges." },
  { id: "staging", label: "Staging", description: "Shared with the team. Replaces what is there now." },
  { id: "canary", label: "Production canary", description: "5% of real traffic for 30 minutes, then a report." },
  { id: "prod", label: "Production", description: "Needs a second approver this week.", disabled: true },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function OptionListExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async (ids: string[]) => {
    setLog(`onSubmit(${JSON.stringify(ids)})`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("The agent did not get your answer. Check the connection and try again.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Ship the checkout fix so the team can try it</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">The build passed. Where should it go first?</p>
        <OptionList key={run} title="Deploy target" options={OPTIONS} onSubmit={onSubmit} submitLabel="Deploy" submittedLabel="Deploying to" disabled={closed} />
        <p className="min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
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
