"use client";

import { useState } from "react";
import { HoldButton } from "@/components/ui/some-uiux/hold-button/hold-button";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Hold Button";
export const flush = true;

export default function HoldButtonExample() {
  const [run, setRun] = useState(0);
  return (
    <div className="flex justify-center px-4 py-4">
      <div className="w-full max-w-[420px] rounded-2xl border bg-card px-5 pb-[22px] pt-5">
        <div className="text-[12.5px] leading-4 text-muted-foreground">Support agent · order 9034</div>
        <div className="mt-1 text-[15px] font-semibold text-foreground">Refund $240.00 to Maren Okafor</div>
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">Two parcels were charged; the carrier log shows one returned to the depot.</p>
        <div className="mt-4">
          <HoldButton key={run} tone="danger" doneLabel="Refunded $240.00" busyLabel="Refunding…" onComplete={() => new Promise((r) => setTimeout(r, 900))}>
            Hold to refund $240.00
          </HoldButton>
        </div>
        <Button variant="ghost" size="sm" className="mt-4" onClick={() => setRun((n) => n + 1)}>
          Reset demo
        </Button>
      </div>
    </div>
  );
}
