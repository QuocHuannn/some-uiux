"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { BulkScopeConfirm, type BulkScope } from "@/components/ui/some-uiux/bulk-scope-confirm/bulk-scope-confirm";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Bulk Scope Confirm";
export const flush = true;

const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

const PAGE_SAMPLE = ["#48213 · Can’t export invoices to CSV", "#48207 · Duplicate charge on renewal", "#48199 · SSO loop after password reset", "#48190 · Webhook retries stopped", "#48188 · Seat count wrong after downgrade"];
const ALL_SAMPLE = ["#47011 · Mobile app logs out hourly", ...PAGE_SAMPLE];

export default function BulkScopeConfirmExample() {
  const [outcome, setOutcome] = useState("ok");
  const [extra, setExtra] = useState(0);
  const [note, setNote] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const all = 1251 + extra;
  // `count` is what the person confirmed; a real server would refuse when the set no longer has that many.
  const confirm = (scope: BulkScope, count: number) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    setNote("");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (outcome === "fail") return reject(new Error("timeout"));
      setNote(scope === "page" ? `Closed the ${count} tickets on this page.` : `Closed all ${count.toLocaleString("en-US")} matching tickets.`);
      resolve();
    }, 1000);
    return promise;
  };

  return (
    <div className="mx-auto grid w-full max-w-[480px] justify-items-center gap-3 px-4 py-10">
      <BulkScopeConfirm
        title="Close tickets"
        action="Close"
        noun={["ticket", "tickets"]}
        tone="neutral"
        page={{
          count: 25,
          sample: PAGE_SAMPLE,
          breakdown: [
            { label: "assigned to you", count: 19 },
            { label: "assigned to someone else", count: 4, risky: true },
            { label: "waiting on a refund", count: 2, risky: true },
          ],
        }}
        all={{
          count: all,
          sample: ALL_SAMPLE,
          breakdown: [
            { label: "assigned to you", count: 402 },
            { label: "unassigned", count: 772 + extra },
            { label: "assigned to someone else", count: 71, risky: true },
            { label: "waiting on a refund", count: 6, risky: true },
          ],
        }}
        onConfirm={confirm}
        onCancel={() => setNote("Cancelled. No tickets were closed.")}
      />
      <p role="status" className="min-h-5 w-full max-w-md text-[12.5px] text-muted-foreground">
        {note}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl aria-label="Outcome" size="sm" options={OUTCOMES} value={outcome} onValueChange={setOutcome} />
          </PanelRow>
          <PanelRow label="Inbox">
            <Button variant="secondary" size="sm" onClick={() => setExtra((n) => n + 7)}>
              7 new tickets match
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
