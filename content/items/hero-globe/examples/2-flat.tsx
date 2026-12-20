"use client";

import { useState } from "react";
import { HeroGlobe } from "@/components/ui/some-uiux/hero-globe/hero-globe";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { REGIONS } from "./regions";

export const title = "Flat";

export default function FlatGlobeExample() {
  const [shading, setShading] = useState(0);
  const [fade, setFade] = useState(30);

  return (
    <div className="mx-auto w-full max-w-[440px] py-2">
      {/* An opaque body and quieter dots: the flat look reads as a printed badge rather than a lit object. */}
      <HeroGlobe
        markers={REGIONS}
        shading={shading / 100}
        dotFade={fade / 100}
        surfaceColor="var(--muted)"
        dotColor="color-mix(in oklab, var(--foreground) 42%, transparent)"
        markerColor="var(--chart-2)"
        label="Inference regions"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shading">
            <div className="flex items-center gap-3">
              <Slider size="sm" aria-label="Shading" min={0} max={100} step={10} value={shading} onValueChange={setShading} className="w-40" />
              <span className="w-12 text-[12px] text-muted-foreground tabular-nums">{shading}%</span>
            </div>
          </PanelRow>
          <PanelRow label="Edge fade">
            <div className="flex items-center gap-3">
              <Slider size="sm" aria-label="Edge fade" min={0} max={60} step={5} value={fade} onValueChange={setFade} className="w-40" />
              <span className="w-12 text-[12px] text-muted-foreground tabular-nums">{fade}%</span>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
