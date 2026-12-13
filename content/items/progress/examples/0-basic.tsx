"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Upload row";

const TOTAL_MB = 31.2;

export default function ProgressExample() {
  const [pct, setPct] = useState(41);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setPct((p) => (p >= 100 ? 8 : Math.min(100, p + 1))), 700);
    return () => clearInterval(t);
  }, [paused]);

  const done = ((TOTAL_MB * pct) / 100).toFixed(1);
  const left = Math.max(1, Math.round(((100 - pct) / 100) * 52));

  return (
    <div className="flex w-full flex-col items-center gap-7 pt-[25px] pb-6">
      <div className="w-full mx-auto max-w-[448px] rounded-2xl border bg-card p-4">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-[10px] font-semibold text-muted-foreground">
            XLSX
          </div>
          <Progress
            className="min-w-0 flex-1"
            label="q3-forecast-final.xlsx"
            value={pct}
            valueLabel="top"
            helper={`${done} of ${TOTAL_MB} MB, about ${left} seconds left`}
          />
        </div>
        <div className="mt-4 border-t pt-4">
          <Progress
            label="Preparing export"
            indeterminate
            helper="Building the workbook from 4 sources"
          />
        </div>
      </div>
      <Button variant="secondary" size="sm" onClick={() => setPaused((p) => !p)}>
        {paused ? "Resume demo" : "Pause demo"}
      </Button>
    </div>
  );
}
