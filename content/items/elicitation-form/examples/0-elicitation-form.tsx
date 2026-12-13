"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ElicitationForm, type ElicitationSchema, type ElicitationValues } from "@/components/ui/some-uiux/elicitation-form/elicitation-form";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Elicitation Form";

const SCHEMA: ElicitationSchema = {
  type: "object",
  properties: {
    environment: { type: "string", title: "Environment", enum: ["staging", "production", "preview"], enumNames: ["Staging", "Production", "Preview"] },
    version: { type: "string", title: "Version tag", description: "As it appears in the changelog, for example v2.14.0.", minLength: 2, maxLength: 24 },
    rollback_minutes: { type: "integer", title: "Rollback window (minutes)", minimum: 5, maximum: 120, default: 30 },
    approver: { type: "string", title: "Approver email", format: "email" },
    notify: { type: "boolean", title: "Post in #releases", description: "A short note once the deploy finishes.", default: true },
  },
  required: ["environment", "version", "approver"],
};

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ElicitationFormExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onAccept = async (values: ElicitationValues) => {
    setLog(`accept ${JSON.stringify(values)}`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("Release Desk did not answer in time. Try again.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Ship the billing fix we merged this morning.</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">I opened a deploy with Release Desk. It needs a few details from you before it starts.</p>
        <ElicitationForm
          key={run}
          server={{ name: "Release Desk" }}
          message="To start the deploy I need the target, the version tag, and who signs off on it."
          schema={SCHEMA}
          onAccept={onAccept}
          onDecline={() => setLog("decline")}
          onCancel={() => setLog("cancel")}
          disabled={closed}
        />
        <p className="min-h-5 font-mono text-[12px] break-all text-muted-foreground">{log}</p>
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
