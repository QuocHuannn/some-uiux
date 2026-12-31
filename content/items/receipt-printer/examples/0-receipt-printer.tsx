"use client";

import { useState } from "react";
import { ReceiptPrinter, type ReceiptLine } from "@/components/ui/some-uiux/receipt-printer/receipt-printer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Receipt Printer";
export const flush = true;

const LINES: (ReceiptLine & { photo: string })[] = [
  { id: "notebook", name: "Field notebook", detail: "Moss, dotted", amount: 1850, photo: "/demo/stationery/notebook.webp" },
  { id: "pencils", name: "Cedar pencils", detail: "Tied, six", quantity: 2, amount: 640, photo: "/demo/stationery/cedar-pencils.webp" },
  { id: "ink", name: "Ink, midnight", detail: "50 ml", amount: 1200, photo: "/demo/stationery/ink-bottle.webp" },
];
const DETAILS = [
  { label: "Order", value: "PL-2071" },
  { label: "Date", value: "14 Mar, 10:42" },
  { label: "Card", value: "ending 4242" },
];

export default function ReceiptPrinterExample() {
  const [order, setOrder] = useState(0);
  const [answer, setAnswer] = useState<"paid" | "refused">("paid");
  return (
    <>
      <div className="mx-auto w-full max-w-[400px] px-5 py-8 sm:py-10">
        <div className="rounded-[22px] border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/.04),0_18px_40px_-24px_rgb(0_0_0/.22)] sm:p-5">
          <ReceiptPrinter
            key={order}
            merchant="Plume & Ledger"
            lines={LINES}
            adjustments={[{ id: "post", label: "Letterbox post", amount: 390 }]}
            details={DETAILS}
            code="PL-2071-0314"
            note="Returns within 30 days"
            footer="Paying with the card ending 4242"
            onPay={async () => {
              // Stands in for your payment call.
              await new Promise((r) => setTimeout(r, 1100));
              if (answer === "refused") return "Your bank said no. Nothing was taken.";
            }}
          >
            <div className="px-1 pt-1">
              <h3 className="text-[17px] font-semibold tracking-[-0.015em]">Your order</h3>
              <ul className="mt-4 grid gap-3.5">
                {LINES.map((l) => (
                  <li key={l.id} className="flex items-center gap-3.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.photo} alt="" className="size-14 rounded-xl bg-muted object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium">{l.name}</span>
                      <span className="block truncate text-[12.5px] text-muted-foreground">{l.detail}</span>
                    </span>
                    <span className="text-end text-[13.5px] tabular-nums">
                      ${((l.amount * (l.quantity ?? 1)) / 100).toFixed(2)}
                      {l.quantity && <span className="block text-[12px] text-muted-foreground">for {l.quantity}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 grid gap-1.5 border-t border-border pt-4 text-[13.5px]">
                <div className="flex justify-between text-muted-foreground">
                  <dt>Letterbox post</dt>
                  <dd className="tabular-nums">$3.90</dd>
                </div>
                <div className="flex justify-between font-medium">
                  <dt>Total</dt>
                  <dd className="tabular-nums">$47.20</dd>
                </div>
              </dl>
            </div>
          </ReceiptPrinter>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="The bank">
            <SegmentedControl aria-label="The bank" value={answer} onValueChange={(v) => setAnswer(v as "paid" | "refused")} options={[{ value: "paid", label: "Says yes" }, { value: "refused", label: "Says no" }]} />
          </PanelRow>
          <PanelRow label="Again">
            <Button size="sm" variant="secondary" onClick={() => setOrder((n) => n + 1)}>
              New order
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
