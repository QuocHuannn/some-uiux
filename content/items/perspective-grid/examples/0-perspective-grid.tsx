"use client";

import { useState } from "react";
import { PerspectiveGrid } from "@/components/ui/some-uiux/blocks/backgrounds/perspective-grid";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Perspective Grid";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
const SPEED = { "1": 1, "2": 2, "0": 0 } as const;
const MASKS: BgMask[] = ["radial", "top", "bottom", "edges", "none"];
const FOCI: BgFocus[] = ["center", "band", "none"];
const COLOURS = [
  { value: "foreground", label: "Foreground", swatch: "var(--foreground)" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "#0ea5e9", label: "Sky", swatch: "#0ea5e9" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function PerspectiveGridExample() {
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState<keyof typeof SPEED>("1");
  const [mask, setMask] = useState<BgMask>("none");
  const [focus, setFocus] = useState<BgFocus>("center");
  const [color, setColor] = useState(COLOURS[0].value);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <PerspectiveGrid density={density} speed={SPEED[speed]} mask={mask} focus={focus} color={color} paused={paused} className="h-[416px] w-full">
        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
          <h3 className="text-[36px] leading-[1.1] font-semibold tracking-[-0.02em] text-foreground">
            From prompt
            <br />
            to production
          </h3>
          <p className="mt-4 text-[14.5px] text-muted-foreground">The floor runs toward you while the copy holds still.</p>
          <div className="mt-6 flex gap-2">
            <Button>Start a run</Button>
            <Button variant="secondary">
              Read the docs
            </Button>
          </div>
        </div>
      </PerspectiveGrid>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={(v) => setSpeed(v as typeof speed)}
              options={[
                { value: "1", label: "1×" },
                { value: "2", label: "2×" },
                { value: "0", label: "Still" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Mask">
            <SegmentedControl aria-label="Mask" size="sm" value={mask} onValueChange={(v) => setMask(v as BgMask)} options={MASKS.map((m) => ({ value: m, label: cap(m) }))} />
          </PanelRow>
          <PanelRow label="Focus">
            <SegmentedControl aria-label="Focus" size="sm" value={focus} onValueChange={(v) => setFocus(v as BgFocus)} options={FOCI.map((f) => ({ value: f, label: cap(f) }))} />
          </PanelRow>
          <PanelRow label="Colour">
            <div role="radiogroup" aria-label="Colour" className="flex items-center gap-3.5 py-[3px] pl-1">
              {COLOURS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={color === c.value}
                  aria-label={c.label}
                  onClick={() => setColor(c.value)}
                  className="size-5 rounded-full outline-offset-[3px] aria-checked:outline-2 aria-checked:outline-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  style={{ background: c.swatch }}
                />
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={`px-2.5 ${paused ? PRESSED : ""}`} onClick={() => setPaused((p) => !p)}>
            {paused ? "Play" : "Pause"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
