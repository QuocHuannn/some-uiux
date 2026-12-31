"use client";

import { useState } from "react";
import { ScoopCard, type ScoopSide } from "@/components/ui/some-uiux/scoop-card/scoop-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "On any edge";
export const flush = true;

const PAD: Record<ScoopSide, string> = {
  top: "pt-[calc(var(--su-scoop-depth)+16px)]",
  bottom: "pb-[calc(var(--su-scoop-depth)+16px)]",
  start: "ps-[calc(var(--su-scoop-depth)+18px)]",
  end: "pe-[calc(var(--su-scoop-depth)+18px)]",
};

export default function OnAnyEdgeExample() {
  const [side, setSide] = useState<ScoopSide>("start");
  const [position, setPosition] = useState(50);
  const [sink, setSink] = useState(50);
  return (
    <>
      <div className="grid min-h-[320px] place-items-center px-5 py-10">
        <div className="w-full max-w-md">
          <ScoopCard
            side={side}
            position={position / 100}
            sink={sink / 100}
            size={88}
            radius={24}
            fillet={16}
            object={
              // eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js
              <img src="/demo/team/freya-holm.jpg" alt="Freya Holm" className="object-cover" />
            }
            className={cn("min-h-[190px] p-6", PAD[side])}
          >
            <p className="text-[12px] text-muted-foreground">Your host</p>
            <h3 className="mt-0.5 text-[18px] font-semibold tracking-tight">Freya Holm</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-pretty text-muted-foreground">Runs the pottery nights and knows which kiln is warm. Ask her about glazes.</p>
            <p className="mt-3 text-[13px] font-medium">Usually answers within an hour</p>
          </ScoopCard>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Edge">
            <SegmentedControl
              aria-label="Edge"
              size="sm"
              value={side}
              onValueChange={(v) => setSide(v as ScoopSide)}
              options={[
                { value: "top", label: "Top" },
                { value: "end", label: "End" },
                { value: "bottom", label: "Bottom" },
                { value: "start", label: "Start" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Along the edge">
            <Slider aria-label="Along the edge" className="w-56" min={0} max={100} value={position} onValueChange={setPosition} />
          </PanelRow>
          <PanelRow label="How deep">
            <Slider aria-label="How deep" className="w-56" min={20} max={90} value={sink} onValueChange={setSink} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
