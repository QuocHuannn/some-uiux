"use client";

import { useState } from "react";
import { SundialNumber } from "@/components/ui/some-uiux/sundial-number/sundial-number";
import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "Sundial Number";
export const flush = true;

const DAYS = ["Today", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LITRES = { style: "unit", unit: "liter" } as const;
// It rains on Sunday.
const RAIN = 3;

export default function RainTankExample() {
  const [lawn, setLawn] = useState(true);
  const days: number[] = [];
  for (let i = 0; i < DAYS.length; i++) days.push(i ? Math.max(0, (days[i - 1] ?? 0) - (lawn ? 95 : 35) + (i === RAIN ? 140 : 0)) : 580);
  const points = DAYS.map((label, i) => ({ label, value: days[i] ?? 0, spread: i > 1 ? i * 6 : undefined }));
  return (
    <div className="flex justify-center p-4 sm:p-8">
      <SundialNumber label="Rain tank" points={points} format={LITRES} domain={[0, 600]} emptyAt={0} defaultIndex={4}>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full border bg-card px-4 text-[14px] font-medium text-foreground">
          Water the lawn
          <Switch checked={lawn} onCheckedChange={setLawn} />
        </label>
      </SundialNumber>
    </div>
  );
}
