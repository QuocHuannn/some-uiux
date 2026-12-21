"use client";

import { useState } from "react";
import { FilmGradient, type FilmGradientPreset, type FilmGradientTone } from "@/components/ui/some-uiux/blocks/backgrounds/film-gradient";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Film Gradient";
export const flush = true;

const PRESETS: { value: FilmGradientPreset; label: string }[] = [
  { value: "halo", label: "Halo" },
  { value: "drape", label: "Drape" },
  { value: "veil", label: "Veil" },
  { value: "ribbon", label: "Ribbon" },
];

const TONES: { value: FilmGradientTone; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

export default function FilmGradientExample() {
  const [preset, setPreset] = useState<FilmGradientPreset>("halo");
  const [tone, setTone] = useState<FilmGradientTone>("dark");
  const [grain, setGrain] = useState(0.38);
  const [warp, setWarp] = useState(1);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <FilmGradient preset={preset} tone={tone} grain={grain} warp={warp} paused={paused} interactive className="w-full">
        <div className="flex min-h-[24rem] items-center justify-center px-5 py-14 sm:min-h-[28rem]">
          <div className="max-w-md rounded-2xl border border-border bg-background/85 p-6 text-center shadow-lg backdrop-blur-md">
            <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Thursday late screenings</p>
            <h3 className="mt-2 text-balance text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] sm:text-[30px]">Six short films about the hour before dawn</h3>
            <p className="mt-3 text-pretty text-[14px] leading-relaxed text-muted-foreground">One programme, 84 minutes, in the small hall at ten. Doors open twenty minutes early and the bar stays open after.</p>
            <div className="mt-5 flex justify-center">
              <Button>See the programme</Button>
            </div>
          </div>
        </div>
      </FilmGradient>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Preset">
            <SegmentedControl aria-label="Preset" size="sm" value={preset} onValueChange={(v) => setPreset(v as FilmGradientPreset)} options={PRESETS} />
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as FilmGradientTone)} options={TONES} />
          </PanelRow>
          <PanelRow label="Grain">
            <div className="w-48">
              <Slider aria-label="Grain" size="sm" value={grain} onValueChange={setGrain} min={0} max={1} step={0.02} formatValue={(v) => v.toFixed(2)} />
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
