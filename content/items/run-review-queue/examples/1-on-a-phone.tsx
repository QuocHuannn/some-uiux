"use client";

import { useEffect, useMemo, useState } from "react";
import { RunReviewQueue } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";
import { makeRuns } from "../demo";

export const title = "On a phone";

export default function OnAPhone() {
  const [now, setNow] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setNow(Date.now()), []);
  const runs = useMemo(() => (now === undefined ? [] : makeRuns(now)), [now]);
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <RunReviewQueue className="h-[40rem]" runs={runs} now={now} />
    </div>
  );
}
