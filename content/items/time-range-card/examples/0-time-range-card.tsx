"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { TimeRangeCard } from "@/components/ui/some-uiux/blocks/schedule/time-range-card";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Time Range Card";

export default function TimeRangeCardExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[420px]">
        <TimeRangeCard
          key={run}
          title="Focus block"
          description="Thursday, December 3"
          defaultValue={{ start: 540, end: 660 }}
          min={420}
          max={1260}
          onApply={() => {}}
          onCancel={() => {}}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
