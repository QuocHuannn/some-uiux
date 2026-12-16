"use client";

import { LineReplay } from "@/components/ui/some-uiux/line-replay/line-replay";
import { MOMENTS, POINTS } from "./demo-data";

export const title = "Line Replay";

export default function LineReplayExample() {
  return (
    <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6">
      <LineReplay
        title="Tour presale"
        description="Shoppers in the ticket queue, sampled every five minutes on Friday 6 November 2026. Illustrative data."
        data={POINTS}
        moments={MOMENTS}
        seriesLabel="Presale"
        baselineLabel="Average Friday"
        valueLabel="Shoppers"
      />
    </div>
  );
}
