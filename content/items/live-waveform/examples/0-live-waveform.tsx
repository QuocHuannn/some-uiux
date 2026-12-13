"use client";

import { useState } from "react";
import { LiveWaveform, useMicrophone } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Live Waveform";
export const flush = true;

type Phase = "idle" | "listening" | "processing";

export default function LiveWaveformExample() {
  const [phase, setPhase] = useState<Phase>("listening");
  const mic = useMicrophone();
  const live = mic.status === "live";
  const source = { stream: mic.stream, simulate: !live };
  const active = phase === "listening";
  const processing = phase === "processing";

  return (
    <>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-10 sm:px-8">
        <section className="rounded-2xl border bg-card p-4">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h3 className="text-[13px] font-medium">Static</h3>
            <span className="text-[12px] text-muted-foreground">Mirrored round the middle</span>
          </div>
          <LiveWaveform {...source} active={active} processing={processing} mode="static" height={72} barWidth={3} barGap={2} label="Microphone level" className="text-foreground" />
        </section>
        <section className="rounded-2xl border bg-card p-4">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h3 className="text-[13px] font-medium">Scrolling</h3>
            <span className="text-[12px] text-muted-foreground">The last few seconds, right to left</span>
          </div>
          <LiveWaveform {...source} active={active} processing={processing} mode="scrolling" height={72} barWidth={3} barGap={2} label="Microphone level over time" className="text-[color:var(--su-accent,var(--primary))]" />
        </section>
        <p role="status" className="min-h-5 text-center text-[12.5px] text-muted-foreground">
          {mic.error ?? (live ? "Following your microphone. Nothing is recorded or sent." : "Simulated voice. Use your microphone to see your own level.")}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={phase}
              onValueChange={(v) => setPhase(v as Phase)}
              options={[
                { value: "idle", label: "Idle" },
                { value: "listening", label: "Listening" },
                { value: "processing", label: "Processing" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" loading={mic.status === "requesting"} onClick={() => (live ? mic.stop() : void mic.start())}>
            {live ? "Stop my microphone" : "Use my microphone"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
