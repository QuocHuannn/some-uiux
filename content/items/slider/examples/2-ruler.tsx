"use client";

import { useState } from "react";
import { Slider } from "@/components/ui/some-uiux/slider";

export const title = "Ruler";

/** Every 4 dB, with a label each 12: ruler draws these instead of its default 51 ticks. */
const GAIN_MARKS = Array.from({ length: 13 }, (_, i) => {
  const value = -24 + i * 4;
  return value % 12 === 0 ? { value, label: value > 0 ? `+${value}` : String(value) } : value;
});

export default function RulerExample() {
  const [focus, setFocus] = useState(1.8);
  const [gain, setGain] = useState(-6);
  const [hours, setHours] = useState<[number, number]>([9, 17.5]);
  const clock = (h: number) => `${Math.floor(h)}:${h % 1 ? "30" : "00"}`;

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8 py-6">
      <Slider ruler label="Focus distance" min={0.3} max={5} step={0.1} value={focus} onValueChange={setFocus} formatValue={(v) => `${v.toFixed(1)} m`} tooltip />
      <Slider ruler label="Input gain" min={-24} max={24} step={1} marks={GAIN_MARKS} value={gain} onValueChange={setGain} formatValue={(v) => `${v > 0 ? "+" : ""}${v} dB`} />
      <Slider ruler label="Quiet hours" min={0} max={24} step={0.5} largeStep={2} value={hours} onValueChange={setHours} formatValue={clock} thumbLabels={["Start", "End"]} />
      <Slider ruler label="Shutter angle" defaultValue={180} min={45} max={360} disabled formatValue={(v) => `${v}°`} hint="Locked while recording." />
    </div>
  );
}
