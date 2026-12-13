"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ComparisonCard, type ComparisonOption, type ComparisonRow } from "@/components/ui/some-uiux/comparison-card/comparison-card";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Comparison Card";

const OPTIONS: ComparisonOption[] = [
  { id: "starter", name: "Starter", headline: "$8 a seat" },
  { id: "team", name: "Team", headline: "$14 a seat" },
  { id: "business", name: "Business", headline: "$24 a seat" },
];

const ROWS: ComparisonRow[] = [
  { id: "sso", label: "Single sign-on", values: { starter: false, team: true, business: true } },
  { id: "audit", label: "Audit log", values: { starter: false, team: false, business: true } },
  { id: "storage", label: "Storage per seat", values: { starter: "10 GB", team: "100 GB", business: "1 TB" } },
  { id: "support", label: "Support", values: { starter: "Email", team: "Chat, same day", business: "Phone and chat" } },
  { id: "cost", label: "40 seats a year", values: { starter: "$3,840", team: "$6,720", business: "$11,520" } },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ComparisonCardExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async (id: string) => {
    setLog(`onSubmit("${id}")`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("The plan was not changed. Try again in a moment.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Which plan should we move to? We are 40 people now.</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">I compared the three plans for 40 seats against what your security review asks for.</p>
        <ComparisonCard
          key={run}
          title="Plans for 40 seats"
          options={OPTIONS}
          rows={ROWS}
          recommendedId="team"
          reason="Single sign-on is required by your security review, and Team has it for a little more than half the price of Business. Nobody has asked for the audit log yet."
          onSubmit={onSubmit}
          disabled={closed}
        />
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
