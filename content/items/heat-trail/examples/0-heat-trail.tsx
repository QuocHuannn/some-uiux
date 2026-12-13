"use client";

import { useEffect, useRef, useState } from "react";
import { HeatTrail, type HeatStep, type Measure } from "@/components/ui/some-uiux/heat-trail/heat-trail";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Heat Trail";

const SCRIPT = [
  { id: "brief", label: "Reading the brief", ms: 1400, text: "The customer wants to move 40 seats from the Team plan to Business before the renewal on 1 December, and asks whether the unused month carries over." },
  { id: "plans", label: "Comparing the two plans", ms: 6200, text: "Team bills per seat each month at $18. Business is $29 a seat billed yearly, with a prorated credit for days left on the old plan. The credit is computed on the day of the switch, not the renewal date, so switching now is worth 11 days of Team for 40 seats. The policy page says the credit applies to the first Business invoice and does not roll into later ones." },
  { id: "rule", label: "Checking the credit rule", ms: 2100, text: "The billing notes from March confirm the same rule and add that seats removed mid-cycle are not refunded." },
  { id: "reply", label: "Writing the reply", ms: 1300, text: "Switch today: 40 seats at $29 a year, minus a credit of about $264 on the first invoice." },
];
const FULL: HeatStep[] = SCRIPT.map((s) => ({ ...s }));
const TOTAL = SCRIPT.reduce((n, s) => n + s.ms, 0);

/** The steps as they stand `t` virtual ms into the run. */
function at(t: number): HeatStep[] {
  const out: HeatStep[] = [];
  let from = 0;
  for (const s of SCRIPT) {
    if (t < from) break;
    const p = Math.min(1, (t - from) / s.ms);
    const ws = s.text.match(/\S+\s*/g) ?? [];
    out.push({ id: s.id, label: s.label, ms: Math.round(Math.min(s.ms, t - from)), text: ws.slice(0, Math.max(1, Math.round(ws.length * p))).join("") });
    from += s.ms;
  }
  return out;
}

export default function HeatTrailExample() {
  const [measure, setMeasure] = useState<Measure>("time");
  const [fast, setFast] = useState(false);
  const [steps, setSteps] = useState<HeatStep[]>(FULL);
  const [streaming, setStreaming] = useState(false);
  const [run, setRun] = useState(0);
  const [started, setStarted] = useState(false);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const stream = () => {
    cancelAnimationFrame(raf.current);
    const speed = fast ? 8 : 3;
    const t0 = performance.now();
    setRun((r) => r + 1);
    setStarted(true);
    setStreaming(true);
    setSteps(at(1));
    const step = (now: number) => {
      const t = Math.min(TOTAL, (now - t0) * speed);
      setSteps(t >= TOTAL ? FULL : at(t));
      if (t < TOTAL) raf.current = requestAnimationFrame(step);
      else setStreaming(false);
    };
    raf.current = requestAnimationFrame(step);
  };

  return (
    <>
      <div className="w-full py-2">
        <HeatTrail key={run} steps={steps} streaming={streaming} measure={measure} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shade by">
            <SegmentedControl
              aria-label="Shade by"
              size="sm"
              value={measure}
              onValueChange={(v) => setMeasure(v as Measure)}
              options={[
                { value: "time", label: "Time" },
                { value: "tokens", label: "Tokens" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fast} onPressedChange={setFast}>
            Fast stream
          </Toggle>
          <Button variant="secondary" size="sm" onClick={stream}>
            {started ? "Stream again" : "Stream it"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
