"use client";

import { useState } from "react";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Sizes";

export default function ProgressSizesExample() {
  const [jump, setJump] = useState(15);
  return (
    <div className="pt-[22px] pb-[25px] flex w-full flex-col items-center gap-[27px] text-[12px] text-muted-foreground">
      <div className="grid w-full mx-auto max-w-[448px] grid-cols-[minmax(0,1fr)] gap-5">
        <p className="-mb-[9px] text-center">Bar: sm 4px, md 6px, lg 8px</p>
        <Progress aria-label="Small" value={41} size="sm" />
        <Progress aria-label="Medium" value={41} size="md" />
        <Progress aria-label="Large" value={41} size="lg" />
      </div>
      <div className="grid w-full mx-auto max-w-[448px] grid-cols-[minmax(0,1fr)] gap-5">
        <p className="-mb-[9px] flex justify-center text-center text-balance">
          <span className="sm:whitespace-nowrap">One jump: the fill slides to the new value (280ms), and does nothing if the value is the same</span>
        </p>
        <div className="flex items-center gap-3">
          <Progress className="flex-1" aria-label="Jump" value={jump} />
          <Button variant="secondary" size="sm" onClick={() => setJump(85)}>To 85%</Button>
        </div>
      </div>
    </div>
  );
}
