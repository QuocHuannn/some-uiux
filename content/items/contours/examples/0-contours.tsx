"use client";

import { useState } from "react";
import { Contours } from "@/components/ui/some-uiux/blocks/backgrounds/contours";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Contours";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
const SPEED = { "1": 1, "2": 2, "0": 0 } as const;
const MASKS: BgMask[] = ["radial", "top", "bottom", "edges", "none"];
const FOCI: BgFocus[] = ["center", "band", "none"];
const COLOURS: { value: string; label: string; swatch: string }[] = [
  { value: "foreground", label: "Foreground", swatch: "var(--foreground)" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "#10b981", label: "#10B981", swatch: "#10b981" },
];
const SPACING = { "tight": 0.035, "default": 0.055, "wide": 0.09 } as const;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function ContoursExample() {
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState<keyof typeof SPEED>("1");
  const [mask, setMask] = useState<BgMask>("radial");
  const [focus, setFocus] = useState<BgFocus>("center");
  const [colour, setColour] = useState(0);
  const [spacing, setSpacing] = useState<keyof typeof SPACING>("default");
  const [paused, setPaused] = useState(false);

  return (
    <>
      <Contours
        density={density}
        speed={SPEED[speed]}
        mask={mask}
        focus={focus}
        color={COLOURS[colour].value}
        spacing={SPACING[spacing]}
        paused={paused}
        className="w-full bg-background"
      >
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Chart the route before the climb</h3>
          <p className="max-w-[46ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Height lines rise and settle behind the copy, every fifth one a touch heavier.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Start a run</Button>
            <Button variant="secondary">Read the docs</Button>
          </div>
        </div>
      </Contours>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={(v) => setSpeed(v as typeof speed)} options={[{ value: "1", label: "1×" }, { value: "2", label: "2×" }, { value: "0", label: "Still" }]} />
          </PanelRow>
          <PanelRow label="Mask">
            <SegmentedControl aria-label="Mask" size="sm" value={mask} onValueChange={(v) => setMask(v as BgMask)} options={MASKS.map((m) => ({ value: m, label: cap(m) }))} />
          </PanelRow>
          <PanelRow label="Focus">
            <SegmentedControl aria-label="Focus" size="sm" value={focus} onValueChange={(v) => setFocus(v as BgFocus)} options={FOCI.map((f) => ({ value: f, label: cap(f) }))} />
          </PanelRow>
          <PanelRow label="Colour">
            <div role="group" aria-label="Colour" className="flex items-center gap-2.5">
              {COLOURS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={colour === i}
                  onClick={() => setColour(i)}
                  className={`grid size-6 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${colour === i ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          </PanelRow>
          <PanelRow label="Spacing">
            <SegmentedControl aria-label="Spacing" size="sm" value={spacing} onValueChange={(v) => setSpacing(v as typeof spacing)} options={[{ value: "tight", label: "Tight" }, { value: "default", label: "Default" }, { value: "wide", label: "Wide" }]} />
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
