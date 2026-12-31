"use client";

import { useEffect, useRef, useState } from "react";
import { ReceiptPrinter, type ReceiptPrinterStatus } from "@/components/ui/some-uiux/receipt-printer/receipt-printer";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Your own payment and keeping";
export const flush = true;

const SEATS = [
  { id: "a", name: "Matinee, row F", detail: "Seats 11 and 12", quantity: 2, amount: 2800 },
  { id: "b", name: "Programme", amount: 500 },
];

export default function YourOwnPaymentExample() {
  const [status, setStatus] = useState<ReceiptPrinterStatus>("failed");
  const [sent, setSent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="mx-auto w-full max-w-[360px] px-5 py-8 sm:py-10">
      <ReceiptPrinter
        merchant="Lantern Theatre"
        lines={SEATS}
        adjustments={[{ id: "member", label: "Member, 10% off", amount: -610 }]}
        note="Doors open at 14:30"
        code="LT-88-F11"
        status={status}
        error="The card has expired. Pick another one and try again."
        onPay={() => {
          setStatus("paying");
          timer.current = setTimeout(() => setStatus("paid"), 900);
        }}
        keep={["download"]}
        onKeep={async () => {
          await new Promise((r) => setTimeout(r, 700));
          setSent(true);
        }}
        labels={{ download: "Send to my email", downloaded: "Sent" }}
      >
        <div className="flex h-full flex-col justify-between gap-6 rounded-2xl bg-muted/60 p-5">
          <div>
            <p className="text-[12.5px] text-muted-foreground">Sunday 22 March, 15:00</p>
            <h3 className="mt-1 text-[22px] leading-7 font-semibold tracking-[-0.02em] text-balance">The Clockmaker&apos;s Daughter</h3>
          </div>
          <p className="text-[13px] leading-5 text-muted-foreground">Two seats in row F, held for you until 12:00.</p>
        </div>
      </ReceiptPrinter>
      <div className="mt-1 flex justify-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            clearTimeout(timer.current);
            setSent(false);
            setStatus("idle");
          }}
        >
          {sent ? "Sent. Start again" : "Start again"}
        </Button>
      </div>
    </div>
  );
}
