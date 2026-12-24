"use client";

import { useState } from "react";
import { IsometricGrid, type IsoVariant } from "@/components/ui/some-uiux/isometric-grid/isometric-grid";
import type { BgFocus } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Isometric Grid";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
const FOCI: BgFocus[] = ["center", "band", "none"];
const ACCENTS = [
  { value: "var(--su-brand, var(--chart-1))", label: "Default", swatch: "var(--su-brand, var(--chart-1))" },
  { value: "chart-3", label: "Chart 3", swatch: "var(--chart-3)" },
  { value: "#f97316", label: "#F97316", swatch: "#f97316" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function IsometricGridExample() {
  const [variant, setVariant] = useState<IsoVariant>("lines");
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [blocks, setBlocks] = useState("6");
  const [focus, setFocus] = useState<BgFocus>("center");
  const [accent, setAccent] = useState(0);
  const [rotate, setRotate] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <IsometricGrid
        variant={variant}
        density={density}
        blocks={Number(blocks)}
        lit={2}
        focus={focus}
        accent={ACCENTS[accent].value}
        rotate={rotate}
        paused={paused}
        className="w-full bg-background"
      >
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Build agents on solid ground</h3>
          <p className="max-w-[46ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Typed tools, versioned prompts and a test suite for every run, stacked one block at a time.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Start building</Button>
            <Button variant="secondary">See the architecture</Button>
          </div>
        </div>
      </IsometricGrid>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as IsoVariant)}
              options={[
                { value: "lines", label: "Lines" },
                { value: "triangles", label: "Triangles" },
                { value: "dots", label: "Dots" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
          <PanelRow label="Blocks">
            <SegmentedControl
              aria-label="Blocks"
              size="sm"
              value={blocks}
              onValueChange={setBlocks}
              options={[
                { value: "0", label: "None" },
                { value: "6", label: "6" },
                { value: "12", label: "12" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Focus">
            <SegmentedControl aria-label="Focus" size="sm" value={focus} onValueChange={(v) => setFocus(v as BgFocus)} options={FOCI.map((f) => ({ value: f, label: cap(f) }))} />
          </PanelRow>
          <PanelRow label="Accent">
            <div role="group" aria-label="Accent" className="flex items-center gap-2.5">
              {ACCENTS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={accent === i}
                  onClick={() => setAccent(i)}
                  className={`grid size-6 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${accent === i ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={rotate} className={rotate ? PRESSED : UNPRESSED} onClick={() => setRotate((r) => !r)}>
            Move blocks
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
