"use client";

import { useState } from "react";
import { DitherGradient, type DitherGradientPattern } from "@/components/ui/some-uiux/blocks/backgrounds/dither-gradient";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Dither Gradient";
export const flush = true;

const PATTERNS: { value: DitherGradientPattern; label: string }[] = [
  { value: "bayer8", label: "Bayer 8" },
  { value: "bayer4", label: "Bayer 4" },
  { value: "bayer2", label: "Bayer 2" },
  { value: "halftone", label: "Halftone" },
];

export default function DitherGradientExample() {
  const [pattern, setPattern] = useState<DitherGradientPattern>("bayer8");
  const [pixelSize, setPixelSize] = useState(3);
  const [sweep, setSweep] = useState(0.6);
  const [warp, setWarp] = useState(1);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <DitherGradient pattern={pattern} pixelSize={pixelSize} sweep={sweep} warp={warp} paused={paused} className="w-full">
        <div className="flex min-h-[24rem] items-center justify-center px-5 py-14 sm:min-h-[28rem]">
          <div className="max-w-md rounded-2xl border border-border bg-background/85 p-6 text-center shadow-lg backdrop-blur-md">
            <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Field notes, issue 14</p>
            <h3 className="mt-2 text-balance text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] sm:text-[30px]">Weather maps for the inner coast</h3>
            <p className="mt-3 text-pretty text-[14px] leading-relaxed text-muted-foreground">Twelve charts of tide, fog and wind, printed in four inks. Move the pointer across the page to stir the colours.</p>
            <div className="mt-5 flex justify-center">
              <Button>Read the issue</Button>
            </div>
          </div>
        </div>
      </DitherGradient>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pattern">
            <SegmentedControl aria-label="Pattern" size="sm" value={pattern} onValueChange={(v) => setPattern(v as DitherGradientPattern)} options={PATTERNS} />
          </PanelRow>
          <PanelRow label="Cell size">
            <div className="w-48">
              <Slider aria-label="Cell size" size="sm" value={pixelSize} onValueChange={setPixelSize} min={1} max={8} step={1} formatValue={(v) => `${v} px`} />
            </div>
          </PanelRow>
          <PanelRow label="Sweep">
            <div className="w-48">
              <Slider aria-label="Sweep" size="sm" value={sweep} onValueChange={setSweep} min={0} max={1.5} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Warp">
            <div className="w-48">
              <Slider aria-label="Warp" size="sm" value={warp} onValueChange={setWarp} min={0} max={2.5} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
