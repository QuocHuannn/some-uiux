"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { WordRotate } from "@/components/ui/some-uiux/text-animation/word-rotate";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Word Rotate";

type Transition = "rise" | "morph";

export default function WordRotateExample() {
  const [transition, setTransition] = useState<Transition>("rise");
  const [interval, setInterval] = useState(2200);

  return (
    <div className="flex flex-col gap-[18px] pt-[31px] pb-[33px]">
      <h3 className="text-[32px] leading-tight font-bold tracking-tight">
        Show your agents while they{" "}
        <WordRotate words={["work", "think", "ship", "learn"]} transition={transition} interval={interval} wordClassName="text-violet-600 dark:text-violet-400" />
      </h3>
      <p className="text-[14px] text-muted-foreground">
        Works with <WordRotate words={["Nova", "Atlas", "Lumen", "Fern"]} transition={transition} interval={interval} wordClassName="font-medium text-foreground" />
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Transition">
            <SegmentedControl
              size="sm"
              aria-label="Transition"
              value={transition}
              onValueChange={(v) => setTransition(v as Transition)}
              options={[
                { value: "rise", label: "Rise" },
                { value: "morph", label: "Morph" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Interval">
            <div className="flex items-center gap-3">
              <Slider size="sm" aria-label="Interval" min={1000} max={4400} step={200} value={interval} onValueChange={setInterval} className="w-40" />
              <span className="text-[12px] text-muted-foreground tabular-nums">{(interval / 1000).toFixed(1)}s</span>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
