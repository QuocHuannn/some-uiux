"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WaveReveal, type WaveFront } from "@/components/ui/some-uiux/wave-reveal/wave-reveal";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Wave Reveal";
export const flush = true;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export default function WaveRevealExample() {
  const [live, setLive] = useState(false);
  const [front, setFront] = useState<WaveFront>("rise");

  return (
    <>
      <div className="flex min-h-[26rem] items-center justify-center px-4 py-10">
        <WaveReveal view={live ? "live" : "draft"} front={front} className="w-full max-w-[320px] rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
          {live ? (
            <div className="flex flex-col gap-5 p-5">
              <div className="flex flex-col items-center gap-2 pt-2 text-center">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                </span>
                <p className="text-[15px] font-semibold">Your garden journal is live</p>
                <p className="text-[13px] text-muted-foreground">fernhollow.example/journal</p>
              </div>
              <dl className="divide-y divide-border rounded-xl border text-[13px]">
                <Row label="Pages" value="18" />
                <Row label="Built in" value="41 s" />
                <Row label="Region" value="Closest to readers" />
              </dl>
              <Button variant="secondary" onClick={() => setLive(false)}>
                Back to draft
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-5 p-5">
              <div className="flex flex-col items-center gap-2 pt-2 text-center">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-muted text-foreground">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                    <path d="M8 11V3M5 6l3-3 3 3M3 13h10" />
                  </svg>
                </span>
                <p className="text-[15px] font-semibold">Publish garden journal</p>
                <p className="text-[13px] text-muted-foreground">18 pages, 3 changed since last time</p>
              </div>
              <dl className="divide-y divide-border rounded-xl border text-[13px]">
                <Row label="Visibility" value="Public" />
                <Row label="Domain" value="fernhollow.example" />
                <Row label="Last publish" value="6 days ago" />
              </dl>
              <Button onClick={() => setLive(true)}>Publish</Button>
            </div>
          )}
        </WaveReveal>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Front">
            <SegmentedControl
              aria-label="Front"
              size="sm"
              value={front}
              onValueChange={(v) => setFront(v as WaveFront)}
              options={[
                { value: "rise", label: "Rise" },
                { value: "sweep", label: "Sweep" },
                { value: "ring", label: "Ring" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
