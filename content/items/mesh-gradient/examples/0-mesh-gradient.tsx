"use client";

import { useState } from "react";
import { MeshGradient } from "@/components/ui/some-uiux/mesh-gradient/mesh-gradient";
import type { BgFocus } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Mesh Gradient";
export const flush = true;

const PALETTES = {
  theme: ["chart-1", "background", "chart-5", "chart-4", "chart-1"],
  warm: ["chart-5", "background", "chart-4", "chart-5", "chart-1"],
  mono: ["background", "muted-foreground", "background", "foreground", "background"],
} as const;

export default function MeshGradientExample() {
  const [palette, setPalette] = useState<keyof typeof PALETTES>("theme");
  const [distortion, setDistortion] = useState(0.8);
  const [swirl, setSwirl] = useState(0.1);
  const [grain, setGrain] = useState(0);
  const [strength, setStrength] = useState(0.65);
  const [focus, setFocus] = useState<BgFocus>("none");
  const [paused, setPaused] = useState(false);

  return (
    <>
      <MeshGradient colors={[...PALETTES[palette]]} distortion={distortion} swirl={swirl} strength={strength} grainOverlay={grain} focus={focus} paused={paused} className="w-full bg-background">
        <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 px-6 py-16 text-center sm:min-h-[28rem]">
          <p className="rounded-full border border-foreground/15 bg-background/70 px-2.5 py-0.5 font-mono text-[12px] tracking-wide">
            Agents · public beta
          </p>
          <h3 className="max-w-[17ch] text-balance text-[30px] leading-[1.08] font-semibold tracking-[-0.025em] sm:text-[42px]">Ship the agent you tested, not the one you hoped for</h3>
          <p className="max-w-[46ch] text-pretty text-[15px] leading-relaxed text-foreground/90">
            Every run is traced, scored and replayable, so a regression never reaches your users.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Start free</Button>
            <Button variant="secondary">Book a demo</Button>
          </div>
        </div>
      </MeshGradient>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Palette">
            <SegmentedControl
              aria-label="Palette"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as keyof typeof PALETTES)}
              options={[
                { value: "theme", label: "Theme" },
                { value: "warm", label: "Warm" },
                { value: "mono", label: "Mono" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Strength">
            <div className="w-48">
              <Slider aria-label="Strength" value={strength} onValueChange={setStrength} min={0.2} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Distortion">
            <div className="w-48">
              <Slider aria-label="Distortion" value={distortion} onValueChange={setDistortion} min={0} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Swirl">
            <div className="w-48">
              <Slider aria-label="Swirl" value={swirl} onValueChange={setSwirl} min={0} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Grain">
            <div className="w-48">
              <Slider aria-label="Grain" value={grain} onValueChange={setGrain} min={0} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Quiet zone">
            <SegmentedControl
              aria-label="Quiet zone"
              size="sm"
              value={focus}
              onValueChange={(v) => setFocus(v as BgFocus)}
              options={[
                { value: "center", label: "Center" },
                { value: "band", label: "Band" },
                { value: "none", label: "None" },
              ]}
            />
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
