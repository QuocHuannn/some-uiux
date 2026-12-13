"use client";

import { ResponseStats, RESPONSE_SAMPLE, sampleAt, type ResponseSample } from "@/components/ui/some-uiux/response-stats/response-stats";

export const title = "Still frames";

const FRAMES: [ResponseSample, number][] = [
  [RESPONSE_SAMPLE, 200],
  [RESPONSE_SAMPLE, 2500],
  [RESPONSE_SAMPLE, 1e9],
  [{ ...RESPONSE_SAMPLE, outcome: "stopped", cutAt: 3000 }, 1e9],
  [{ ...RESPONSE_SAMPLE, outcome: "failed", cutAt: 1600, error: "Connection reset by the provider" }, 1e9],
];

export default function StillFramesExample() {
  return (
    <div className="mx-auto flex w-full max-w-[528px] flex-col gap-3 py-6">
      {FRAMES.map(([s, t], i) => {
        const f = sampleAt(s, t);
        return <ResponseStats key={i} model={s.model} status={f.status} usage={f.usage} pricing={s.pricing} timings={f.timings} error={f.error} onRetry={() => {}} />;
      })}
    </div>
  );
}
