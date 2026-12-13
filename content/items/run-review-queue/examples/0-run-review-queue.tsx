"use client";

import { useEffect, useRef, useState } from "react";
import { RunReviewQueue } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";
import { SESSION, makeRuns } from "../demo";

export const title = "Run Review Queue";

export default function RunReviewQueueExample() {
  const [base] = useState(() => Date.now());
  const [run, setRun] = useState(0);
  const [session, setSession] = useState(true);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);
  const [runs] = useState(() => makeRuns(base));

  const onExport = async () => {
    await new Promise((r) => setTimeout(r, 700));
    if (failRef.current) {
      setFail(false);
      throw new Error("The eval store did not answer. Your reviews are kept; try again.");
    }
  };

  return (
    <>
      <RunReviewQueue key={`${run}-${session}`} runs={runs} now={base} defaultReviews={session ? SESSION : {}} onExport={onExport} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={session} onPressedChange={setSession}>
              Session under way
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
              Fail the next export
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
