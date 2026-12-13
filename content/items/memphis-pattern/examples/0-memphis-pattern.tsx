"use client";

import { useState } from "react";
import { MEMPHIS_COLORS, MemphisPattern } from "@/components/ui/some-uiux/memphis-pattern/memphis-pattern";
import type { BgFocus } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Memphis Pattern";
export const flush = true;

const PALETTES = {
  theme: MEMPHIS_COLORS,
  pop: ["#ff5fa2", "#2ec4b6", "#ffc800", "#7b61ff"],
  mono: ["foreground"],
} as const;
const DENSITY = ["low", "medium", "high"] as const;
const FOCI: BgFocus[] = ["center", "band", "none"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function MemphisPatternExample() {
  const [palette, setPalette] = useState<keyof typeof PALETTES>("theme");
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState("1");
  const [focus, setFocus] = useState<BgFocus>("center");
  const [outline, setOutline] = useState(true);
  const [seed, setSeed] = useState(4);

  return (
    <>
      <MemphisPattern
        colors={[...PALETTES[palette]]}
        density={density}
        speed={Number(speed)}
        focus={focus}
        outline={outline}
        seed={seed}
        className="w-full bg-background"
      >
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Ship your first agent this afternoon</h3>
          <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Pick a template, connect two tools, and watch it answer real tickets before the coffee gets cold.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Pick a template</Button>
            <Button variant="secondary">Watch the demo</Button>
          </div>
        </div>
      </MemphisPattern>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Colours">
            <SegmentedControl
              aria-label="Colours"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as keyof typeof PALETTES)}
              options={[
                { value: "theme", label: "Theme" },
                { value: "pop", label: "Pop" },
                { value: "mono", label: "Mono" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "1", label: "1×" },
                { value: "2", label: "2×" },
                { value: "0", label: "Still" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Focus">
            <SegmentedControl aria-label="Focus" size="sm" value={focus} onValueChange={(v) => setFocus(v as BgFocus)} options={FOCI.map((f) => ({ value: f, label: cap(f) }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={outline} className={outline ? PRESSED : UNPRESSED} onClick={() => setOutline((o) => !o)}>
            Outline
          </Button>
          <Button variant="secondary" size="sm" className={UNPRESSED} onClick={() => setSeed((s) => s + 1)}>
            Shuffle
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
