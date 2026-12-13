"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Button } from "@/components/ui/some-uiux/button";
import { createAgentRun } from "@/lib/some-uiux/run";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Approval Prompt";

const DETAIL = "Hi team 👋 The pricing comparison is ready.\nPlan A $8 · Plan B $6.99 · Plan C $7.75 per seat.\nFull report: docs.example.com/pricing-report";

export default function ApprovalPromptExample() {
  const run = useMemo(() => createAgentRun(), []);
  const n = useRef(0);

  const ask = useCallback(() => {
    n.current += 1;
    run.emit({ type: "approval.request", id: `post-${n.current}`, actor: "writer", title: "Post the pricing report to #pricing", detail: DETAIL });
  }, [run]);

  // The first request is already waiting when the page opens.
  useEffect(() => {
    run.emit([{ type: "actor", actor: { id: "writer", type: "agent", label: "Writer", model: "Atlas 5" } }]);
    if (n.current === 0) ask();
  }, [run, ask]);

  return (
    <>
      <div className="mx-auto w-full max-w-[460px] pb-3">
        <ApprovalPrompt run={run} live={false} />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={ask}>
            Ask for approval
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
