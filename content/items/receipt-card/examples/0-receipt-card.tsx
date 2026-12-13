"use client";

import { useState } from "react";
import { ReceiptCard } from "@/components/ui/some-uiux/blocks/checkout/receipt-card";
import type { OrderLine } from "@/components/ui/some-uiux/blocks/checkout/checkout-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Receipt Card";

const LINES: OrderLine[] = [
  { id: "team", name: "Relay Team", detail: "3 seats, billed monthly", amount: 2400, quantity: 3 },
  { id: "history", name: "Run history, 1 year", detail: "Add-on", amount: 1000 },
];

export default function ReceiptCardExample() {
  const [promo, setPromo] = useState(true);
  const [next, setNext] = useState(true);
  const [sends, setSends] = useState(0);
  return (
    <div className="mx-auto w-full max-w-md py-4">
      <ReceiptCard
        lines={LINES}
        promo={promo ? { code: "LAUNCH40", label: "Launch week, 40% off", percentOff: 40 } : null}
        tax={{ label: "VAT 20%", rate: 0.2 }}
        result={{ receiptNumber: "R-2048-1193", paidAt: "2026-11-30T21:05:00Z", method: { brand: "visa", last4: "4242" } }}
        timeZone="UTC"
        merchant="Harborline Studio"
        email="dana@harborline.example"
        note="Renews on 30 Dec 2026 at $98.40."
        onDownload={() => undefined}
        onEmail={async () => {
          // Stands in for your mail call: the second resend fails so the error line can be seen.
          await new Promise((r) => setTimeout(r, 900));
          setSends((n) => n + 1);
          if (sends % 2 === 1) throw new Error("The mail server did not answer. Try again in a minute.");
        }}
        action={next ? <Button className="w-full">Open workspace</Button> : undefined}
      />
      <ExamplePanel>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" aria-pressed={promo} className={promo ? PRESSED : UNPRESSED} onClick={() => setPromo((v) => !v)}>
            Promo
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={next} className={next ? PRESSED : UNPRESSED} onClick={() => setNext((v) => !v)}>
            Next step
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
