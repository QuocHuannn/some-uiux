"use client";

import { useState } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Formats";
export const flush = true;

const SETS = [
  { money: 184250, rate: 0.067, ms: 998.25 },
  { money: 96417.5, rate: 0.124, ms: 412.5 },
];

export default function AnimatedNumberCurrencyExample() {
  const [i, setI] = useState(0);
  const s = SETS[i]!;
  return (
    <div className="flex flex-col items-center gap-5 px-4 pt-[39px] pb-[42px]">
      <div className="flex flex-wrap items-baseline justify-center gap-x-10 gap-y-2 text-[30.5px] font-semibold tabular-nums">
        <AnimatedNumber value={s.money} locale="en-US" format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />
        <AnimatedNumber value={s.rate} locale="en-US" format={{ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }} />
        <AnimatedNumber value={s.ms} locale="en-US" format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} suffix=" ms" />
      </div>
      <Button variant="secondary" size="sm" onClick={() => setI((n) => (n + 1) % SETS.length)}>
        Flip values
      </Button>
    </div>
  );
}
