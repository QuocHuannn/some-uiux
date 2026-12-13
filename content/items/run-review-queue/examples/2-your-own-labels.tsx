"use client";

import { useState } from "react";
import { RunReviewQueue } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";
import { makeRuns } from "../demo";

export const title = "Your own labels";

const LABELS = [
  { id: "broke-policy", label: "Broke a policy" },
  { id: "promised-date", label: "Promised a date" },
  { id: "wrong-currency", label: "Wrong currency" },
];

export default function YourOwnLabels() {
  const [now] = useState(() => Date.now());
  const [runs] = useState(() => makeRuns(now).slice(3, 7));
  return <RunReviewQueue className="h-[32rem]" title="Billing answers" runs={runs} now={now} labels={LABELS} />;
}
