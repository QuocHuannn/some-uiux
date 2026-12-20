"use client";

import { useState } from "react";
import { DotMorphStatus, type DotMorphPhase, type DotMorphSize, type DotMorphTempo, type DotMorphVariant } from "@/components/ui/some-uiux/dot-morph-status/dot-morph-status";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Dot Morph Status";
export const flush = true;

const PHASES: { value: DotMorphPhase; label: string }[] = [
  { value: "idle", label: "Idle" },
  { value: "thinking", label: "Thinking" },
  { value: "working", label: "Working" },
  { value: "waiting", label: "Waiting" },
  { value: "failed", label: "Failed" },
  { value: "done", label: "Done" },
];

export default function DotMorphStatusExample() {
  const [phase, setPhase] = useState<DotMorphPhase>("thinking");
  const [size, setSize] = useState<DotMorphSize>("lg");
  const [variant, setVariant] = useState<DotMorphVariant>("raised");
  const [side, setSide] = useState<"start" | "end">("start");
  const [tempo, setTempo] = useState<DotMorphTempo>("normal");
  const [beat, setBeat] = useState("150");

  return (
    <>
      <div className="grid min-h-[260px] place-items-center px-6 py-14">
        <DotMorphStatus
          status={phase}
          size={size}
          variant={variant}
          side={side}
          tempo={tempo}
          gather={Number(beat)}
          onRetry={() => setPhase("working")}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Phase">
            <SegmentedControl aria-label="Phase" size="sm" value={phase} onValueChange={(v) => setPhase(v as DotMorphPhase)} options={PHASES} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as DotMorphSize)}
              options={[
                { value: "sm", label: "24px" },
                { value: "md", label: "32px" },
                { value: "lg", label: "40px" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Surface">
            <SegmentedControl
              aria-label="Surface"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as DotMorphVariant)}
              options={[
                { value: "raised", label: "Raised" },
                { value: "flat", label: "Flat" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Dots">
            <SegmentedControl
              aria-label="Dots"
              size="sm"
              value={side}
              onValueChange={(v) => setSide(v as "start" | "end")}
              options={[
                { value: "start", label: "Before the label" },
                { value: "end", label: "After it" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Tempo">
            <SegmentedControl
              aria-label="Tempo"
              size="sm"
              value={tempo}
              onValueChange={(v) => setTempo(v as DotMorphTempo)}
              options={[
                { value: "calm", label: "Calm" },
                { value: "normal", label: "Normal" },
                { value: "brisk", label: "Brisk" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Bead beat">
            <SegmentedControl
              aria-label="Bead beat"
              size="sm"
              value={beat}
              onValueChange={setBeat}
              options={[
                { value: "0", label: "None" },
                { value: "150", label: "150ms" },
                { value: "300", label: "300ms" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
