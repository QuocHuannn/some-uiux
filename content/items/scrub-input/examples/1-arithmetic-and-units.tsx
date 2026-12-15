"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ScrubInput, type ScrubInputChangeDetails } from "@/components/ui/some-uiux/scrub-input/scrub-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Arithmetic and units";

const LOCK = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

export default function ArithmeticExample() {
  const [lock, setLock] = useState("on");
  const [last, setLast] = useState<string>("Nothing committed yet.");
  const [temp, setTemp] = useState(1.6);
  const hot = temp > 1.2;
  const log = (name: string) => (v: number, d: ScrubInputChangeDetails) => setLast(`${name}: ${v}${d.unit ? ` ${d.unit}` : ""}, by ${d.source}`);
  const pointerLock = lock === "on";

  return (
    <>
      <div className="mx-auto grid w-full max-w-sm gap-4 p-5">
        <div className="grid gap-1.5">
          <span className="text-[13px] font-medium" id="si-width-l">
            Column width
          </span>
          <ScrubInput label="W" aria-labelledby="si-width-l" defaultValue={240} min={0} max={1200} units={["px", "%", "rem"]} pointerLock={pointerLock} onValueCommit={log("Width")} />
          <p className="text-xs text-muted-foreground">
            Type <code className="font-mono">240+16</code>, <code className="font-mono">1200/4</code> or <code className="font-mono">50%</code>. Click the unit to cycle px, % and rem.
          </p>
        </div>
        <div className="grid gap-1.5">
          <span className="text-[13px] font-medium" id="si-track-l">
            Letter spacing
          </span>
          <ScrubInput label="Aa" aria-labelledby="si-track-l" defaultValue={-0.02} min={-0.1} max={0.2} step={0.01} fineStep={0.001} precision={3} unit="em" resetValue={0} pointerLock={pointerLock} onValueCommit={log("Letter spacing")} />
          <p className="text-xs text-muted-foreground">Steps of 0.01, Alt for 0.001. Push past −0.1 or 0.2 to feel the limit.</p>
        </div>
        <div className="grid gap-1.5">
          <span className="text-[13px] font-medium" id="si-temp-l">
            Temperature
          </span>
          <ScrubInput label="T" aria-labelledby="si-temp-l" value={temp} onValueChange={setTemp} min={0} max={2} step={0.1} size="sm" pointerLock={pointerLock} onValueCommit={log("Temperature")} invalid={hot} aria-describedby="si-temp-e" />
          <p id="si-temp-e" className={hot ? "text-xs text-red-600 dark:text-red-400" : "text-xs text-muted-foreground"}>{hot ? "Above 1.2 this model starts to repeat itself." : "0 is focused and repeatable, 1.2 is the most it should go."}</p>
        </div>
        <p role="status" className="rounded-[8px] bg-muted/60 px-2.5 py-1.5 font-mono text-[12px] text-muted-foreground">
          {last}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pointer lock">
            <SegmentedControl aria-label="Pointer lock" size="sm" value={lock} onValueChange={setLock} options={LOCK} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
