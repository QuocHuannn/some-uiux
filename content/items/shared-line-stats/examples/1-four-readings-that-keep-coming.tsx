"use client";

import { useEffect, useRef, useState } from "react";
import { SharedLineStats } from "@/components/ui/some-uiux/shared-line-stats/shared-line-stats";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Four readings that keep coming";

const START = 24;
const clock = (i: number) => `${String(9 + Math.floor((i * 5) / 60)).padStart(2, "0")}:${String((i * 5) % 60).padStart(2, "0")}`;
/** A calm, made-up greenhouse: the same at the same minute every time. */
const wave = (i: number, base: number, swing: number, pace: number) => base + swing * Math.sin(i / pace) + swing * 0.35 * Math.sin(i / 1.7 + base);
const round = (n: number, by = 10) => Math.round(n * by) / by;

export default function FourReadingsThatKeepComingExample() {
  const [from, setFrom] = useState(0);
  const [live, setLive] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => {
      const r = box.current?.getBoundingClientRect();
      if (!document.hidden && r && r.bottom > 0 && r.top < innerHeight) setFrom((n) => (n + 1) % 100);
    }, 1600);
    return () => clearInterval(t);
  }, [live]);
  const at = Array.from({ length: START }, (_, i) => from + i);
  return (
    <>
      <div ref={box} className="mx-auto w-full max-w-xl">
        <SharedLineStats
          title="Greenhouse 2"
          period="Last two hours"
          pickOn="press"
          defaultValue="air"
          points={at.map(clock)}
          stats={[
            { id: "air", label: "Air", values: at.map((i) => round(wave(i, 23, 2.4, 5))), format: { style: "unit", unit: "celsius", minimumFractionDigits: 1, maximumFractionDigits: 1 }, color: "var(--chart-4)" },
            { id: "humidity", label: "Humidity", values: at.map((i) => round(wave(i, 0.68, 0.09, 6), 100)), format: { style: "percent" }, color: "var(--chart-1)" },
            { id: "soil", label: "Soil", values: at.map((i) => round(wave(i, 0.41, 0.03, 9), 100)), format: { style: "percent" }, color: "var(--chart-3)" },
            { id: "light", label: "Light", values: at.map((i) => Math.round(wave(i, 620, 180, 7))), color: "var(--chart-5)" },
          ]}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="New readings">
            <Switch aria-label="New readings" checked={live} onCheckedChange={setLive} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
