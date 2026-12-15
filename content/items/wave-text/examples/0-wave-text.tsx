"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WaveText, type WaveTextHandle, type WaveTextVariant } from "@/components/ui/some-uiux/wave-text/wave-text";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Wave Text";

const Replay = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 8a5 5 0 1 0 1.46-3.54" />
    <path d="M3 2.5v3h3" />
  </svg>
);

export default function WaveTextExample() {
  const [variant, setVariant] = useState<WaveTextVariant>("wave");
  const wave = useRef<WaveTextHandle>(null);

  return (
    <>
      <div className="flex flex-col items-center gap-6 px-5 py-14 text-center">
        <WaveText ref={wave} as="h3" text="Ride the wave" variant={variant} className="text-[40px] leading-tight font-semibold tracking-tight sm:text-[52px]" />
        <p className="max-w-[36ch] text-[14px] text-muted-foreground">Move the pointer across the title. Entering sends a ripple through the line; moving along it pushes a swell.</p>
        <Button variant="secondary" size="sm" icon={<Replay />} onClick={() => wave.current?.play(0)}>
          Replay
        </Button>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as WaveTextVariant)}
              options={[
                { value: "wave", label: "Wave" },
                { value: "bounce", label: "Bounce" },
                { value: "scatter", label: "Scatter" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
