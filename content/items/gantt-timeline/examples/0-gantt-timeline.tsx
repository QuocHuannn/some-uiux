"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { GanttTimeline, applyChanges, knockOn, type GanttItem } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline";
import { GROUPS, ITEMS, RANGE, TODAY } from "../gantt-data";

export const title = "Gantt Timeline";

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function GanttTimelineExample() {
  const [items, setItems] = useState<GanttItem[]>(ITEMS);
  const [selected, setSelected] = useState<string | null>(null);
  const [showProposal, setShowProposal] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [run, setRun] = useState(0);

  // The Planner moves the information architecture three days later and the chain behind it follows.
  const proposal = useMemo(() => knockOn(items, "LRK-083", { start: "2027-01-12", end: "2027-01-22", status: "in_progress", progress: 0.8 }), [items]);

  const toggleProposal = () => {
    setShowProposal((on) => !on);
    setSelected((s) => (showProposal ? (s === "LRK-083" ? null : s) : "LRK-083"));
  };
  const approve = () => {
    setItems((list) => applyChanges(list, proposal));
    setShowProposal(false);
    setSelected(null);
  };
  const reset = () => {
    setItems(ITEMS);
    setShowProposal(false);
    setReadOnly(false);
    setSelected(null);
    setRun((n) => n + 1);
  };

  return (
    <>
      <div className="w-full py-2">
        <GanttTimeline
          key={run}
          items={items}
          groups={GROUPS}
          range={RANGE}
          today={TODAY}
          dayWidth={16}
          selected={selected}
          onSelect={setSelected}
          proposal={showProposal ? proposal : undefined}
          readOnly={readOnly}
          onItemChange={(next) => setItems((list) => list.map((i) => (i.id === next.id ? next : i)))}
          onLinkCreate={(from, to) => setItems((list) => list.map((i) => (i.id === to && !(i.deps ?? []).includes(from) ? { ...i, deps: [...(i.deps ?? []), from] } : i)))}
          onEscape={() => setSelected(null)}
        />
        <p className="mt-3 text-[12.5px] text-muted-foreground">Drag a bar or its ends. Or Tab to a bar: arrows move it a day, Shift+arrows change its length, D then D on another bar links them.</p>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={showProposal} icon={showProposal ? <Check className="-ml-0.5" /> : undefined} className={`${showProposal ? PRESSED : UNPRESSED} px-[9px]`} onClick={toggleProposal}>
              Show the Planner&apos;s proposal
            </Button>
            <Button variant="secondary" size="sm" aria-pressed={readOnly} icon={readOnly ? <Check className="-ml-0.5" /> : undefined} className={`${readOnly ? PRESSED : UNPRESSED} px-[9px]`} disabled={showProposal} onClick={() => setReadOnly((v) => !v)}>
              Read only
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={approve}>
              Approve the proposal
            </Button>
            <Button variant="secondary" size="sm" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
