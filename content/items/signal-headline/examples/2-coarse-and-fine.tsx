"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SignalHeadline, type SignalHeadlineHandle } from "@/components/ui/some-uiux/signal-headline/signal-headline";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Coarse and fine";
export const flush = true;

export default function CoarseAndFineExample() {
  const headline = useRef<SignalHeadlineHandle>(null);
  const [cell, setCell] = useState("16");
  const [duration, setDuration] = useState(1700);
  const [accent, setAccent] = useState("on");
  return (
    <>
      <div className="grid min-h-[17rem] place-items-center px-6 py-14 text-center">
        <SignalHeadline
          ref={headline}
          as="h3"
          start="manual"
          cell={Number(cell)}
          duration={duration}
          accent={accent === "on" ? undefined : "transparent"}
          className="text-[clamp(3rem,12vw,7rem)] leading-none font-semibold tracking-[-0.045em]"
        >
          Hold <em>still</em>
        </SignalHeadline>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Blocks">
            <SegmentedControl aria-label="Blocks" size="sm" value={cell} onValueChange={(v) => setCell(v)} options={["4", "8", "16", "32"].map((v) => ({ value: v, label: `${v} px` }))} />
          </PanelRow>
          <PanelRow label="Edge colour">
            <SegmentedControl aria-label="Edge colour" size="sm" value={accent} onValueChange={(v) => setAccent(v)} options={[{ value: "on", label: "Accent" }, { value: "off", label: "None" }]} />
          </PanelRow>
          <PanelRow label="Duration">
            <div className="w-48">
              <Slider aria-label="Duration" size="sm" value={duration} onValueChange={setDuration} min={600} max={4000} step={100} formatValue={(v) => `${(v / 1000).toFixed(1)} s`} />
            </div>
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" onClick={() => headline.current?.play()}>
            Play
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
