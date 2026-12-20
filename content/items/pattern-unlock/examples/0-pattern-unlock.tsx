"use client";

import { useState } from "react";
import { PatternUnlock } from "@/components/ui/some-uiux/pattern-unlock/pattern-unlock";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Pattern Unlock";
export const flush = true;

type Shape = "hook" | "zigzag" | "cup" | "ring";

/** Demo patterns, built for any grid size (rows read left to right from the top). */
const SHAPES: Record<Shape, { name: string; hint: string; build: (n: number) => number[] }> = {
  hook: { name: "Hook", hint: "down the left side, then along the bottom", build: (n) => [...Array.from({ length: n }, (_, r) => r * n), ...Array.from({ length: n - 1 }, (_, c) => (n - 1) * n + c + 1)] },
  zigzag: { name: "Zigzag", hint: "along the top, corner to corner, along the bottom", build: (n) => [...Array.from({ length: n }, (_, c) => c), ...Array.from({ length: n - 2 }, (_, s) => (s + 1) * n + n - 2 - s), ...Array.from({ length: n }, (_, c) => (n - 1) * n + c)] },
  cup: { name: "Cup", hint: "down the left, along the bottom, up the right", build: (n) => [...Array.from({ length: n }, (_, r) => r * n), ...Array.from({ length: n - 1 }, (_, c) => (n - 1) * n + c + 1), ...Array.from({ length: n - 1 }, (_, s) => (n - 2 - s) * n + n - 1)] },
  ring: { name: "Ring", hint: "all the way round the edge, clockwise from the top left", build: (n) => [...Array.from({ length: n }, (_, c) => c), ...Array.from({ length: n - 1 }, (_, s) => (s + 1) * n + n - 1), ...Array.from({ length: n - 1 }, (_, s) => (n - 1) * n + n - 2 - s), ...Array.from({ length: n - 2 }, (_, s) => (n - 2 - s) * n)] },
};

export default function PatternUnlockExample() {
  const [shape, setShape] = useState<Shape>("hook");
  const [grid, setGrid] = useState<3 | 4>(3);
  const [hidden, setHidden] = useState(false);
  const [opened, setOpened] = useState(0);
  const answer = SHAPES[shape].build(grid).join(",");

  return (
    <>
      <div className="flex flex-col items-center gap-3 px-4 py-8">
        <PatternUnlock grid={grid} hidden={hidden} verify={(p) => p.join(",") === answer} onUnlock={() => setOpened((n) => n + 1)} className="max-w-[320px]" />
        <p className="max-w-[320px] text-center text-xs text-balance text-muted-foreground">
          Demo pattern: {SHAPES[shape].name.toLowerCase()}, {SHAPES[shape].hint}.{opened > 0 ? ` Opened ${opened} ${opened === 1 ? "time" : "times"}.` : ""}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pattern">
            <SegmentedControl aria-label="Pattern" size="sm" value={shape} onValueChange={(v) => setShape(v as Shape)} options={(Object.keys(SHAPES) as Shape[]).map((k) => ({ value: k, label: SHAPES[k].name }))} />
          </PanelRow>
          <PanelRow label="Grid">
            <SegmentedControl aria-label="Grid" size="sm" value={String(grid)} onValueChange={(v) => setGrid(Number(v) as 3 | 4)} options={[{ value: "3", label: "3 × 3" }, { value: "4", label: "4 × 4" }]} />
          </PanelRow>
          <PanelRow label="Privacy">
            <Switch checked={hidden} onCheckedChange={setHidden} label="Hide the line while drawing" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
