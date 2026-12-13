"use client";

import { useState } from "react";
import { CancelAnIdleSubscriptionFlow } from "@/components/ui/some-uiux/flows/cancel-an-idle-subscription";
import type { Subscription } from "@/components/ui/some-uiux/blocks/expense/subscriptions";
import type { Transaction } from "@/components/ui/some-uiux/blocks/expense/expense-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const TODAY = "2026-12-18";
const IDLE = "quietroom";

const SUBSCRIPTIONS: Subscription[] = [
  { id: IDLE, name: "Quietroom Focus", category: "office", amount: 11.99, cadence: "monthly", next: "2026-12-19", account: "Card 4821", history: [11.99, 11.99, 11.99, 11.99, 11.99, 11.99], lastUsed: "2026-10-18" },
  { id: "fieldline", name: "Fieldline Mobile", category: "utilities", amount: 45, cadence: "monthly", next: "2026-12-22", account: "Bank 7730", history: [45, 45, 45, 45, 45, 45], lastUsed: "2026-12-17" },
  { id: "northline", name: "Northline Pass", category: "transport", amount: 64, cadence: "monthly", next: "2027-01-01", account: "Card 4821", history: [64, 64, 64, 64, 64, 64], lastUsed: "2026-12-16" },
  { id: "pinewire", name: "Pinewire Cloud", category: "software", amount: 23.2, cadence: "monthly", next: "2027-01-03", account: "Card 1009", history: [19, 19, 19, 19, 19, 23.2], lastUsed: "2026-12-18" },
  { id: "inkbook", name: "Inkbook Team", category: "software", amount: 122.19, cadence: "monthly", next: "2027-01-08", account: "Card 1009", history: [122.19, 122.19, 122.19, 122.19, 122.19, 122.19], lastUsed: "2026-12-17" },
  { id: "brightdesk", name: "Brightdesk Design", category: "software", amount: 180, cadence: "yearly", next: "2027-01-14", account: "Card 1009", history: [180, 180], lastUsed: "2026-12-15" },
];

/** Six months of charges for every plan, on the day each one bills. */
const TRANSACTIONS: Transaction[] = SUBSCRIPTIONS.filter((s) => s.cadence === "monthly").flatMap((s) =>
  [7, 8, 9, 10, 11, 12].map((month, i) => {
    const day = s.next.slice(8);
    return { id: `${s.id}-${month}`, merchant: s.name, date: `2026-${String(month).padStart(2, "0")}-${day}`, amount: -(s.history?.[i] ?? s.amount), category: s.category, account: s.account, note: "Monthly plan", receipt: true };
  }),
).filter((t) => t.date <= TODAY);

/** The journey opened at `start` (0 subscriptions, 1 the idle plan's details, 2 cancelled), then live from there. */
export function CancelAnIdleSubscriptionDemo({ start }: { start: number }) {
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[720px] px-4 py-8 sm:py-10">
        <CancelAnIdleSubscriptionFlow
          key={run}
          subscriptions={SUBSCRIPTIONS}
          transactions={TRANSACTIONS}
          today={TODAY}
          unusedAfter={30}
          defaultOpen={start === 1 ? IDLE : undefined}
          defaultCancelled={start === 2 ? IDLE : undefined}
          onCancel={() => sleep(600)}
          onKeep={() => {}}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
