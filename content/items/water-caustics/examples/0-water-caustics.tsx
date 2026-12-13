"use client";

import { useState } from "react";
import { WaterCaustics, type WaterCausticsVariant } from "@/components/ui/some-uiux/blocks/backgrounds/water-caustics";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Water Caustics";
export const flush = true;

const VARIANTS: WaterCausticsVariant[] = ["shallow","pool","onsen","paper"];
const EDGES = ["none","organic"] as const;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function WaterCausticsExample() {
  const [variant, setVariant] = useState<WaterCausticsVariant>("shallow");
  const [clarity, setClarity] = useState(0.62);
  const [dispersion, setDispersion] = useState(0.45);
  const [scale, setScale] = useState(1);
  const [edge, setEdge] = useState<(typeof EDGES)[number]>("none");

  const [paused, setPaused] = useState(false);

  return (
    <>
      <WaterCaustics variant={variant} clarity={clarity} dispersion={dispersion} scale={scale} edge={edge} paused={paused} focus="center" className="w-full">
        <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 px-6 py-16 text-center sm:min-h-[28rem]">
          <h3 className="max-w-[16ch] text-balance text-[30px] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[40px]">Afternoon light through still water</h3>
          <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-foreground/80">Caustic lines drift over a sunlit bed. Click anywhere to drop a ripple into the surface.</p>
          <div className="mt-2">
            <Button>Explore surfaces</Button>
          </div>
        </div>
      </WaterCaustics>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl aria-label="Variant" size="sm" value={variant} onValueChange={(v) => setVariant(v as WaterCausticsVariant)} options={VARIANTS.map((v) => ({ value: v, label: cap(v) }))} />
          </PanelRow>
          <PanelRow label="Clarity">
            <div className="w-48">
              <Slider aria-label="Clarity" size="sm" value={clarity} onValueChange={setClarity} min={0} max={1} step={0.01} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Dispersion">
            <div className="w-48">
              <Slider aria-label="Dispersion" size="sm" value={dispersion} onValueChange={setDispersion} min={0} max={1} step={0.01} formatValue={(v) => v.toFixed(2)} />
            </div>
          </PanelRow>
          <PanelRow label="Scale">
            <div className="w-48">
              <Slider aria-label="Scale" size="sm" value={scale} onValueChange={setScale} min={0.5} max={2} step={0.05} formatValue={(v) => `${v.toFixed(1)}x`} />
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
