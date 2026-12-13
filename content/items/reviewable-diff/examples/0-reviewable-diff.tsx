"use client";

import { useRef, useState } from "react";
import { ReviewableDiff } from "@/components/ui/some-uiux/reviewable-diff/reviewable-diff";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { FILES } from "../data";

export const title = "Reviewable Diff";

export default function ReviewableDiffExample() {
  const [run, setRun] = useState(0);
  const calls = useRef(0);
  const apply = () =>
    new Promise<void>((resolve, reject) => {
      calls.current += 1;
      const fail = calls.current === 1;
      setTimeout(() => (fail ? reject(new Error("src/billing/invoice.ts changed on disk since the agent read it. Reload the review to apply.")) : resolve()), 900);
    });
  return (
    <div className="mx-auto w-full max-w-[820px] py-4">
      <ReviewableDiff key={run} files={FILES} onApply={apply} />
      <ExamplePanel>
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              calls.current = 0;
              setRun((r) => r + 1);
            }}
          >
            Reset review
          </Button>
          <span className="text-[12.5px] text-muted-foreground">Decide every change, then Apply. The first Apply fails so the message can be seen.</span>
        </div>
      </ExamplePanel>
    </div>
  );
}
