"use client";

import { useState } from "react";
import { Fader } from "@/components/ui/some-uiux/fader/fader";

export const title = "Horizontal, centred and typed";

const balance = (v: number) => (v === 0 ? "Centre" : v < 0 ? `${Math.abs(v)} L` : `${v} R`);
const rate = (v: number) => `${v.toFixed(2)}×`;
const db = (v: number) => (v === 0 ? "0 dB" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} dB`);

export default function HorizontalFaderExample() {
  const [gain, setGain] = useState(4);
  return (
    <div className="flex justify-center px-4 py-10">
      <section aria-labelledby="voice-out" className="flex w-full max-w-md flex-col gap-6 rounded-2xl border bg-card p-4 sm:p-5">
        <div>
          <h3 id="voice-out" className="text-[14px] font-medium">
            Agent voice output
          </h3>
          <p className="text-[12.5px] text-muted-foreground">Drag, use the arrow keys, or press Enter on a cap to type a value.</p>
        </div>
        <Fader orientation="horizontal" label="Balance" min={-50} max={50} defaultValue={0} anchor={0} formatValue={balance} valueLabel="always" marks={[{ value: -50, label: "L" }, { value: 0, label: "C" }, { value: 50, label: "R" }]} editable />
        <Fader orientation="horizontal" label="Speaking rate" min={0.5} max={2} step={0.05} defaultValue={1} anchor={1} formatValue={rate} valueLabel="always" marks={[0.5, 1, 1.5, 2]} editable />
        <Fader orientation="horizontal" label="Output gain" min={-12} max={12} step={0.5} value={gain} onValueChange={setGain} defaultValue={0} anchor={0} formatValue={db} valueLabel="always" level={0.25 + gain / 48} editable />
        <Fader orientation="horizontal" label="Noise gate" min={-80} max={0} defaultValue={-50} formatValue={(v) => `${v} dB`} valueLabel="always" disabled />
      </section>
    </div>
  );
}
