"use client";

import { useState } from "react";
import { CausticsBackground, ShadowText } from "@/components/ui/some-uiux/caustics-background/caustics-background";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Caustics Background";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
/** Floor and light per palette; undefined keeps the built-in pool colours. */
const PALETTES: Record<string, { color?: string; light?: string }> = {
  pool: {},
  dusk: { color: "color-mix(in oklab, var(--chart-1) 18%, var(--background))", light: "color-mix(in oklab, var(--chart-1) 30%, white)" },
  sand: { color: "color-mix(in oklab, var(--chart-4) 22%, var(--background))", light: "color-mix(in oklab, var(--chart-4) 12%, white)" },
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function CausticsBackgroundExample() {
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState("1");
  const [palette, setPalette] = useState("pool");
  const [interactive, setInteractive] = useState(true);
  const [shadows, setShadows] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <CausticsBackground density={density} speed={Number(speed)} {...PALETTES[palette]} interactive={interactive} shadows={shadows} paused={paused} className="w-full">
        <div className="flex min-h-[28rem] flex-col items-center justify-center gap-5 px-6 py-16 text-center sm:min-h-[34rem]">
          <ShadowText as="h3" className="max-w-[14ch] text-balance text-[40px] leading-[1.05] font-semibold tracking-[-0.04em] text-foreground sm:text-[68px]">
            Go deeper, stay clear.
          </ShadowText>
          <p className="max-w-[44ch] text-pretty text-[15px] leading-relaxed text-foreground/80">Long-context answers that keep every source in view. Click the water to drop a ring.</p>
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            <Button data-shadow="box">Start a project</Button>
            <Button variant="secondary" data-shadow="box">Read the docs</Button>
          </div>
        </div>
      </CausticsBackground>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={[{ value: "1", label: "1×" }, { value: "2", label: "2×" }, { value: "0", label: "Still" }]} />
          </PanelRow>
          <PanelRow label="Colours">
            <SegmentedControl aria-label="Colours" size="sm" value={palette} onValueChange={setPalette} options={Object.keys(PALETTES).map((p) => ({ value: p, label: cap(p) }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={interactive} className={interactive ? PRESSED : UNPRESSED} onClick={() => setInteractive((v) => !v)}>
            Rings
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={shadows} className={shadows ? PRESSED : UNPRESSED} onClick={() => setShadows((v) => !v)}>
            Shadows
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((v) => !v)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
