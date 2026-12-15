"use client";

import { useRef, useState } from "react";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";

export const title = "Failure and retry";

const wait = (ms: number) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  window.setTimeout(resolve, ms);
  return promise;
};

/** The first attempt fails with a long message, the retry goes through: the card stays open between them. */
export default function FailureAndRetryExample() {
  const attempts = useRef(0);
  const [cancelled, setCancelled] = useState(false);
  return (
    <div className="mx-auto flex min-h-[320px] w-full max-w-md flex-col items-start justify-end gap-3 p-4 sm:p-6">
      <p className="max-w-sm text-[12.5px] text-muted-foreground">
        The first try fails and says why; Try again goes through. The button sits at the bottom of the stage, so the card grows upward from it.
      </p>
      <ConfirmPopover
        tone="neutral"
        side="top"
        title="Cancel the Growth plan for the Fernhill Analytics workspace and every project inside it?"
        description="Billing stops at the end of this cycle on the 28th. The 14 seats, scheduled reports and the 90 day history are kept read only for 30 days, then removed."
        confirmLabel="Cancel plan"
        cancelLabel="Keep plan"
        pendingLabel="Cancelling"
        doneLabel="Cancelled"
        errorTitle="The plan is still active"
        onConfirm={async ({ setProgress }) => {
          attempts.current += 1;
          setProgress(0.2);
          await wait(500);
          setProgress(0.55);
          await wait(500);
          if (attempts.current === 1) throw new Error("The payment provider took too long to confirm the cancellation of subscription ws_fernhill_growth_annual_2026. Nothing was charged.");
          setProgress(1);
        }}
        onDone={() => {
          attempts.current = 0;
          setCancelled(true);
        }}
      >
        Cancel subscription
      </ConfirmPopover>
      <span className="text-[12.5px] text-muted-foreground" aria-live="polite">
        {cancelled ? "The plan is cancelled. Press again to replay." : "Plan: Growth, renews on the 28th"}
      </span>
    </div>
  );
}
