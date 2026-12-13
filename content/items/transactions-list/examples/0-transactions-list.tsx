"use client";

import { useState } from "react";
import { TransactionsList, type Transaction } from "@/components/ui/some-uiux/blocks/expense/transactions-list";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Transactions List";

const DATA: Transaction[] = [
  { id: "t1", merchant: "Copperleaf Kitchen", date: "2026-12-18", time: "12:40", amount: -142.6, category: "meals", account: "Card 4821", note: "Team lunch", receipt: true },
  { id: "t2", merchant: "Pinewire Cloud", date: "2026-12-18", time: "09:02", amount: -23.2, category: "software", account: "Card 1009", note: "Monthly plan", receipt: false },
  { id: "t3", merchant: "Northline Transit", date: "2026-12-18", time: "08:15", amount: -18.4, category: "transport", account: "Card 4821", note: "Airport train", receipt: true },
  { id: "t4", merchant: "Bếp Lá Saigon", date: "2026-12-17", time: "12:48", amount: -49.3, original: { amount: -1250000, currency: "VND" }, category: "meals", account: "Card 4821", note: "Client lunch", receipt: true },
  { id: "t5", merchant: "Fieldline Mobile", date: "2026-12-17", amount: -45, category: "utilities", account: "Bank 7730", receipt: true },
  { id: "t6", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: -486, category: "travel", account: "Card 1009", note: "2 nights", receipt: true },
  { id: "t7", merchant: "Skyway Air", date: "2026-12-16", amount: -612.3, category: "travel", account: "Card 1009", note: "Porto to Lisbon", receipt: true },
  { id: "t8", merchant: "Refund: Skyway Air", date: "2026-12-16", amount: 64, category: "travel", account: "Card 1009", note: "Seat upgrade", receipt: true },
  { id: "t9", merchant: "Paperlane Supply", date: "2026-12-15", amount: -86.45, category: "office", account: "Card 4821", note: "Notebooks and pens", receipt: false },
  { id: "t10", merchant: "Gridlight Power", date: "2026-12-01", time: "07:04", amount: -93.2, category: "utilities", account: "Bank 7730", receipt: true },
  { id: "t11", merchant: "Gridlight Power", date: "2026-12-01", time: "07:00", amount: -93.2, category: "utilities", account: "Bank 7730", receipt: true },
];

type State = "data" | "loading" | "empty";

export default function Example() {
  const [state, setState] = useState<State>("data");
  const [rows, setRows] = useState(DATA);
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[760px]">
        <TransactionsList
          key={run}
          transactions={state === "empty" ? [] : rows}
          loading={state === "loading"}
          today="2026-12-18"
          onAdd={() => undefined}
          onOpen={() => undefined}
          onAttachReceipt={(t) => setRows((r) => r.map((x) => (x.id === t.id ? { ...x, receipt: true } : x)))}
          onRecategorize={(ids, category) => setRows((r) => r.map((x) => (ids.includes(x.id) ? { ...x, category } : x)))}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={(v) => setState(v as State)}
              options={[
                { value: "data", label: "Data" },
                { value: "loading", label: "Loading" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setState("data");
                setRows(DATA);
                setRun((r) => r + 1);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
