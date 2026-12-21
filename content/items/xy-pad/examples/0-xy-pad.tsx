"use client";

import { useState } from "react";
import { XYPad, type XYPoint } from "@/components/ui/some-uiux/xy-pad/xy-pad";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "XY Pad";

const LENGTH = ["One line", "A short paragraph", "A few paragraphs", "A full write-up"];
const TONE = ["plain and formal", "even and neutral", "warm", "playful, with asides"];
const pct = (n: number) => `${Math.round(n * 100)}%`;
const bucket = (n: number) => Math.min(3, Math.floor(n * 4));

export default function XYPadExample() {
  const [size, setSize] = useState<"sm" | "md">("md");
  const [grid, setGrid] = useState("4");
  const [style, setStyle] = useState<XYPoint>({ x: 0.3, y: 0.62 });
  const [saved, setSaved] = useState<XYPoint>({ x: 0.3, y: 0.62 });

  return (
    <>
      <div className="flex flex-col items-center gap-5 px-4 py-8 sm:flex-row sm:items-start sm:justify-center sm:gap-8">
        <XYPad
          label="Reply style"
          axisLabels={["Detail", "Warmth"]}
          size={size}
          grid={Number(grid)}
          stepX={0.01}
          stepY={0.01}
          defaultValue={{ x: 0.3, y: 0.62 }}
          value={style}
          onValueChange={setStyle}
          onValueCommit={setSaved}
          formatX={pct}
          formatY={pct}
          className="w-full max-w-[260px]"
        />
        <div className="w-full max-w-[260px] space-y-3 text-[12.5px] sm:pt-7">
          <div className="rounded-[10px] border border-border bg-card p-3">
            <p className="text-[11.5px] font-medium text-muted-foreground">The assistant will answer with</p>
            <p className="mt-1 text-foreground">
              {LENGTH[bucket(style.x)]}, {TONE[bucket(style.y)]}.
            </p>
          </div>
          <p className="text-muted-foreground">
            Saved at <span className="font-medium text-foreground tabular-nums">{pct(saved.x)}</span> detail and{" "}
            <span className="font-medium text-foreground tabular-nums">{pct(saved.y)}</span> warmth. Hold Shift to drag finely, Alt+click to reset.
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={[{ value: "sm", label: "sm" }, { value: "md", label: "md" }]} />
          </PanelRow>
          <PanelRow label="Grid">
            <SegmentedControl aria-label="Grid" size="sm" value={grid} onValueChange={setGrid} options={["0", "2", "4", "8"].map((v) => ({ value: v, label: v === "0" ? "None" : v }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
