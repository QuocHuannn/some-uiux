"use client";

import { useState } from "react";
import { WindowBlinds, type WindowBlindsVariant } from "@/components/ui/some-uiux/blocks/backgrounds/window-blinds";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Window Blinds";
export const flush = true;

const VARIANTS: WindowBlindsVariant[] = ["golden","morning","dusk","paper"];
const EDGES = ["none","organic"] as const;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function WindowBlindsExample() {
  const [variant, setVariant] = useState<WindowBlindsVariant>("golden");
  const [openness, setOpenness] = useState(0.58);
  const [softness, setSoftness] = useState(0.55);
  const [angle, setAngle] = useState(24);
  const [edge, setEdge] = useState<(typeof EDGES)[number]>("none");
  const [dust, setDust] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <WindowBlinds variant={variant} openness={openness} softness={softness} angle={angle} edge={edge} dust={dust} paused={paused} focus="center" className="w-full">
        <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 px-6 py-16 text-center sm:min-h-[28rem]">
          <h3 className="max-w-[16ch] text-balance text-[30px] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[40px]">Slow light on a quiet wall</h3>
          <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-foreground/80">Sun falls through tilted slats onto plaster. Move the pointer to tilt them, click to send a breeze.</p>
          <div className="mt-2">
            <Button>Open the studio</Button>
          </div>
        </div>
      </WindowBlinds>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl aria-label="Variant" size="sm" value={variant} onValueChange={(v) => setVariant(v as WindowBlindsVariant)} options={VARIANTS.map((v) => ({ value: v, label: cap(v) }))} />
          </PanelRow>
          <PanelRow label="Openness">
            <div className="w-48">
              <Slider aria-label="Openness" size="sm" value={openness} onValueChange={setOpenness} min={0.15} max={0.9} step={0.01} formatValue={(v) => `${Math.round(v * 100)}%`} />
            </div>
          </PanelRow>
          <PanelRow label="Softness">
            <div className="w-48">
              <Slider aria-label="Softness" size="sm" value={softness} onValueChange={setSoftness} min={0} max={1} step={0.01} formatValue={(v) => `${Math.round(v * 100)}%`} />
            </div>
          </PanelRow>
          <PanelRow label="Angle">
            <div className="w-48">
              <Slider aria-label="Angle" size="sm" value={angle} onValueChange={setAngle} min={-45} max={45} step={1} formatValue={(v) => `${v}°`} />
            </div>
          </PanelRow>
          <PanelRow label="Edge">
            <SegmentedControl aria-label="Edge" size="sm" value={edge} onValueChange={(v) => setEdge(v as typeof edge)} options={EDGES.map((e) => ({ value: e, label: cap(e) }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={dust} className={dust ? PRESSED : UNPRESSED} onClick={() => setDust((v) => !v)}>
            Dust
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
