"use client";

import { useState } from "react";
import { LiquidMetal, LIQUID_METAL_SHAPES, type LiquidMetalShape } from "@/components/ui/some-uiux/liquid-metal/liquid-metal";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Liquid Metal";
export const flush = true;

const TINTS = { chrome: "#ffffff", theme: "chart-1", gold: "chart-4" } as const;

export default function LiquidMetalExample() {
  const [shape, setShape] = useState<LiquidMetalShape>("stack");
  const [tint, setTint] = useState<keyof typeof TINTS>("chrome");
  const [repetition, setRepetition] = useState(2);
  const [dispersion, setDispersion] = useState(0.3);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div className="grid min-h-[24rem] place-items-center gap-6 px-6 py-12 text-center sm:min-h-[28rem]">
        <LiquidMetal shape={shape} tint={TINTS[tint]} repetition={repetition} dispersion={dispersion} paused={paused} scale={0.8} className="size-56 sm:size-64" />
        <div className="grid gap-2">
          <h3 className="text-balance text-[24px] leading-tight font-semibold tracking-[-0.02em] sm:text-[30px]">Version 1.0 is here</h3>
          <p className="mx-auto max-w-[42ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">One install command per piece, every piece tested in light and dark.</p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as LiquidMetalShape)}
              options={LIQUID_METAL_SHAPES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))}
            />
          </PanelRow>
          <PanelRow label="Tint">
            <SegmentedControl
              aria-label="Tint"
              size="sm"
              value={tint}
              onValueChange={(v) => setTint(v as keyof typeof TINTS)}
              options={[
                { value: "chrome", label: "Chrome" },
                { value: "theme", label: "Theme" },
                { value: "gold", label: "Gold" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Stripes">
            <div className="w-48">
              <Slider aria-label="Stripes" value={repetition} onValueChange={setRepetition} min={1} max={8} step={0.5} />
            </div>
          </PanelRow>
          <PanelRow label="Dispersion">
            <div className="w-48">
              <Slider aria-label="Dispersion" value={dispersion} onValueChange={setDispersion} min={0} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
            </div>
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
