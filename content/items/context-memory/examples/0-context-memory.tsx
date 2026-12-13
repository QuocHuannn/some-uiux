"use client";

import { useState } from "react";
import { ContextMemory } from "@/components/ui/some-uiux/illustrations/context-memory";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Context Memory";
export const flush = true;

const RECALL = { billing: "renewal", policy: "refunds", style: "style" } as const;

export default function ContextMemoryExample() {
  const [mode, setMode] = useState<"loop" | "once">("loop");
  const [recall, setRecall] = useState<keyof typeof RECALL>("policy");
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="flex w-full justify-center p-6 sm:p-10">
        <div className="w-full max-w-[24rem] overflow-hidden rounded-2xl border bg-card">
          <div className="border-b bg-muted/30 p-4">
            <ContextMemory key={run} mode={mode} recall={RECALL[recall]} paused={paused} />
          </div>
          <div className="px-5 py-4">
            <p className="text-[14.5px] font-semibold tracking-tight">It remembers what matters</p>
            <p className="mt-[5px] text-[13px] leading-relaxed text-muted-foreground">A long conversation shrinks to a few notes, and the next run starts with the right one already in hand.</p>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl aria-label="Mode" size="sm" value={mode} onValueChange={(v) => setMode(v as typeof mode)} options={[{ value: "loop", label: "Loop" }, { value: "once", label: "Play once" }]} />
          </PanelRow>
          <PanelRow label="Recalled note">
            <SegmentedControl aria-label="Recalled note" size="sm" value={recall} onValueChange={(v) => setRecall(v as typeof recall)} options={[{ value: "billing", label: "Billing" }, { value: "policy", label: "Policy" }, { value: "style", label: "Style" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Paused
          </Button>
          <Button variant="secondary" size="sm" className="px-3" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
