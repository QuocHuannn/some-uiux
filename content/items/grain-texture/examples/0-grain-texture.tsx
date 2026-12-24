"use client";

import { useState } from "react";
import { GrainTexture, type GrainSize, type GrainVariant } from "@/components/ui/some-uiux/grain-texture/grain-texture";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Grain Texture";
export const flush = true;

const INKS = {
  theme: ["var(--su-brand, var(--chart-1))", "chart-5", "chart-4"],
  warm: ["#ff5a7a", "#ffb000", "#ff7a00"],
  cool: ["#2f80ff", "chart-3", "#7c5cff"],
} as const;

// The grain variant sits on a soft gradient (where grain earns its keep: no banding); the riso one on warm paper.
const GRADIENT =
  "radial-gradient(60% 80% at 15% 20%, color-mix(in oklab, var(--chart-1) 55%, transparent), transparent 70%), radial-gradient(55% 70% at 85% 80%, color-mix(in oklab, var(--chart-5) 45%, transparent), transparent 70%), radial-gradient(40% 50% at 70% 10%, color-mix(in oklab, var(--chart-4) 40%, transparent), transparent 70%), var(--background)";
const PAPER = "color-mix(in oklab, var(--chart-4) 7%, var(--background))";

export default function GrainTextureExample() {
  const [variant, setVariant] = useState<GrainVariant>("riso");
  const [grain, setGrain] = useState<GrainSize>("medium");
  const [inks, setInks] = useState<keyof typeof INKS>("theme");
  const [animated, setAnimated] = useState(false);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <GrainTexture
        variant={variant}
        grain={grain}
        inks={[...INKS[inks]]}
        animated={animated}
        paused={paused}
        focus={variant === "riso" ? "center" : "none"}
        className="w-full"
        style={{ background: variant === "riso" ? PAPER : GRADIENT }}
      >
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <p className="rounded-full border border-foreground/15 bg-background/70 px-2.5 py-0.5 font-mono text-[12px] tracking-wide">ISSUE 14 · DEC 2026</p>
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">The agent digest, printed weekly</h3>
          <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Five runs worth reading, one eval that surprised us, and what it all cost.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Subscribe</Button>
            <Button variant="secondary">Read issue 14</Button>
          </div>
        </div>
      </GrainTexture>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as GrainVariant)}
              options={[
                { value: "grain", label: "Grain" },
                { value: "riso", label: "Riso" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Grain">
            <SegmentedControl
              aria-label="Grain size"
              size="sm"
              value={grain}
              onValueChange={(v) => setGrain(v as GrainSize)}
              options={[
                { value: "fine", label: "Fine" },
                { value: "medium", label: "Medium" },
                { value: "coarse", label: "Coarse" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Inks">
            <SegmentedControl
              aria-label="Inks"
              size="sm"
              value={inks}
              onValueChange={(v) => setInks(v as keyof typeof INKS)}
              options={[
                { value: "theme", label: "Theme" },
                { value: "warm", label: "Warm" },
                { value: "cool", label: "Cool" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={animated} className={animated ? PRESSED : UNPRESSED} onClick={() => setAnimated((a) => !a)}>
            Film grain
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
