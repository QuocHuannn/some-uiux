"use client";

import { useState } from "react";
import { BlockedButton } from "@/components/ui/some-uiux/blocked-button/blocked-button";

export const title = "Bills to pay";
export const flush = true;

/** Two people sign off every bill of the club. Some reasons have nothing on this page to go to. */
const BILLS = [
  { id: "hall", name: "Hall hire, December", from: "St Anne’s parish hall", amount: "€180.00", reason: "" },
  { id: "nets", name: "Two badminton nets", from: "Paid by Bente", amount: "€86.40", reason: "Bente cannot sign off her own bill. Ask Tomas" },
  { id: "tea", name: "Tea and biscuits", from: "Paid by Ravi", amount: "€23.15", reason: "The receipt is missing. We have asked Ravi for a photo" },
];

export default function BillsToPayExample() {
  const [signed, setSigned] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  return (
    <div className="mx-auto w-full max-w-lg px-3 py-6 sm:py-10">
      <ul className="divide-y rounded-2xl border bg-card shadow-xs">
        {BILLS.map((bill) => (
          <li key={bill.id} className="flex items-center gap-3 px-4 py-3.5">
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium">{bill.name}</span>
              <span className="block text-[12.5px] text-muted-foreground">
                {signed.includes(bill.id) ? "Signed off by you" : bill.from}, <span className="tabular-nums">{bill.amount}</span>
              </span>
            </span>
            <BlockedButton
              aria-label={`${signed.includes(bill.id) ? "Undo" : "Sign off"}: ${bill.name}`}
              variant="secondary"
              blockers={[bill.reason && { reason: bill.reason }]}
              onClick={() => {
                const undo = signed.includes(bill.id);
                setSigned((all) => (undo ? all.filter((id) => id !== bill.id) : [...all, bill.id]));
                setSaid(`${bill.name}: ${undo ? "no longer signed off" : "signed off by you"}.`);
              }}
            >
              {signed.includes(bill.id) ? "Undo" : "Sign off"}
            </BlockedButton>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
