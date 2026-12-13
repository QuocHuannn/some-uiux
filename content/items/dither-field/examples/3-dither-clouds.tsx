"use client";

import { useState } from "react";
import { DitherField } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const flush = true;
const RAMP_VARS = "[--dither-low:#ddd6fe] [--dither-mid:#8b5cf6] [--dither-high:#4c1d95] dark:[--dither-low:#2e1065] dark:[--dither-mid:#7c3aed] dark:[--dither-high:#ede9fe]";
const RAMP: [string, string, string] = ["var(--dither-low)", "var(--dither-mid)", "var(--dither-high)"];

export const title = "Clouds";

export default function DitherCloudsExample() {
  const [ramp, setRamp] = useState<"one" | "ramp">("one");
  const [matrix, setMatrix] = useState<"4" | "8">("8");
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className={RAMP_VARS}>
        <DitherField shape="clouds" mask="none" color={ramp === "ramp" ? RAMP : "foreground"} matrix={Number(matrix) as 4 | 8} paused={paused} className="w-full bg-background">
          <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
        <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Clouds</h3>
        <p className="max-w-[46ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Even cover over the whole field: soft banks with clear sky between them, drifting.</p>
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
          <PanelRow label="Colour">
            <SegmentedControl aria-label="Colour" size="sm" value={ramp} onValueChange={(v) => setRamp(v as typeof ramp)} options={[{ value: "one", label: "One colour" }, { value: "ramp", label: "Violet ramp" }]} />
          </PanelRow>
          <PanelRow label="Matrix">
            <SegmentedControl aria-label="Matrix" size="sm" value={matrix} onValueChange={(v) => setMatrix(v as typeof matrix)} options={[{ value: "4", label: "4×4" }, { value: "8", label: "8×8" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={`px-2.5 ${paused ? PRESSED : ""}`} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
