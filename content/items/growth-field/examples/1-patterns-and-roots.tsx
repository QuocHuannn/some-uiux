"use client";

import { useState } from "react";
import { GrowthField, type GrowthPattern, type GrowthRoots } from "@/components/ui/some-uiux/blocks/backgrounds/growth-field";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Patterns and roots";
export const flush = true;

const cap = (v: string) => v[0].toUpperCase() + v.slice(1);

export default function PatternsAndRootsExample() {
  const [pattern, setPattern] = useState<GrowthPattern>("worms");
  const [roots, setRoots] = useState<GrowthRoots>("edges");
  const [scale, setScale] = useState(1.1);
  const [seed, setSeed] = useState(3);
  return (
    <>
      <GrowthField pattern={pattern} roots={roots} scale={scale} seed={seed} color="foreground" intensity={0.7} className="w-full bg-background">
        <div className="grid min-h-[23rem] place-items-center px-6 py-14 text-center">
          <div>
            <p className="text-[52px] leading-none font-semibold tracking-[-0.035em] tabular-nums">41 days</p>
            <p className="mx-auto mt-3 max-w-[30ch] text-[15px] leading-relaxed text-muted-foreground">since the culture was started. It is fed again on Thursday.</p>
          </div>
        </div>
      </GrowthField>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pattern">
            <SegmentedControl aria-label="Pattern" size="sm" value={pattern} onValueChange={(v) => setPattern(v as GrowthPattern)} options={["coral", "worms", "spots"].map((v) => ({ value: v, label: cap(v) }))} />
          </PanelRow>
          <PanelRow label="Roots">
            <SegmentedControl aria-label="Roots" size="sm" value={roots} onValueChange={(v) => setRoots(v as GrowthRoots)} options={["corners", "bottom", "edges", "everywhere"].map((v) => ({ value: v, label: cap(v) }))} />
          </PanelRow>
          <PanelRow label="Scale">
            <div className="w-48">
              <Slider aria-label="Scale" size="sm" value={scale} onValueChange={setScale} min={0.6} max={3} step={0.1} formatValue={(v) => `${v.toFixed(1)}×`} />
            </div>
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" onClick={() => setSeed((n) => n + 1)}>
            Grow again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
