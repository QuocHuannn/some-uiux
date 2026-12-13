"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { ActivityStack, type ActivityItem } from "@/components/ui/some-uiux/activity-stack/activity-stack";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Activity Stack";

const LEVELS = [0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.3, 0.6, 0.8, 0.5, 0.7, 0.4, 0.9, 0.5];

export default function ActivityStackExample() {
  const [count, setCount] = useState("4");
  const [open, setOpen] = useState<string | null>("triage");
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState<string[]>([]);

  const all = useMemo<ActivityItem[]>(
    () => [
      { id: "evals", kind: "budget", agent: "evals-nightly", icon: toolIcon("Forge"), used: 96000, budget: 120000, softLimit: 100000 },
      { id: "notes", kind: "eta", agent: "release-notes", icon: toolIcon("Pagebook"), etaMinutes: 4, defaultExpanded: false },
      { id: "triage", kind: "run", agent: "triage-bot", icon: toolIcon("Huddle"), stage: "tools", step: done ? "Finished" : "Searching the help centre", approval: done ? undefined : "Refund order #4821 (EUR 39)?", finished: done, onApprove: () => setDone(true) },
      { id: "voice", kind: "voice", agent: "support-line", mode: "speaking", levels: LEVELS, tokensPerSecond: 41 },
      { id: "checker", kind: "ring", agent: "checker", left: 52000, total: 100000 },
    ],
    [done],
  );
  const items = all.slice(5 - Number(count)).filter((i) => !gone.includes(i.id));

  const reset = (n: string) => {
    setCount(n);
    setDone(false);
    setGone([]);
  };
  return (
    <>
      <div className="flex min-h-[26rem] items-start justify-center py-6">
        <ActivityStack items={items} expandedId={open} onExpandedChange={setOpen} onDismiss={(id) => setGone((g) => [...g, id])} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Items">
            <SegmentedControl aria-label="Items" size="sm" value={count} onValueChange={reset} options={["1", "2", "4", "5"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setDone(true);
              setOpen(null);
            }}
          >
            Finish the top run
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
