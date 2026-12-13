"use client";

import { ResponseStats, RESPONSE_SAMPLE, sampleAt } from "@/components/ui/some-uiux/response-stats/response-stats";

export const title = "Done, with Details open";

const done = sampleAt(RESPONSE_SAMPLE, 1e9);

export default function DoneDetailsExample() {
  return (
    <div className="mx-auto w-full max-w-[528px] py-6">
      <ResponseStats model={RESPONSE_SAMPLE.model} status="done" usage={done.usage} pricing={RESPONSE_SAMPLE.pricing} timings={done.timings} defaultExpanded />
    </div>
  );
}
