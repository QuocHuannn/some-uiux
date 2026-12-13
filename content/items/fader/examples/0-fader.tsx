"use client";

import { useEffect, useState } from "react";
import { Fader, type FaderSize } from "@/components/ui/some-uiux/fader/fader";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Fader";

const db = (v: number) => (v <= -60 ? "−∞ dB" : v === 0 ? "0 dB" : `${v > 0 ? "+" : "−"}${Math.abs(v)} dB`);
const MARKS: { value: number; label?: string }[] = [
  { value: 6 },
  { value: 0, label: "0" },
  { value: -12, label: "−12" },
  { value: -24, label: "−24" },
  { value: -40, label: "−40" },
  { value: -60, label: "−∞" },
];
const STEMS = [
  { name: "Voice", start: 0, seed: 1.3 },
  { name: "Music", start: -14, seed: 4.1 },
  { name: "Effects", start: -20, seed: 7.7 },
  { name: "Room", start: -36, seed: 2.9 },
];

/** Made-up levels for the demo: a phrase-shaped envelope per stem, scaled by its fader (0 dB is full scale). */
function useLevels(gains: number[], on: boolean) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setT((x) => x + 0.08), 80);
    return () => window.clearInterval(id);
  }, [on]);
  return gains.map((g, i) => {
    const seed = STEMS[i]!.seed;
    const env = 0.55 + 0.35 * Math.sin(t * 0.9 + seed) * Math.sin(t * 0.37 + seed);
    const syl = 0.6 + 0.4 * Math.abs(Math.sin(t * 6.1 + seed * 3));
    const gain = g <= -60 ? 0 : Math.pow(10, g / 20);
    return Math.min(1, env * syl * gain * 0.9);
  });
}

export default function FaderExample() {
  const [size, setSize] = useState<FaderSize>("md");
  const [readout, setReadout] = useState<"auto" | "always" | "hidden">("always");
  const [meters, setMeters] = useState("on");
  const [gains, setGains] = useState(STEMS.map((s) => s.start));
  const levels = useLevels(gains, meters === "on");

  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <div className="flex items-start gap-5 rounded-2xl border bg-card px-4 pt-4 pb-3 sm:gap-8 sm:px-6">
          {STEMS.map((stem, i) => (
            <Fader
              key={stem.name}
              label={stem.name}
              min={-60}
              max={6}
              step={0.5}
              defaultValue={stem.start}
              value={gains[i]}
              onValueChange={(v) => setGains((g) => g.map((x, j) => (j === i ? v : x)))}
              formatValue={db}
              marks={i === 0 ? MARKS : MARKS.map((m) => m.value)}
              size={size}
              valueLabel={readout}
              level={meters === "on" ? levels[i] : undefined}
              editable
            />
          ))}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as FaderSize)} options={(["sm", "md", "lg"] as const).map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Value">
            <SegmentedControl
              aria-label="Value"
              size="sm"
              value={readout}
              onValueChange={(v) => setReadout(v as "auto" | "always" | "hidden")}
              options={[
                { value: "always", label: "Always" },
                { value: "auto", label: "On drag" },
                { value: "hidden", label: "Hidden" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Meters">
            <SegmentedControl aria-label="Meters" size="sm" value={meters} onValueChange={setMeters} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
