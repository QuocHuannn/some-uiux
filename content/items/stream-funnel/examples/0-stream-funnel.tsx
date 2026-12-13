"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StreamFunnel, type StreamFunnelPalette } from "@/components/ui/some-uiux/stream-funnel/stream-funnel";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Stream Funnel";

const STAGES = [
  { key: "pricing", label: "Visited pricing", count: 12400 },
  { key: "trial", label: "Started trial", count: 4800 },
  { key: "invite", label: "Invited a teammate", count: 2100 },
  { key: "paid", label: "Converted", count: 940 },
];

export default function Example() {
  const [surface, setSurface] = useState<"smooth" | "dither">("smooth");
  const [palette, setPalette] = useState<StreamFunnelPalette>("coral");
  const [flow, setFlow] = useState<"live" | "still">("live");
  return (
    <>
      <div className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card px-5 py-7 shadow-xs sm:px-8 sm:pb-10">
        <StreamFunnel stages={STAGES} surface={surface} palette={palette} paused={flow === "still"} label="Self-serve pricing conversion funnel" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Surface">
            <SegmentedControl aria-label="Surface" size="sm" value={surface} onValueChange={(v) => setSurface(v as "smooth" | "dither")} options={[{ value: "smooth", label: "Smooth" }, { value: "dither", label: "Dither" }]} />
          </PanelRow>
          <PanelRow label="Palette">
            <SegmentedControl
              aria-label="Palette"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as StreamFunnelPalette)}
              options={[
                { value: "coral", label: "Coral" },
                { value: "editorial", label: "Editorial" },
                { value: "cobalt", label: "Cobalt" },
                { value: "emerald", label: "Emerald" },
                { value: "mono", label: "Mono" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Flow">
            <SegmentedControl aria-label="Flow" size="sm" value={flow} onValueChange={(v) => setFlow(v as "live" | "still")} options={[{ value: "live", label: "Live" }, { value: "still", label: "Still" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
