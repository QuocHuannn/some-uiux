"use client";

import { useState } from "react";
import { StackTrace } from "@/components/ui/some-uiux/stack-trace/stack-trace";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Python traceback, folded";

const TRACE = `Traceback (most recent call last):
  File "/app/jobs/sync_orders.py", line 88, in <module>
    main()
  File "/app/jobs/sync_orders.py", line 74, in main
    totals = summarize(orders)
  File "/app/jobs/summary.py", line 31, in summarize
    return {k: round(v / count, 2) for k, v in sums.items()}
  File "/usr/lib/python3.12/site-packages/pandas/core/series.py", line 1112, in __getitem__
    return self._get_value(key)
ZeroDivisionError: division by zero`;

export default function PythonTracebackExample() {
  const [asked, setAsked] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[640px] py-4">
      <StackTrace
        trace={TRACE}
        defaultOpen={false}
        actions={
          <Button size="xs" variant="secondary" onClick={() => setAsked(true)} disabled={asked}>
            {asked ? "Asked" : "Ask to fix"}
          </Button>
        }
      />
    </div>
  );
}
