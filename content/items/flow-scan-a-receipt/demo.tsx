"use client";

import { useState } from "react";
import { ScanAReceiptFlow, type ScanAReceiptStage } from "@/components/ui/some-uiux/flows/scan-a-receipt";
import type { ReceiptEvent, ReceiptField, ReceiptSample } from "@/components/ui/some-uiux/blocks/expense/receipt-capture";
import type { Transaction } from "@/components/ui/some-uiux/blocks/expense/expense-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const TODAY = "2026-12-17";
const RATE = 25355;

const LINES: [string, string][] = [
  ["Phở bò x4", "340.000"],
  ["Gỏi cuốn x2", "120.000"],
  ["Cơm tấm x3", "285.000"],
  ["Trà đá x6", "60.000"],
  ["Cà phê sữa x5", "225.000"],
  ["VAT 8%", "82.400"],
  ["Phí dịch vụ", "137.600"],
];

/** The paper receipt the sample "scans". */
const PAPER = (
  <div className="flex w-[78%] max-w-56 -rotate-2 flex-col gap-1 rounded-sm bg-[#fbfaf7] px-4 py-4 font-mono text-[10.5px] text-[#3f3a33] shadow-[0_6px_18px_rgb(0_0_0/0.12)]">
    <span className="text-center text-[12px] font-semibold tracking-wide">BẾP LÁ SAIGON</span>
    <span className="mb-1.5 text-center text-[10px] text-[#6b6458]">17/12/2026 12:48</span>
    {LINES.map(([name, price]) => (
      <span key={name} className="flex justify-between gap-2">
        <span>{name}</span>
        <span>{price}</span>
      </span>
    ))}
    <span className="mt-1 flex justify-between border-t border-dashed border-[#cfc8bb] pt-1.5 font-semibold">
      <span>TỔNG</span>
      <span>1.250.000 ₫</span>
    </span>
  </div>
);

const SAMPLES: ReceiptSample[] = [{ id: "saigon", label: "Sample: a lunch in Saigon", preview: PAPER }];

/** The list before the lunch is saved. */
const BEFORE: Transaction[] = [
  { id: "t1", merchant: "Northline Transit", date: TODAY, time: "08:15", amount: -18.4, category: "transport", account: "Card 4821", note: "Airport train", receipt: true },
  { id: "t2", merchant: "Pinewire Cloud", date: TODAY, time: "07:02", amount: -23.2, category: "software", account: "Card 1009", note: "Monthly plan", receipt: false },
  { id: "t3", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: -486, category: "travel", account: "Card 1009", note: "2 nights", receipt: true },
  { id: "t4", merchant: "Skyway Air", date: "2026-12-16", amount: -612.3, category: "travel", account: "Card 1009", note: "Porto to Saigon", receipt: true },
  { id: "t5", merchant: "Refund: Skyway Air", date: "2026-12-16", amount: 64, category: "travel", account: "Card 1009", note: "Seat upgrade", receipt: true },
  { id: "t6", merchant: "Paperlane Supply", date: "2026-12-15", amount: -86.45, category: "office", account: "Card 4821", note: "Notebooks and pens", receipt: false },
  { id: "t7", merchant: "Fieldline Mobile", date: "2026-12-14", amount: -45, category: "utilities", account: "Bank 7730", receipt: true },
];

/** The saved lunch as a row of the list. */
function toRow(fields: ReceiptField[]): Transaction {
  const get = (key: string) => fields.find((f) => f.key === key)?.value;
  const vnd = Number(get("total") ?? 0);
  return {
    id: `r-${Date.now()}`,
    merchant: String(get("merchant") ?? "Receipt"),
    date: TODAY,
    time: "12:48",
    amount: -Math.round((vnd / RATE) * 100) / 100,
    original: { amount: -vnd, currency: "VND" },
    category: String(get("category") ?? "meals"),
    account: String(get("account") ?? "Card 4821"),
    note: "Client lunch",
    receipt: true,
  };
}

const SAVED = toRow([
  { key: "merchant", label: "Merchant", value: "Bếp Lá Saigon", confidence: 1 },
  { key: "total", label: "Total", value: 1250000, confidence: 1 },
  { key: "category", label: "Category", value: "meals", confidence: 1 },
]);

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

