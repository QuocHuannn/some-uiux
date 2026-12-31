"use client";

import { useState } from "react";
import { DepthPhoto } from "@/components/ui/some-uiux/depth-photo/depth-photo";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Tune the depth";
export const flush = true;

type Input = "auto" | "scroll" | "none";
const percent = (v: number) => `${Math.round(v * 100)}%`;

export default function TuneTheDepthExample() {
  const [strength, setStrength] = useState(0.7);
  const [pivot, setPivot] = useState(0.5);
  const [side, setSide] = useState(0.6);
  const [input, setInput] = useState<Input>("auto");
  const [map, setMap] = useState(false);

  return (
    <>
      <div className="px-4 py-6 sm:px-8 sm:py-8">
        <DepthPhoto
          src="/demo/workspace/kitchen-table.webp"
          depthSrc="/demo/workspace/kitchen-table-depth.webp"
          alt="A bowl of fruit on a kitchen table"
          strength={strength}
          pivot={pivot}
          input={input}
          view={input === "none" ? [side, 0] : undefined}
          showDepth={map}
          className="mx-auto max-w-[620px]"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Moved by">
            <SegmentedControl
              aria-label="Moved by"
              size="sm"
              value={input}
              onValueChange={(v) => setInput(v as Input)}
              options={[
                { value: "auto", label: "Pointer" },
                { value: "scroll", label: "Scroll" },
                { value: "none", label: "Slider" },
              ]}
            />
          </PanelRow>
          {input === "none" ? (
            <PanelRow label="Stand at">
              <div className="w-48">
                <Slider aria-label="Stand at" size="sm" value={side} onValueChange={setSide} min={-1} max={1} step={0.05} formatValue={(v) => v.toFixed(2)} />
              </div>
            </PanelRow>
          ) : null}
          <PanelRow label="Strength">
            <div className="w-48">
              <Slider aria-label="Strength" size="sm" value={strength} onValueChange={setStrength} min={0} max={1} step={0.05} formatValue={percent} />
            </div>
          </PanelRow>
          <PanelRow label="Still at">
            <div className="w-48">
              <Slider aria-label="Still at" size="sm" value={pivot} onValueChange={setPivot} min={0} max={1} step={0.05} formatValue={percent} />
            </div>
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={map} className={map ? PRESSED : UNPRESSED} onClick={() => setMap((m) => !m)}>
            Show depth map
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
