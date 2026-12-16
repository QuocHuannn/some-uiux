"use client";

import { useRef, useState } from "react";
import { WalletCard, type WalletAction, type WalletEntry, type WalletPot } from "@/components/ui/some-uiux/wallet-card/wallet-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your ledger";

/** A household account in dollars: two pots, one of them a goal that is already reached. */
const POTS: WalletPot[] = [
  {
    id: "bills",
    name: "Bills and groceries",
    balance: 31275,
    weeks: [
      { label: "Nov 17", in: 180000, out: 96210 },
      { label: "Nov 24", in: 0, out: 41890 },
      { label: "Dec 1", in: 180000, out: 152300 },
      { label: "Dec 8", in: 0, out: 38544 },
    ],
  },
  {
    id: "trip",
    name: "Lisbon trip, summer 2027",
    balance: 250000,
    goal: 240000,
    weeks: [
      { label: "Nov 17", in: 20000, out: 0 },
      { label: "Nov 24", in: 20000, out: 0 },
      { label: "Dec 1", in: 20000, out: 0 },
      { label: "Dec 8", in: 30000, out: 0 },
    ],
  },
];

const ENTRIES: WalletEntry[] = [
  { id: "h1", potId: "bills", at: "Dec 13", title: "Corner market", detail: "Groceries for the week and a very long note that should truncate", amount: -8412 },
  { id: "h2", potId: "bills", at: "Dec 11", title: "Electricity", detail: "Direct debit", amount: -11632 },
  { id: "h3", potId: "trip", at: "Dec 8", title: "Weekly saving", amount: 30000 },
];

function later(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourLedgerExample() {
  const [result, setResult] = useState("declined");
  const resultRef = useRef(result);
  const [last, setLast] = useState("No action yet");
  return (
    <>
      <WalletCard
        className="mx-auto"
        pots={POTS}
        entries={ENTRIES}
        currency="USD"
        locale="en-US"
        incoming=""
        payoutAccounts={["Checking ending 8830"]}
        cards={["Debit card ending 1144", "Credit card ending 6021"]}
        topUpLimit={100000}
        todayLabel="Dec 16"
        onAction={async (action: WalletAction, signal) => {
          setLast(`${action.kind} ${(action.amount / 100).toFixed(2)} → ${action.to}`);
          await later(900, signal);
          if (resultRef.current === "declined") throw new Error("Your bank declined this transfer. Nothing moved; try a smaller amount or another account.");
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Ledger replies">
            <SegmentedControl
              size="sm"
              aria-label="Ledger replies"
              value={result}
              onValueChange={(v) => {
                resultRef.current = v;
                setResult(v);
              }}
              options={[
                { value: "ok", label: "Accepted" },
                { value: "declined", label: "Declined" },
              ]}
            />
          </PanelRow>
          <PanelRow label="onAction">
            <span className="truncate font-mono text-xs text-muted-foreground">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
