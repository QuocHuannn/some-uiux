"use client";

import { useState } from "react";
import { ReceiptCapture, type ReceiptEvent, type ReceiptSample } from "@/components/ui/some-uiux/blocks/expense/receipt-capture";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Receipt Capture";

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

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
    <span className="mb-1.5 text-center text-[10px] text-[#7a7266]">17/12/2026 12:48</span>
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

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

/** The agent's reading: four steps and the fields they find, about 1.7 seconds in all. */
async function* read(_source: unknown, signal: AbortSignal): AsyncGenerator<ReceiptEvent> {
  yield { type: "step", id: "find", title: "Found the receipt", detail: "Cropped and straightened", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "find", title: "Found the receipt", detail: "Cropped and straightened", status: "done" };
  yield { type: "step", id: "text", title: "Read the text", detail: "Vietnamese, 11 lines", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "text", title: "Read the text", detail: "Vietnamese, 11 lines", status: "done" };
  yield { type: "field", field: { key: "merchant", label: "Merchant", value: "Bếp Lá Saigon", confidence: 0.98 } };
  yield { type: "field", field: { key: "date", label: "Date", value: "2026-12-17T12:48", display: "Thu, Dec 17, 12:48 PM", kind: "date", confidence: 0.96 } };
  yield { type: "step", id: "match", title: "Matched the amounts", detail: "Items 1,030,000 + VAT 82,400 + fee 137,600", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "match", title: "Matched the amounts", detail: "Items 1,030,000 + VAT 82,400 + fee 137,600", status: "done" };
  yield { type: "field", field: { key: "total", label: "Total", value: 1250000, display: "1,250,000 ₫", note: "about $49.30 · VAT 82,400 ₫", kind: "money", confidence: 0.99 } };
  yield {
    type: "field",
    field: { key: "fee", label: "Service fee", value: 137600, display: "137,600 ₫", kind: "money", confidence: 0.62, reason: "The fee is 13.4% of the subtotal, more than the usual 5 to 10%. It may include a tip." },
  };
  yield { type: "step", id: "usd", title: "Converted to USD", detail: "At 25,355 ₫ to the dollar", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "usd", title: "Converted to USD", detail: "At 25,355 ₫ to the dollar", status: "done" };
  yield { type: "field", field: { key: "category", label: "Category", value: "meals", kind: "category", confidence: 0.91 } };
  yield { type: "field", field: { key: "account", label: "Paid with", value: "Card 4821", confidence: 0.88 } };
  await wait(200, signal);
}

export default function Example() {
  const [start, setStart] = useState(true);
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[860px]">
        <ReceiptCapture
          key={`${run}-${start}`}
          read={read}
          fields={["merchant", "date", "total", "fee", "category", "account"]}
          samples={SAMPLES}
          defaultSample={start ? "saigon" : undefined}
          onSave={() => new Promise<void>((resolve) => setTimeout(resolve, 700))}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={start} icon={start ? <Check className="-ml-0.5" /> : undefined} className={start ? PRESSED : UNPRESSED} onClick={() => setStart((v) => !v)}>
              Start on the sample
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
              Read again
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
