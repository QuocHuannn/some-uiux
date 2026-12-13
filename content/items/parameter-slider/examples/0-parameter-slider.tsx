"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ParameterSlider, type ParameterSpec, type ParameterValues } from "@/components/ui/some-uiux/parameter-slider/parameter-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Parameter Slider";

const PARAMS: ParameterSpec[] = [
  { id: "temperature", label: "Temperature", min: 0, max: 2, step: 0.05, value: 0.4, description: "Lower is steadier" },
  { id: "length", label: "Longest reply", min: 256, max: 4096, step: 128, value: 1024, unit: " tokens" },
  { id: "sources", label: "Sources to read", min: 1, max: 20, value: 8 },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ParameterSliderExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async (v: ParameterValues) => {
    setLog(`onSubmit(${JSON.stringify(v)})`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("The settings were not saved. Try again.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">The support answers ramble. Can you tighten them?</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">I would lower the temperature and cap the length. Adjust anything before I apply it.</p>
        <ParameterSlider key={run} title="Support assistant" params={PARAMS} onSubmit={onSubmit} disabled={closed} />
        <p className="min-h-5 font-mono text-[12px] break-words text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl
              aria-label="Send"
              size="sm"
              value={send}
              onValueChange={(v) => setSend(v as Send)}
              options={[
                { value: "works", label: "At once" },
                { value: "slow", label: "Slow" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Card">
            <SegmentedControl
              aria-label="Card"
              size="sm"
              value={closed ? "closed" : "open"}
              onValueChange={(v) => setClosed(v === "closed")}
              options={[
                { value: "open", label: "Open" },
                { value: "closed", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
