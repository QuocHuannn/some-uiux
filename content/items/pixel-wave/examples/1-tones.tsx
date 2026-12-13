"use client";

import { useState } from "react";
import { PixelWave, type WaveTone } from "@/components/ui/some-uiux/pixel-wave/pixel-wave";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tones";
export const flush = true;

const TONES: WaveTone[] = ["accent", "success", "spectrum"];

export default function PixelWaveTonesExample() {
  const [tone, setTone] = useState<WaveTone>("success");
  const [passed, setPassed] = useState(false);
  return (
    <>
      <div className="flex min-h-[18rem] items-center justify-center px-4 py-10">
        {/* holdSize: both states share one frame, so nothing under the card moves. */}
        <PixelWave view={passed ? "passed" : "run"} tone={tone} origin="center" holdSize className="w-full max-w-[340px] rounded-2xl border bg-card">
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate text-[14px] font-medium">Checkout tests</p>
              <p className="text-[12.5px] text-muted-foreground">{passed ? "48 of 48 passed in 2m 14s" : "48 tests, last run yesterday"}</p>
            </div>
            <Button size="sm" variant={passed ? "secondary" : "primary"} onClick={() => setPassed((p) => !p)}>
              {passed ? "Reset" : "Run"}
            </Button>
          </div>
        </PixelWave>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as WaveTone)} options={TONES.map((t) => ({ value: t, label: t[0]!.toUpperCase() + t.slice(1) }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
