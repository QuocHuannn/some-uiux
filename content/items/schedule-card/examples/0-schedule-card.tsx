"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ScheduleCard, type ScheduleCadence, type ScheduleRun } from "@/components/ui/some-uiux/schedule-card/schedule-card";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Schedule Card";

const CADENCES: ScheduleCadence[] = [
  { id: "weekdays", label: "Weekdays", summary: "Every weekday at 9:00", next: ["Mon 8 Dec, 9:00", "Tue 9 Dec, 9:00", "Wed 10 Dec, 9:00"] },
  { id: "weekly", label: "Weekly", summary: "Every Monday at 9:00", next: ["Mon 8 Dec, 9:00", "Mon 15 Dec, 9:00", "Mon 22 Dec, 9:00"] },
  { id: "monthly", label: "Monthly", summary: "First Monday of the month at 9:00", next: ["Mon 5 Jan, 9:00", "Mon 2 Feb, 9:00", "Mon 2 Mar, 9:00"] },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ScheduleCardExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");
  const [history, setHistory] = useState<ScheduleRun[]>([]);

  const onSubmit = async (id: string) => {
    setLog(`onSubmit("${id}")`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("The schedule could not be saved. Try again.");
  };
  const onRunNow = async () => {
    setLog("onRunNow()");
    await wait(1200);
    setHistory((h) => [{ id: String(h.length + 1), at: "Just now", ok: true, note: "Posted, 14 rows" }, ...h].slice(0, 4));
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Post the open bugs to #triage every morning</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">I can do that. Pick how often; you can pause it at any time.</p>
        <ScheduleCard
          key={run}
          name="Post open bugs to #triage"
          cadences={CADENCES}
          timezone="Lisbon time"
          onSubmit={onSubmit}
          history={history}
          onRunNow={onRunNow}
          onEnabledChange={(on) => setLog(`onEnabledChange(${on})`)}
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
              setHistory([]);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
