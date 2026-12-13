"use client";

import { useState } from "react";
import { SlideToRun, type SlideToRunPhase } from "@/components/ui/some-uiux/slide-to-run/slide-to-run";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Slide to Run";

type Variant = "ink" | "soft";
type Mode = "slide" | "hold";
type Tone = "primary" | "danger";

const STATUS: Record<SlideToRunPhase, string> = {
  idle: "waiting for approval",
  busy: "starting the send",
  done: "sending batch 1 of 3 · 420 emails",
  refused: "blocked by the daily limit",
};

export default function Example() {
  const [variant, setVariant] = useState<Variant>("ink");
  const [mode, setMode] = useState<Mode>("slide");
  const [tone, setTone] = useState<Tone>("primary");
  const [refuse, setRefuse] = useState(false);
  const [phase, setPhase] = useState<SlideToRunPhase>("idle");
  const [key, setKey] = useState(0);

  return (
    <>
      <div className="w-full py-2">
        <div className="mx-auto flex w-full max-w-[440px] flex-col rounded-2xl border bg-card p-5 shadow-xs">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[12px] text-muted-foreground">Outreach agent</span>
            <span aria-live="polite" className="truncate font-mono text-[11px] text-muted-foreground">
              {STATUS[phase]}
            </span>
          </div>
          <span className="mt-2 text-[15px] font-semibold">Send renewal reminder to 1,240 customers</span>
          <span className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">From billing@fieldnotes.example, in three batches over 40 minutes. Replies route to the shared inbox.</span>
          <div className="mt-4 flex items-start justify-between gap-3 border-t pt-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[12.5px] text-muted-foreground">Batch schedule</span>
              <span className="text-[12px] text-muted-foreground">3 waves · 15 min interval</span>
            </div>
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-[13px] font-semibold tabular-nums">1,240</span>
              <span className="text-[11.5px] text-muted-foreground">recipients</span>
            </div>
          </div>
          <SlideToRun
            key={`${key}-${mode}`}
            className="mt-4 max-w-none"
            variant={variant}
            mode={mode}
            tone={tone}
            releaseLabel="Release to send"
            busyLabel="Starting the send..."
            doneLabel="Sending to 1,240 customers"
            onPhaseChange={setPhase}
            onRun={async () => {
              await new Promise((r) => setTimeout(r, 1400));
              return refuse ? "The daily send limit of 1,000 is reached. Try again after 00:00 UTC." : true;
            }}
          >
            Slide to send 1,240 emails
          </SlideToRun>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Style">
            <SegmentedControl
              aria-label="Style"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as Variant)}
              options={[
                { value: "ink", label: "Ink" },
                { value: "soft", label: "Soft" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Mode">
            <SegmentedControl
              aria-label="Mode"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as Mode)}
              options={[
                { value: "slide", label: "Slide" },
                { value: "hold", label: "Hold" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl
              aria-label="Tone"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as Tone)}
              options={[
                { value: "primary", label: "Primary" },
                { value: "danger", label: "Danger" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={refuse} onPressedChange={setRefuse}>
            Backend refuses
          </Toggle>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setPhase("idle");
              setKey((k) => k + 1);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
