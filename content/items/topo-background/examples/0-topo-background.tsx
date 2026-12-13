"use client";

import { useState } from "react";
import { TopoBackground } from "@/components/ui/some-uiux/topo-background/topo-background";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Topo Background";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
const MASKS: BgMask[] = ["edges", "radial", "top", "bottom", "none"];
const FOCI: BgFocus[] = ["none", "center", "band"];
const COLOURS = [
  { value: "foreground", label: "Foreground", swatch: "var(--foreground)" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "chart-3", label: "Chart 3", swatch: "var(--chart-3)" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function TopoBackgroundExample() {
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState("1");
  const [mask, setMask] = useState<BgMask>("edges");
  const [focus, setFocus] = useState<BgFocus>("none");
  const [colour, setColour] = useState(0);
  const [labels, setLabels] = useState(true);
  const [interactive, setInteractive] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <TopoBackground density={density} speed={Number(speed)} mask={mask} focus={focus} color={COLOURS[colour].value} labels={labels} interactive={interactive} paused={paused} className="w-full bg-background">
        <div className="flex min-h-[26rem] flex-col items-center justify-center gap-4 px-6 py-16 text-center sm:min-h-[30rem]">
          <h3 className="max-w-[18ch] text-balance text-[30px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[40px]">Find your footing</h3>
          <p className="max-w-[42ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">A living contour map. Move the pointer to raise a hill; click to send a ripple across it.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Map your evals</Button>
            <Button variant="secondary">Read the guide</Button>
          </div>
        </div>
      </TopoBackground>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={[{ value: "1", label: "1×" }, { value: "3", label: "3×" }, { value: "0", label: "Still" }]} />
          </PanelRow>
          <PanelRow label="Mask">
            <SegmentedControl aria-label="Mask" size="sm" value={mask} onValueChange={(v) => setMask(v as BgMask)} options={MASKS.map((m) => ({ value: m, label: cap(m) }))} />
          </PanelRow>
          <PanelRow label="Focus">
            <SegmentedControl aria-label="Focus" size="sm" value={focus} onValueChange={(v) => setFocus(v as BgFocus)} options={FOCI.map((f) => ({ value: f, label: cap(f) }))} />
          </PanelRow>
          <PanelRow label="Colour">
            <div role="radiogroup" aria-label="Colour" className="flex items-center gap-3.5 py-[3px] pl-1">
              {COLOURS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  role="radio"
                  aria-checked={colour === i}
                  aria-label={c.label}
                  onClick={() => setColour(i)}
                  className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] outline-offset-[3px] aria-checked:outline-2 aria-checked:outline-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  style={{ background: c.swatch }}
                />
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={labels} className={labels ? PRESSED : UNPRESSED} onClick={() => setLabels((v) => !v)}>
            Elevations
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={interactive} className={interactive ? PRESSED : UNPRESSED} onClick={() => setInteractive((v) => !v)}>
            Hill and ripple
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
