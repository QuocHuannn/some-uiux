"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { LiveActivity, type ActivityState } from "@/components/ui/some-uiux/live-activity/live-activity";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Live Activity";

const STATES: { value: ActivityState; label: string }[] = [
  { value: "busy", label: "Busy" },
  { value: "blocked", label: "Blocked" },
  { value: "finished", label: "Finished" },
  { value: "failed", label: "Failed" },
  { value: "idle", label: "Idle" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function LiveActivityExample() {
  const [state, setState] = useState<ActivityState>("busy");
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex min-h-56 items-start justify-center py-6">
        <LiveActivity
          title="Triage inbox"
          subtitle="Reading 14 tickets"
          trailing="2:41"
          state={state}
          leading={<Avatar label="triage-bot" size="sm" shape="circle" />}
          expanded={open}
          onExpandedChange={setOpen}
          actions={
            <Button size="sm" variant="secondary">
              Open run
            </Button>
          }
        >
          <p className="text-[13px] text-muted-foreground">Labelled 9 of 14 tickets so far. Two are waiting for a person to decide.</p>
        </LiveActivity>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(v) => setState(v as ActivityState)} options={STATES} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" icon={open ? <Check /> : undefined} className={open ? PRESSED : UNPRESSED} aria-pressed={open} onClick={() => setOpen(!open)}>
              Open
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
