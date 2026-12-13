"use client";

import { useState } from "react";
import { LeafShadow, type LeafShadowVariant } from "@/components/ui/some-uiux/blocks/backgrounds/leaf-shadow";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Leaf Shadow";
export const flush = true;

const VARIANTS: LeafShadowVariant[] = ["grass","crayon","pastel","meadow","paper"];
const EDGES = ["bleed","organic"] as const;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function LeafShadowExample() {
  const [variant, setVariant] = useState<LeafShadowVariant>("grass");
  const [wind, setWind] = useState(1);
  const [density, setDensity] = useState(0.58);
  const [softness, setSoftness] = useState(0.55);
  const [edge, setEdge] = useState<(typeof EDGES)[number]>("bleed");

  const [paused, setPaused] = useState(false);

  return (
    <>
      <LeafShadow variant={variant} wind={wind} density={density} softness={softness} edge={edge} paused={paused} focus="center" className="w-full">
        <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 px-6 py-16 text-center sm:min-h-[28rem]">
          <h3 className="max-w-[16ch] text-balance text-[30px] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[40px]">Shade under the old trees</h3>
          <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-foreground/80">Sun breaks through a moving canopy. Move the pointer to part the leaves, click for a gust.</p>
          <div className="mt-2">
            <Button>Take a walk</Button>
          </div>
        </div>
      </LeafShadow>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl aria-label="Variant" size="sm" value={variant} onValueChange={(v) => setVariant(v as LeafShadowVariant)} options={VARIANTS.map((v) => ({ value: v, label: cap(v) }))} />
          </PanelRow>
          <PanelRow label="Wind">
            <div className="w-48">
              <Slider aria-label="Wind" size="sm" value={wind} onValueChange={setWind} min={0} max={2} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Canopy">
            <div className="w-48">
              <Slider aria-label="Canopy" size="sm" value={density} onValueChange={setDensity} min={0.2} max={1} step={0.01} formatValue={(v) => `${Math.round(v * 100)}%`} />
            </div>
          </PanelRow>
          <PanelRow label="Softness">
            <div className="w-48">
              <Slider aria-label="Softness" size="sm" value={softness} onValueChange={setSoftness} min={0} max={1} step={0.01} formatValue={(v) => `${Math.round(v * 100)}%`} />
            </div>
          </PanelRow>
          <PanelRow label="Edge">
            <SegmentedControl aria-label="Edge" size="sm" value={edge} onValueChange={(v) => setEdge(v as typeof edge)} options={EDGES.map((e) => ({ value: e, label: cap(e) }))} />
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
