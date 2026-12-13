"use client";

import { useState } from "react";
import { DitherWave } from "@/components/ui/some-uiux/blocks/backgrounds/dither-wave";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Dither Wave";
export const flush = true;

const CELLS = ["3", "4", "6"] as const;
const GRAIN = { "0": 0, "0.4": 0.4, "0.8": 0.8 } as const;

export default function DitherWaveExample() {
  const [direction, setDirection] = useState<"rise" | "hang">("rise");
  const [cell, setCell] = useState<(typeof CELLS)[number]>("4");
  const [grain, setGrain] = useState<keyof typeof GRAIN>("0");
  const [ripple, setRipple] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <DitherWave direction={direction} cell={Number(cell)} grain={GRAIN[grain]} ripple={ripple} paused={paused} className="w-full">
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Ship the run, not the plumbing</h3>
          <p className="max-w-[46ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">The dots thin out around the copy, so the text never sits on solid colour.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Start a run</Button>
            <Button variant="secondary">Read the docs</Button>
          </div>
        </div>
      </DitherWave>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Direction">
            <SegmentedControl aria-label="Direction" size="sm" value={direction} onValueChange={(v) => setDirection(v as typeof direction)} options={[{ value: "rise", label: "Rise" }, { value: "hang", label: "Hang" }]} />
          </PanelRow>
          <PanelRow label="Cell">
            <SegmentedControl aria-label="Cell" size="sm" value={cell} onValueChange={(v) => setCell(v as typeof cell)} options={CELLS.map((c) => ({ value: c, label: `${c} px` }))} />
          </PanelRow>
          <PanelRow label="Grain">
            <SegmentedControl aria-label="Grain" size="sm" value={grain} onValueChange={(v) => setGrain(v as typeof grain)} options={[{ value: "0", label: "Even" }, { value: "0.4", label: "Some" }, { value: "0.8", label: "Rough" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={ripple} className={ripple ? PRESSED : UNPRESSED} onClick={() => setRipple((v) => !v)}>
            Ripple
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
