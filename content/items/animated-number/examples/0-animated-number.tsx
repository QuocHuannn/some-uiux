"use client";

import { useState } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Animated Number";
export const flush = true;

const VALUES = [14180, 9071, 12466, 20315, 3904];

export default function AnimatedNumberExample() {
  const [i, setI] = useState(0);
  return (
    <div className="flex flex-col items-center gap-[15px] px-4 pt-9 pb-[37px]">
      <div className="text-[42px] font-semibold tabular-nums">
        <AnimatedNumber value={VALUES[i]!} />
      </div>
      <Button variant="secondary" size="sm" onClick={() => setI((n) => (n + 1) % VALUES.length)}>
        Next value
      </Button>
    </div>
  );
}
