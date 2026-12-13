"use client";

import { useState } from "react";
import { Aurora, type AuroraPalette } from "@/components/ui/some-uiux/blocks/backgrounds/aurora";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Curtains";
export const flush = true;

const PALETTES: AuroraPalette[] = ["arctic", "violet", "solar", "ice"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function AuroraCurtainsExample() {
  const [palette, setPalette] = useState<AuroraPalette>("arctic");
  const [ridge, setRidge] = useState(true);
  const [stars, setStars] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      {/* The curtains are a night sky in both themes, so the copy on them is light. */}
      <Aurora variant="curtains" palette={palette} ridge={ridge} stars={stars} paused={paused} className="w-full">
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center text-white sm:min-h-[26rem]">
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Night shift, handled</h3>
          <p className="max-w-[46ch] text-pretty text-[14.5px] leading-relaxed text-white/80">Your agents keep working while the team sleeps.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button className="bg-white text-black hover:bg-white/90">Start a run</Button>
          </div>
        </div>
      </Aurora>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Palette">
            <SegmentedControl aria-label="Palette" size="sm" value={palette} onValueChange={(v) => setPalette(v as AuroraPalette)} options={PALETTES.map((p) => ({ value: p, label: cap(p) }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={ridge} className={ridge ? PRESSED : UNPRESSED} onClick={() => setRidge((v) => !v)}>
            Ridge
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={stars} className={stars ? PRESSED : UNPRESSED} onClick={() => setStars((v) => !v)}>
            Stars
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
