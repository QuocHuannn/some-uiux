"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { HoldButtonMatrix, type HoldMatrixTone } from "@/components/ui/some-uiux/hold-button-matrix/hold-button-matrix";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Segmented LED matrix";

type Size = "sm" | "md" | "lg";

export default function SegmentedLedMatrixExample() {
  const [tone, setTone] = useState<HoldMatrixTone>("danger");
  const [size, setSize] = useState<Size>("md");
  const [duration, setDuration] = useState(1600);
  const [segments, setSegments] = useState(20);
  const [fail, setFail] = useState(false);
  const [reset, setReset] = useState(0);

  return (
    <>
      <div className="w-full py-2">
        <div className="mx-auto flex w-full max-w-[440px] flex-col rounded-2xl border bg-card p-5 shadow-xs">
          <div className="flex gap-3.5">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-red-500/10 text-red-600 shadow-[inset_0_0_0_1px_rgb(239_68_68/0.25)] dark:text-red-400">
              <Trash2 className="size-4" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-[14.5px] font-semibold">Remove cluster</span>
              <span className="text-[13px] leading-relaxed text-muted-foreground">This drains kestrel-prod-02, its 148 scheduled jobs and 4 regional endpoints. It cannot be undone.</span>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--border)]">
            <span aria-hidden className="grid size-7 place-items-center rounded-md bg-card font-mono text-[11px] shadow-[inset_0_0_0_1px_var(--border)]">
              KP
            </span>
            <span className="min-w-0 flex-1 truncate font-mono text-[13px]">kestrel-prod-02</span>
            <span className="shrink-0 text-[12px] text-muted-foreground">148 jobs · 4 regions</span>
          </div>
          <HoldButtonMatrix
            key={`${segments}-${size}`}
            className="mt-4"
            tone={tone}
            size={size}
            duration={duration}
            segments={segments}
            resetKey={reset}
            holdingLabel="Removing in"
            busyLabel="Removing cluster..."
            doneLabel="Cluster removed"
            errorLabel="Could not remove · Try again"
            onComplete={async () => {
              await new Promise((r) => setTimeout(r, 700));
              return !fail;
            }}
          >
            Hold to remove cluster
          </HoldButtonMatrix>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl
              aria-label="Tone"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as HoldMatrixTone)}
              options={[
                { value: "danger", label: "Danger" },
                { value: "primary", label: "Primary" },
                { value: "amber", label: "Amber" },
                { value: "emerald", label: "Emerald" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as Size)}
              options={[
                { value: "sm", label: "Sm" },
                { value: "md", label: "Md" },
                { value: "lg", label: "Lg" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Duration">
            <div className="flex w-56 items-center gap-3">
              <Slider aria-label="Duration" min={600} max={3000} step={100} value={duration} onValueChange={(v) => setDuration(v as number)} className="flex-1" />
              <span className="w-9 font-mono text-[12px] text-muted-foreground tabular-nums">{(duration / 1000).toFixed(1)}s</span>
            </div>
          </PanelRow>
          <PanelRow label="Segments">
            <div className="flex w-56 items-center gap-3">
              <Slider aria-label="Segments" min={8} max={32} step={1} value={segments} onValueChange={(v) => setSegments(v as number)} className="flex-1" />
              <span className="w-9 font-mono text-[12px] text-muted-foreground tabular-nums">{segments}</span>
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
            Simulate failure
          </Toggle>
          <Button variant="secondary" size="sm" onClick={() => setReset((n) => n + 1)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
