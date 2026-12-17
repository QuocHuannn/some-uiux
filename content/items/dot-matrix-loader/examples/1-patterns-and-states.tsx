"use client";

import { useState } from "react";
import { DOT_MATRIX_PATTERNS, DotMatrixLoader, type DotMatrixPattern, type DotMatrixState } from "@/components/ui/some-uiux/dot-matrix-loader/dot-matrix-loader";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Patterns and states";
export const flush = true;

const PROGRESS = [
  { value: "none", label: "Unknown" },
  { value: "0.15", label: "15%" },
  { value: "0.55", label: "55%" },
  { value: "0.9", label: "90%" },
];

export default function PatternsAndStatesExample() {
  const [pattern, setPattern] = useState<DotMatrixPattern>("weave");
  const [state, setState] = useState<DotMatrixState>("loading");
  const [progress, setProgress] = useState("none");
  const info = DOT_MATRIX_PATTERNS.find((p) => p.value === pattern)!;

  return (
    <>
      <div className="grid place-items-center gap-4 px-4 py-12 sm:py-16">
        <DotMatrixLoader pattern={pattern} state={state} progress={progress === "none" ? undefined : Number(progress)} size={112} label="Rendering the export" doneLabel="Export ready" failedLabel="Export failed" />
        <p className="max-w-xs text-center text-[13px] text-muted-foreground">
          <span className="font-medium text-foreground">{info.title}</span> fills {info.fills}.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pattern">
            <SegmentedControl aria-label="Pattern" size="sm" value={pattern} onValueChange={(v) => setPattern(v as DotMatrixPattern)} options={DOT_MATRIX_PATTERNS.map((p) => ({ value: p.value, label: p.title }))} />
          </PanelRow>
          <PanelRow label="Progress">
            <SegmentedControl aria-label="Progress" size="sm" value={progress} onValueChange={setProgress} options={PROGRESS} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={(v) => setState(v as DotMatrixState)}
              options={[
                { value: "loading", label: "Loading" },
                { value: "success", label: "Success" },
                { value: "error", label: "Error" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
