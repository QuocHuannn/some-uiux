"use client";

import { LineReplay } from "@/components/ui/some-uiux/line-replay/line-replay";
import { MOMENTS, POINTS } from "./demo-data";

export const title = "Line Replay";

export default function LineReplayExample() {
  return (
    <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6">
      <LineReplay
        title="Launch day"
        description="People on the site every five minutes on Tuesday 3 November 2026, local time. Illustrative data."
        data={POINTS}
        moments={MOMENTS}
        seriesLabel="Launch day"
        baselineLabel="Typical Tuesday"
        valueLabel="On site"
      />
    </div>
  );
}
