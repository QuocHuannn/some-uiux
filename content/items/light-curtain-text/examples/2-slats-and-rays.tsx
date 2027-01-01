"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { LightCurtainText, type LightCurtainTextHandle } from "@/components/ui/some-uiux/light-curtain-text/light-curtain-text";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Slats and rays";
export const flush = true;

const LIGHTS: Record<string, readonly [string, string] | undefined> = {
  theme: undefined,
  dawn: ["var(--chart-5)", "var(--chart-4)"],
  sea: ["var(--chart-3)", "var(--chart-1)"],
};

export default function SlatsAndRaysExample() {
  const headline = useRef<LightCurtainTextHandle>(null);
  const [slat, setSlat] = useState("auto");
  const [rays, setRays] = useState(1);
  const [duration, setDuration] = useState(1500);
  const [light, setLight] = useState("theme");
  return (
    <>
      <div className="grid min-h-[20rem] place-items-center px-6 pt-24 pb-12 text-center">
        <LightCurtainText ref={headline} as="h3" slat={slat === "auto" ? undefined : Number(slat)} rays={rays} duration={duration} colors={LIGHTS[light]} className="text-[clamp(3rem,12vw,7rem)] leading-none font-semibold tracking-[-0.045em]">
          Let it <em>in</em>
        </LightCurtainText>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Slats">
            <SegmentedControl aria-label="Slats" size="sm" value={slat} onValueChange={(v) => setSlat(v)} options={[{ value: "auto", label: "By size" }, { value: "3", label: "3 px" }, { value: "8", label: "8 px" }, { value: "16", label: "16 px" }]} />
          </PanelRow>
          <PanelRow label="Light">
            <SegmentedControl aria-label="Light" size="sm" value={light} onValueChange={(v) => setLight(v)} options={[{ value: "theme", label: "Theme" }, { value: "dawn", label: "Dawn" }, { value: "sea", label: "Sea" }]} />
          </PanelRow>
          <PanelRow label="Rays">
            <div className="w-48">
              <Slider aria-label="Rays" size="sm" value={rays} onValueChange={setRays} min={0} max={2} step={0.1} formatValue={(v) => v.toFixed(1)} />
            </div>
          </PanelRow>
          <PanelRow label="Duration">
            <div className="w-48">
              <Slider aria-label="Duration" size="sm" value={duration} onValueChange={setDuration} min={600} max={4000} step={100} formatValue={(v) => `${(v / 1000).toFixed(1)} s`} />
            </div>
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" onClick={() => headline.current?.play()}>
            Let the light through
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
