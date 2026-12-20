"use client";

import { useState } from "react";
import { GraceSend } from "@/components/ui/some-uiux/grace-send/grace-send";

export const title = "Payout run";
export const flush = true;

const PAYEES = [
  { name: "Lena Varga", amount: 1840 },
  { name: "Kwame Asante", amount: 1215.5 },
  { name: "Ines Moreau", amount: 960 },
];
const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default function PayoutRunExample() {
  const [runs, setRuns] = useState(0);
  const total = PAYEES.reduce((sum, p) => sum + p.amount, 0);
  return (
    <div className="mx-auto grid w-full max-w-[400px] gap-3 px-4 py-10">
      <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[14px] font-semibold">Contractor payouts</h3>
          <span className="text-[12px] text-muted-foreground">Week 51</span>
        </div>
        <ul className="mt-3 grid gap-1.5 text-[13px]">
          {PAYEES.map((p) => (
            <li key={p.name} className="flex justify-between gap-3">
              <span className="truncate">{p.name}</span>
              <span className="tabular-nums">{money(p.amount)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[13px] font-medium">
          <span>Total</span>
          <span className="tabular-nums">{money(total)}</span>
        </div>
        <div className="mt-4">
          <GraceSend
            size="lg"
            delay={4000}
            onSend={() => setRuns((n) => n + 1)}
            countdownLabel={(s) => `Paying out in ${s}s`}
            sentLabel="Paid"
            cancelledText="Cancelled. No money moved."
            resetAfter={2400}
          >
            Pay {money(total)}
          </GraceSend>
        </div>
      </div>
      <p className="text-[12.5px] text-muted-foreground" aria-live="polite">
        {runs > 0 ? `Payout runs sent: ${runs}` : "Bank transfers cannot be recalled, so the run waits 4 seconds."}
      </p>
    </div>
  );
}
