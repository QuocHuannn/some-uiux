"use client";

import { useState } from "react";
import { Knob } from "@/components/ui/some-uiux/knob/knob";
import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "Marks, log scale and typed values";

const hz = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)} kHz` : `${Math.round(v)} Hz`);
const db = (v: number) => (v === 0 ? "0 dB" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} dB`);

export default function EqualizerBandExample() {
  const [on, setOn] = useState(true);
  const [freq, setFreq] = useState(2400);
  const [gain, setGain] = useState(3);
  const [q, setQ] = useState(1.4);
  return (
    <div className="flex justify-center px-4 py-10">
      <section aria-labelledby="eq-band" className="w-full max-w-md rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id="eq-band" className="text-[14px] font-medium">
              Presence boost
            </h3>
            <p className="text-[12.5px] text-muted-foreground">Agent voice, applied before text-to-speech output.</p>
          </div>
          <Switch aria-label="Band on" checked={on} onCheckedChange={setOn} />
        </div>
        <div className="mt-5 flex flex-wrap items-start justify-around gap-x-4 gap-y-6">
          <Knob
            label="Frequency"
            size="lg"
            min={20}
            max={20000}
            scale="log"
            step={1}
            value={freq}
            onValueChange={setFreq}
            defaultValue={1000}
            marks={[{ value: 20, label: "20" }, { value: 200, label: "200" }, { value: 2000, label: "2k" }, { value: 20000, label: "20k" }]}
            formatValue={hz}
            valueLabel="always"
            editable
            disabled={!on}
          />
          <Knob
            label="Gain"
            size="lg"
            min={-12}
            max={12}
            step={0.5}
            value={gain}
            onValueChange={setGain}
            defaultValue={0}
            anchor={0}
            marks={[{ value: -12, label: "−12" }, { value: 0, label: "0" }, { value: 12, label: "+12" }]}
            formatValue={db}
            valueLabel="always"
            editable
            disabled={!on}
          />
          <Knob
            label="Width (Q)"
            size="lg"
            min={0.1}
            max={10}
            step={0.1}
            scale="log"
            value={q}
            onValueChange={setQ}
            defaultValue={1}
            marks={[{ value: 0.1, label: "0.1" }, { value: 1, label: "1" }, { value: 10, label: "10" }]}
            formatValue={(v) => v.toFixed(1)}
            valueLabel="always"
            editable
            disabled={!on}
          />
        </div>
        <p className="mt-5 text-center text-[12px] text-muted-foreground">
          Press Enter on a knob, or double-click its value, to type one: <span className="whitespace-nowrap text-foreground">3.2k</span> or <span className="whitespace-nowrap text-foreground">-4 dB</span>.
        </p>
      </section>
    </div>
  );
}
