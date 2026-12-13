"use client";

import { useState } from "react";
import { DitherField, type DitherShape } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const flush = true;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const RAMP_VARS = "[--dither-low:#ddd6fe] [--dither-mid:#8b5cf6] [--dither-high:#4c1d95] dark:[--dither-low:#2e1065] dark:[--dither-mid:#7c3aed] dark:[--dither-high:#ede9fe]";
const RAMP: [string, string, string] = ["var(--dither-low)", "var(--dither-mid)", "var(--dither-high)"];

export const title = "Dither ramp";

export default function DitherRampExample() {
  const [shape, setShape] = useState<DitherShape>("waves");
  return (
    <>
      <div className={RAMP_VARS}>
        <DitherField shape={shape} mask="none" color={RAMP} className="w-full bg-background">
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
        <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Every release, rehearsed overnight</h3>
        <p className="max-w-[46ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Nightly runs replay last week&apos;s traffic against the new build and flag what drifted before anyone is awake.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button>Start a run</Button>
          <Button variant="secondary">
            Read the docs
          </Button>
        </div>
          </div>
        </DitherField>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl aria-label="Shape" size="sm" value={shape} onValueChange={(v) => setShape(v as DitherShape)} options={(["waves", "aurora", "clouds", "glow"] as const).map((s) => ({ value: s, label: cap(s) }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
