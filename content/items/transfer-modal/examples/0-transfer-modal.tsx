"use client";

import { useEffect, useRef, useState } from "react";
import { TransferModal } from "@/components/ui/some-uiux/blocks/checkout/transfer-modal";
import { formatAmount, type Transfer } from "@/components/ui/some-uiux/blocks/checkout/transfer-modal-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Transfer Modal";
export const flush = true;

const INVOICES: { id: string; transfer: Transfer; due: string }[] = [
  {
    id: "INV-2207",
    due: "Due Friday",
    transfer: {
      amount: 186_040,
      currency: "EUR",
      from: { name: "Studio main account", detail: "•••• 4821" },
      to: { name: "Halvorsen Print Shop", detail: "Oslo · •••• 0937" },
      rate: "1 EUR = 11.62 NOK",
      recipientReceives: { amount: 2_161_785, currency: "NOK" },
    },
  },
  {
    id: "INV-2211",
    due: "Due in 9 days",
    transfer: {
      amount: 42_500,
      currency: "EUR",
      from: { name: "Studio main account", detail: "•••• 4821" },
      to: { name: "Ferro & Daughters Framing", detail: "Lyon · •••• 5512" },
    },
  },
];

type Outcome = "sent" | "declined";

export default function TransferModalExample() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(0);
  const [paid, setPaid] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<Outcome>("sent");
  const invoice = INVOICES[current]!;
  const heading = useRef<HTMLHeadingElement>(null);
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const live = timers.current;
    return () => live.forEach((t) => window.clearTimeout(t));
  }, []);

  // Stands in for your payments API: waits a few seconds, then succeeds or declines as the panel said at the press.
  const send = (id: string) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const declined = outcome === "declined";
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      if (declined) return reject(new Error("The bank declined this transfer: daily limit reached. Try a smaller amount or another account."));
      setPaid((list) => (list.includes(id) ? list : [...list, id]));
      resolve();
    }, 3200);
    timers.current.add(t);
    return promise;
  };

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    // The modal hands focus back to the Pay button, which is disabled once its invoice is paid: land on the list instead.
    if (!next) requestAnimationFrame(() => {
      const at = document.activeElement;
      if (!at || at === document.body || at.closest("[inert]")) heading.current?.focus();
    });
  };

  return (
    <>
      <div className="relative isolate min-h-[520px] overflow-hidden bg-muted/40 px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h3 ref={heading} tabIndex={-1} className="text-[15px] font-semibold tracking-tight outline-none">Supplier invoices</h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">Pay from the studio account. Each transfer needs a review.</p>
          <ul className="mt-4 divide-y divide-border text-[13px]">
            {INVOICES.map((inv, i) => {
              const done = paid.includes(inv.id);
              return (
                <li key={inv.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{inv.transfer.to.name}</div>
                    <div className="text-[12px] text-muted-foreground">
                      {inv.id} · {done ? "Paid" : inv.due}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="tabular-nums">{formatAmount(inv.transfer.amount, inv.transfer.currency)}</span>
                    <Button
                      size="sm"
                      variant={done ? "secondary" : "primary"}
                      disabled={done}
                      aria-label={done ? `${inv.id} paid` : `Pay ${inv.id}`}
                      onClick={() => {
                        setCurrent(i);
                        setOpen(true);
                      }}
                    >
                      {done ? "Paid" : "Pay"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          {paid.length > 0 && (
            <Button size="sm" variant="ghost" className="mt-2" onClick={() => {
              setPaid([]);
              heading.current?.focus();
            }}>
              Reset demo
            </Button>
          )}
        </div>
        <TransferModal fixed={false} open={open} onOpenChange={onOpenChange} transfer={invoice.transfer} onConfirm={() => send(invoice.id)} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl
              aria-label="Outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as Outcome)}
              options={[
                { value: "sent", label: "Sent" },
                { value: "declined", label: "Declined" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
