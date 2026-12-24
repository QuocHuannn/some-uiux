"use client";

import { useState } from "react";
import { GRAIN_DEFAULT_COLORS, GrainGradient, GRAIN_SHAPES, type GrainShape } from "@/components/ui/some-uiux/grain-gradient/grain-gradient";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Grain Gradient";
export const flush = true;

const PALETTES = {
  theme: GRAIN_DEFAULT_COLORS,
  ocean: ["chart-1", "chart-3", "background"],
  ember: ["chart-5", "chart-4", "foreground"],
} as const;

export default function GrainGradientExample() {
  const [shape, setShape] = useState<GrainShape>("wave");
  const [palette, setPalette] = useState<keyof typeof PALETTES>("theme");
  const [softness, setSoftness] = useState(0.5);
  const [intensity, setIntensity] = useState(0.5);
  const [noise, setNoise] = useState(0.25);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <GrainGradient shape={shape} colors={[...PALETTES[palette]]} softness={softness} intensity={intensity} noise={noise} paused={paused} className="w-full bg-background">
        <div className="flex min-h-[24rem] flex-col items-start justify-end gap-3 px-6 py-10 sm:min-h-[28rem] sm:px-10">
          <p className="rounded-full border border-foreground/15 bg-background/80 px-2.5 py-0.5 font-mono text-[12px] tracking-wide">Changelog · 2026.12</p>
          <h3 className="max-w-[20ch] rounded-lg bg-background/80 px-3 py-2 text-balance text-[26px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[34px]">
            Replays, cost caps and a quieter inbox
          </h3>
          <div className="flex flex-wrap gap-2">
            <Button>Read the notes</Button>
            <Button variant="secondary">Subscribe</Button>
          </div>
        </div>
      </GrainGradient>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl aria-label="Shape" size="sm" value={shape} onValueChange={(v) => setShape(v as GrainShape)} options={GRAIN_SHAPES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))} />
          </PanelRow>
          <PanelRow label="Palette">
            <SegmentedControl
              aria-label="Palette"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as keyof typeof PALETTES)}
              options={[
                { value: "theme", label: "Theme" },
                { value: "ocean", label: "Ocean" },
                { value: "ember", label: "Ember" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Softness">
            <div className="w-48">
              <Slider aria-label="Softness" value={softness} onValueChange={setSoftness} min={0} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Intensity">
            <div className="w-48">
              <Slider aria-label="Intensity" value={intensity} onValueChange={setIntensity} min={0} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Noise">
            <div className="w-48">
              <Slider aria-label="Noise" value={noise} onValueChange={setNoise} min={0} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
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
