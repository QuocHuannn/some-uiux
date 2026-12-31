"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StepBack, type StepBackScreen } from "@/components/ui/some-uiux/step-back/step-back";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Driven from outside";
export const flush = true;

const WORDS = ["Pear", "Lamp", "River", "Chalk", "Kite", "Moss", "Bell", "Stair", "Salt", "Wool", "Fern", "Drum"];
const screensOf = (n: number): StepBackScreen[] =>
  WORDS.slice(0, n).map((w, i) => ({
    id: w,
    label: `Card ${i + 1}`,
    content: (
      <div className="flex min-h-full flex-col justify-between gap-10 p-6" style={{ background: `color-mix(in oklab, var(--chart-${[1, 3, 4, 5][i % 4]}) 24%, var(--card))` }}>
        <p className="text-[56px] leading-none font-semibold tracking-tight">{w}</p>
        <p className="text-[15px] text-muted-foreground">
          {i + 1} of {n}
        </p>
      </div>
    ),
  }));

export default function StepBackOutside() {
  const [count, setCount] = useState(12);
  const [open, setOpen] = useState(true);
  const [value, setValue] = useState("River");
  const screens = screensOf(count);
  return (
    <>
      <div className="flex flex-col items-center gap-4 p-4 sm:p-6">
        <StepBack screens={screens} label="All cards" value={value} onValueChange={setValue} open={open} onOpenChange={setOpen} className="h-[26rem] w-full max-w-[640px]" />
        <Button variant="secondary" onClick={() => setOpen((o) => !o)}>
          {open ? `Walk up to ${value}` : "See all cards"}
        </Button>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Screens">
            <SegmentedControl aria-label="Screens" size="sm" value={String(count)} onValueChange={(v) => setCount(Number(v))} options={["2", "5", "12"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
