"use client";

import { useState } from "react";
import { RunReviewQueue } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";
import { makeRuns } from "../demo";

export const title = "On a phone";

export default function OnAPhone() {
  const [now] = useState(() => Date.now());
  const [runs] = useState(() => makeRuns(now));
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <RunReviewQueue className="h-[40rem]" runs={runs} now={now} />
    </div>
  );
}
