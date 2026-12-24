"use client";

import { useState } from "react";
import { DotLens } from "@/components/ui/some-uiux/blocks/backgrounds/dot-lens";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Dot Lens";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
const SPEED = { "1": 1, "2": 2, "0": 0 } as const;
const MASKS: BgMask[] = ["radial", "top", "bottom", "edges", "none"];
const FOCI: BgFocus[] = ["center", "band", "none"];
const TINTS: { value: string; label: string; swatch: string }[] = [
  { value: "var(--su-brand, var(--chart-1))", label: "Default", swatch: "var(--su-brand, var(--chart-1))" },
  { value: "chart-3", label: "Chart 3", swatch: "var(--chart-3)" },
  { value: "#f97316", label: "#F97316", swatch: "#f97316" },
];
const LENS = { "100": 100, "140": 140, "200": 200 } as const;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function DotLensExample() {
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState<keyof typeof SPEED>("1");
  const [mask, setMask] = useState<BgMask>("radial");
  const [focus, setFocus] = useState<BgFocus>("center");
  const [tint, setTint] = useState(0);
  const [lens, setLens] = useState<keyof typeof LENS>("140");
  const [ripple, setRipple] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <DotLens
        density={density}
        speed={SPEED[speed]}
        mask={mask}
        focus={focus}
        activeColor={TINTS[tint].value}
        radius={LENS[lens]}
        ripple={ripple}
        paused={paused}
        className="w-full bg-background"
      >
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <p className="rounded-full border border-border bg-background/80 px-3 py-1 text-[12.5px] font-medium text-muted-foreground">Field notes · issue 12</p>
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Small details, seen up close</h3>
          <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Point at the grid to bend it around you. Click or tap anywhere and a ring rolls out from that spot.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Read the issue</Button>
            <Button variant="secondary">Back issues</Button>
          </div>
        </div>
      </DotLens>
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
          <PanelRow label="Lens">
            <SegmentedControl aria-label="Lens" size="sm" value={lens} onValueChange={(v) => setLens(v as typeof lens)} options={[{ value: "100", label: "100px" }, { value: "140", label: "140px" }, { value: "200", label: "200px" }]} />
          </PanelRow>
          <PanelRow label="Tint">
            <div role="group" aria-label="Tint" className="flex items-center gap-2.5">
              {TINTS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={tint === i}
                  onClick={() => setTint(i)}
                  className={`grid size-6 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${tint === i ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={ripple} className={ripple ? PRESSED : UNPRESSED} onClick={() => setRipple((r) => !r)}>
            Rings
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