/** The agent's reading in four steps; `pace` is the pause per step (slow when the frame opens mid-read). */
function reader(pace: number) {
  return async function* read(_source: unknown, signal: AbortSignal): AsyncGenerator<ReceiptEvent> {
    yield { type: "step", id: "find", title: "Found the receipt", detail: "Cropped and straightened", status: "active" };
    await wait(pace, signal);
    yield { type: "step", id: "find", title: "Found the receipt", detail: "Cropped and straightened", status: "done" };
    yield { type: "step", id: "text", title: "Read the text", detail: "Vietnamese, 11 lines", status: "active" };
    await wait(pace, signal);
    yield { type: "step", id: "text", title: "Read the text", detail: "Vietnamese, 11 lines", status: "done" };
    yield { type: "field", field: { key: "merchant", label: "Merchant", value: "Bếp Lá Saigon", confidence: 0.98 } };
    yield { type: "field", field: { key: "date", label: "Date", value: "2026-12-17T12:48", display: "Thu, Dec 17, 12:48 PM", kind: "date", confidence: 0.96 } };
    yield { type: "step", id: "match", title: "Matched the amounts", detail: "Items 1,030,000 + VAT 82,400 + fee 137,600", status: "active" };
    await wait(pace * 3, signal);
    yield { type: "step", id: "match", title: "Matched the amounts", detail: "Items 1,030,000 + VAT 82,400 + fee 137,600", status: "done" };
    yield { type: "field", field: { key: "total", label: "Total", value: 1250000, display: "1,250,000 ₫", note: "about $49.30 · VAT 82,400 ₫", kind: "money", confidence: 0.99 } };
    yield {
      type: "field",
      field: { key: "fee", label: "Service fee", value: 137600, display: "137,600 ₫", kind: "money", confidence: 0.62, reason: "The fee is 13.4% of the subtotal, more than the usual 5 to 10%. It may include a tip." },
    };
    yield { type: "step", id: "usd", title: "Converted to USD", detail: "At 25,355 ₫ to the dollar", status: "active" };
    await wait(pace, signal);
    yield { type: "step", id: "usd", title: "Converted to USD", detail: "At 25,355 ₫ to the dollar", status: "done" };
    yield { type: "field", field: { key: "category", label: "Category", value: "meals", kind: "category", confidence: 0.91 } };
    yield { type: "field", field: { key: "account", label: "Paid with", value: "Card 4821", confidence: 0.88 } };
  };
}

const STAGES: ScanAReceiptStage[] = ["capture", "reading", "review", "saved"];

/** The journey opened at `start` (0 capture, 1 reading, 2 review, 3 saved), then live from there. */
export function ScanAReceiptDemo({ start }: { start: number }) {
  const at = STAGES[Math.min(3, Math.max(0, start))]!;
  const [run, setRun] = useState(0);
  const [rows, setRows] = useState(() => (at === "saved" ? [SAVED, ...BEFORE] : BEFORE));
  // A frame opened mid-read reads slowly so the steps can be followed; one opened at review has it read already.
  const [read] = useState(() => reader(at === "reading" ? 1500 : at === "review" ? 90 : 350));

  const restart = () => {
    setRows(at === "saved" ? [SAVED, ...BEFORE] : BEFORE);
    setRun((r) => r + 1);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[860px] px-4 py-8 sm:py-10">
        <ScanAReceiptFlow
          key={run}
          defaultStage={at}
          read={read}
          fields={["merchant", "date", "total", "fee", "category", "account"]}
          samples={SAMPLES}
          defaultSample={at === "reading" || at === "review" ? "saigon" : undefined}
          onSave={(fields) =>
            new Promise<void>((resolve) =>
              setTimeout(() => {
                setRows([toRow(fields), ...BEFORE]);
                resolve();
              }, 700),
            )
          }
          transactions={rows}
          today={TODAY}
          onRecategorize={(ids, category) => setRows((r) => r.map((x) => (ids.includes(x.id) ? { ...x, category } : x)))}
          onAttachReceipt={(t) => setRows((r) => r.map((x) => (x.id === t.id ? { ...x, receipt: true } : x)))}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
