"use client";

import { useEffect, useRef, useState } from "react";
import { Landmark } from "lucide-react";
import { PaymentForm, type PaymentFormStatus } from "@/components/ui/some-uiux/blocks/checkout/payment-form";
import { EMPTY_CARD, type CardDraft, type PaymentError } from "@/components/ui/some-uiux/blocks/checkout/checkout-utils";
import { CardBrandGlyph } from "@/components/ui/some-uiux/card-input/card-brand-glyph";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Payment Form";

const FILLED: CardDraft = { email: "dana@harborline.example", number: "4242 4242 4242 4242", expiry: "08 / 29", cvc: "314", name: "Dana Whitlock" };
const DECLINE: PaymentError = { code: "insufficient_funds" };
// A fixed "today" for the expiry check, so the server render and the browser agree.
const NOW = Date.UTC(2026, 11, 1);

export default function PaymentFormExample() {
  const [draft, setDraft] = useState<CardDraft>(FILLED);
  const [status, setStatus] = useState<PaymentFormStatus>("form");
  const [wallets, setWallets] = useState(true);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Stands in for your provider: every third attempt is declined so both outcomes can be seen.
  const tries = useRef(0);
  const pay = () => {
    setStatus("processing");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      tries.current += 1;
      setStatus(tries.current % 3 === 0 ? "failed" : "form");
    }, 1400);
  };

  return (
    <div className="mx-auto w-full max-w-lg py-4">
      <PaymentForm
        value={draft}
        onChange={setDraft}
        onSubmit={pay}
        status={status}
        error={status === "failed" ? DECLINE : null}
        amount="$98.40"
        now={NOW}
        wallets={
          wallets ? (
            <>
              <Button variant="secondary" className="w-full justify-start" icon={<CardBrandGlyph brand="mastercard" />}>
                Saved card, 8210
              </Button>
              <Button variant="secondary" className="w-full justify-start" icon={<Landmark className="size-4" />}>
                Bank transfer
              </Button>
            </>
          ) : undefined
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={status}
              onValueChange={(v) => {
                window.clearTimeout(timer.current);
                setStatus(v as PaymentFormStatus);
              }}
              options={[
                { value: "form", label: "Ready" },
                { value: "processing", label: "Processing" },
                { value: "failed", label: "Declined" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Form">
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" aria-pressed={wallets} className={wallets ? PRESSED : UNPRESSED} onClick={() => setWallets((v) => !v)}>
                Wallets
              </Button>
              <Button variant="secondary" size="sm" onClick={() => { setDraft(EMPTY_CARD); setStatus("form"); }}>
                Empty the fields
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
