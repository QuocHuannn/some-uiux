"use client";

import { useState } from "react";
import { HeroGlobe } from "@/components/ui/some-uiux/hero-globe/hero-globe";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { REGIONS } from "./regions";

export const title = "Hero Globe";

export default function HeroGlobeExample() {
  const [spin, setSpin] = useState(true);
  const [labels, setLabels] = useState(true);
  const [dots, setDots] = useState(14000);

  return (
    <div className="mx-auto w-full max-w-[440px] py-2">
      <HeroGlobe
        markers={REGIONS}
        labels={labels}
        speed={spin ? 8 : 0}
        dots={dots}
        markerColor="var(--chart-1)"
        glowColor="color-mix(in oklab, var(--chart-1) 32%, transparent)"
        label="Inference regions"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Auto-spin">
            <Switch aria-label="Auto-spin" checked={spin} onCheckedChange={setSpin} />
          </PanelRow>
          <PanelRow label="Labels">
            <Switch aria-label="Labels" checked={labels} onCheckedChange={setLabels} />
          </PanelRow>
          <PanelRow label="Dots">
            <div className="flex items-center gap-3">
              <Slider size="sm" aria-label="Dots" min={4000} max={30000} step={2000} value={dots} onValueChange={setDots} className="w-40" />
              <span className="w-12 text-[12px] text-muted-foreground tabular-nums">{(dots / 1000).toFixed(0)}k</span>
            </div>
          </PanelRow>
        </PanelControls>
        <p className="text-center text-[12px] text-muted-foreground">Drag the globe, or focus it and use the arrow keys</p>
      </ExamplePanel>
    </div>
  );
}
