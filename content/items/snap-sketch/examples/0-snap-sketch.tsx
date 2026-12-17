"use client";

import { useState } from "react";
import { SnapSketch, type SketchItem } from "@/components/ui/some-uiux/snap-sketch/snap-sketch";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Snap Sketch";
export const flush = true;

const WIDTH = { "2.5": 2.5, "3.5": 3.5, "5": 5 } as const;

export default function SnapSketchExample() {
  const [width, setWidth] = useState<keyof typeof WIDTH>("3.5");
  const [run, setRun] = useState(0);
  const [saved, setSaved] = useState<SketchItem[]>([]);
  return (
    <>
      <div className="mx-auto w-full max-w-[720px] px-4 py-8 sm:px-8 sm:py-10">
        <SnapSketch key={run} title="Backyard layout" strokeWidth={WIDTH[width]} onChange={setSaved} />
        <p className="mt-3 min-h-5 text-[12.5px] text-muted-foreground tabular-nums">
          {saved.length ? `Saved ${saved.length} ${saved.length === 1 ? "mark" : "marks"}: ${saved.map((s) => s.shape).join(", ")}` : "Nothing saved yet"}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pen">
            <SegmentedControl aria-label="Pen" size="sm" value={width} onValueChange={(v) => setWidth(v as typeof width)} options={[{ value: "2.5", label: "Fine" }, { value: "3.5", label: "Medium" }, { value: "5", label: "Bold" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSaved([]);
              setRun((r) => r + 1);
            }}
          >
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
