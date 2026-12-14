"use client";

import { useEffect, useMemo, useState } from "react";
import { RunReviewQueue } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";
import { makeRuns } from "../demo";

export const title = "Your own labels";

const LABELS = [
  { id: "broke-policy", label: "Broke a policy" },
  { id: "promised-date", label: "Promised a date" },
  { id: "wrong-currency", label: "Wrong currency" },
];

export default function YourOwnLabels() {
  const [now, setNow] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setNow(Date.now()), []);
  const runs = useMemo(() => (now === undefined ? [] : makeRuns(now).slice(3, 7)), [now]);
  return <RunReviewQueue className="h-[32rem]" title="Billing answers" runs={runs} now={now} labels={LABELS} />;
}
