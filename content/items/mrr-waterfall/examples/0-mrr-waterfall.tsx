"use client";

import { MrrWaterfall } from "@/components/ui/some-uiux/mrr-waterfall/mrr-waterfall";
import { PERIODS } from "./demo-data";

export const title = "MRR Waterfall";

export default function MrrWaterfallExample() {
  return (
    <div className="mx-auto w-full max-w-[920px] p-4 sm:p-6">
      <MrrWaterfall periods={PERIODS} />
    </div>
  );
}
