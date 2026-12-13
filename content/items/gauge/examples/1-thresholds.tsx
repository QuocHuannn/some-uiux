"use client";

import { useEffect, useState } from "react";
import { Gauge, type GaugeThreshold } from "@/components/ui/some-uiux/gauge/gauge";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Thresholds";

const ZONES: GaugeThreshold[] = [
  { from: 0, tone: "success", label: "Normal" },
  { from: 70, tone: "warning", label: "High" },
  { from: 90, tone: "danger", label: "Critical" },
];

const START = { cpu: 42, memory: 78, disk: 94 };

const step = (v: number) => Math.min(100, Math.max(0, Math.round(v + (Math.random() - 0.5) * 24)));

export default function ThresholdsExample() {
  const [live, setLive] = useState("static");
  const [r, setR] = useState(START);

  useEffect(() => {
    if (live !== "live") return;
    const id = setInterval(() => setR((p) => ({ cpu: step(p.cpu), memory: step(p.memory), disk: step(p.disk) })), 1200);
    return () => clearInterval(id);
  }, [live]);

  return (
    <div className="mx-auto grid w-full max-w-[520px] grid-cols-1 justify-items-center gap-6 py-6 min-[440px]:grid-cols-3 min-[440px]:gap-3">
      <Gauge value={r.cpu} variant="semicircle" thresholds={ZONES} label="CPU" />
      <Gauge value={r.memory} variant="semicircle" thresholds={ZONES} label="Memory" />
      <Gauge value={r.disk} variant="semicircle" thresholds={ZONES} label="Disk" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Readings">
            <SegmentedControl
              aria-label="Readings"
              size="sm"
              value={live}
              onValueChange={(v) => {
                setLive(v);
                if (v === "static") setR(START);
              }}
              options={[
                { value: "static", label: "Fixed" },
                { value: "live", label: "Live" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
