"use client";

import { useState } from "react";
import { ResponseStats, RESPONSE_SAMPLE, sampleAt } from "@/components/ui/some-uiux/response-stats/response-stats";

export const title = "Failed, with Retry";

const failed = sampleAt({ ...RESPONSE_SAMPLE, outcome: "failed", cutAt: 1600, error: "Connection reset by the provider" }, 1e9);
const done = sampleAt(RESPONSE_SAMPLE, 1e9);

export default function FailedExample() {
  const [retried, setRetried] = useState(false);
  const f = retried ? done : failed;
  return (
    <div className="mx-auto w-full max-w-[528px] py-6">
      <ResponseStats model={RESPONSE_SAMPLE.model} status={f.status} usage={f.usage} pricing={RESPONSE_SAMPLE.pricing} timings={f.timings} error={f.error} onRetry={() => setRetried(true)} />
      <p className="mt-3 text-[13px] text-muted-foreground">{retried ? "Sent again and done." : "Press Retry to send the call again."}</p>
    </div>
  );
}
