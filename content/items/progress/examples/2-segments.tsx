"use client";

import { useState } from "react";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Segments";

const STEPS: [number, number][] = [[24, 6], [30, 5], [12, 9]];

export default function ProgressSegmentsExample() {
  const [i, setI] = useState(0);
  const [done, doing] = STEPS[i]!;
  return (
    <div className="pt-[25px] pb-[23px] flex w-full flex-col gap-5 text-[12px] text-muted-foreground">
      <p className="-mb-[8px] leading-[16px]">Done and in progress over one max. The readout is the first part; hover a part for its count. Moving it slides the fills (280ms)</p>
      <div className="mx-auto flex w-full max-w-[448px] flex-col items-start gap-4">
      <Progress
        className="w-full"
        aria-label="Issues"
        segments={[
          { label: "Done", value: done, tone: "success" },
          { label: "In progress", value: doing, tone: "info" },
        ]}
        max={39}
        readout
        unit="issues"
      />
      <Button variant="secondary" size="sm" onClick={() => setI((n) => (n + 1) % STEPS.length)}>Move</Button>
      </div>
    </div>
  );
}
