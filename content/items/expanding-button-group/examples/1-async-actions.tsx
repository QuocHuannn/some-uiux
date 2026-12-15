"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExpandingButtonGroup } from "@/components/ui/some-uiux/expanding-button-group/expanding-button-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Async actions";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Rerun = () => (
  <svg {...S}>
    <path d="M13 8a5 5 0 1 1-1.46-3.54M13 2.5v3h-3" />
  </svg>
);
const Approve = () => (
  <svg {...S} strokeWidth={1.75}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Share = () => (
  <svg {...S}>
    <circle cx="4" cy="8" r="1.75" />
    <circle cx="12" cy="4" r="1.75" />
    <circle cx="12" cy="12" r="1.75" />
    <path d="m5.6 7.2 4.8-2.4M5.6 8.8l4.8 2.4" />
  </svg>
);
const Stop = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="5.75" />
    <rect x="5.75" y="5.75" width="4.5" height="4.5" rx="0.75" fill="currentColor" stroke="none" />
  </svg>
);

const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

export default function AsyncActionsExample() {
  const [outcome, setOutcome] = useState("ok");
  const [note, setNote] = useState("");
  /** A request that takes a moment; a failure skips the confirmation and says why below. */
  const request = (what: string) => async () => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const fails = outcome === "fail";
    window.setTimeout(() => (fails ? reject(new Error("offline")) : resolve()), 900);
    try {
      await promise;
      setNote("");
    } catch {
      setNote(`Couldn’t ${what}: the server did not answer. Try again.`);
      return false;
    }
  };
  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-6">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-[14px] bg-card p-3 shadow-[0_0_0_1px_var(--border)]">
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-medium">Run #482 · refund policy eval</p>
            <p className="truncate text-[12px] text-muted-foreground">Finished with 3 failing cases</p>
          </div>
          <ExpandingButtonGroup
            label="Run actions"
            size="sm"
            items={[
              { id: "rerun", label: "Rerun failed", icon: <Rerun />, doneLabel: "Queued", onSelect: request("queue the rerun") },
              { id: "approve", label: "Approve", icon: <Approve />, doneLabel: "Approved", onSelect: request("approve the run") },
              { id: "share", label: "Share", icon: <Share />, doneLabel: "Link copied", onSelect: request("create a link") },
              { id: "stop", label: "Stop", icon: <Stop />, tone: "danger", disabled: true },
            ]}
          />
        </div>
        <p role="alert" className="min-h-5 text-[12.5px] text-red-700 dark:text-red-300">
          {note}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next request">
            <SegmentedControl aria-label="Next request" size="sm" value={outcome} onValueChange={setOutcome} options={OUTCOMES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
