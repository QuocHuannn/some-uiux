"use client";

import { useState } from "react";
import { Slider } from "@/components/ui/some-uiux/slider";

export const title = "Slider";

const usd = (v: number) => `$${v}`;

export default function SliderExample() {
  const [saved, setSaved] = useState<[number, number]>([20, 80]);
  return (
    <div className="grid gap-x-10 gap-y-[31px] px-[18px] pt-[17px] pb-4 sm:grid-cols-2">
      <Slider label="Temperature" defaultValue={0.7} min={0} max={1} step={0.01} formatValue={(v) => v.toFixed(2)} tooltip hint="Lower is more focused, higher more varied." />
      <Slider<[number, number]>
        label="Budget per run"
        defaultValue={[20, 80]}
        min={0}
        max={100}
        step={5}
        formatValue={usd}
        tooltip
        thumbLabels={["Minimum budget", "Maximum budget"]}
        onValueCommit={setSaved}
        hint={`Saved: ${usd(saved[0])} – ${usd(saved[1])}`}
      />
      <Slider label="Parallel agents" defaultValue={3} min={1} max={8} marks={[1, 2, 3, 4, 5, 6, 7, 8].map((value) => ({ value, label: value }))} />
      <div className="flex flex-col justify-end gap-6">
        <Slider aria-label="Volume" defaultValue={40} tooltip="always" size="sm" />
        <Slider<[number, number]> label="Disabled" defaultValue={[30, 60]} disabled />
      </div>
    </div>
  );
}
