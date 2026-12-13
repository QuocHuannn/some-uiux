"use client";

import { useState } from "react";
import { MaskInput, type MaskInputState } from "@/components/ui/some-uiux/mask-input/mask-input";

export const title = "Mask Input";

const Card = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <rect x="1.75" y="3.25" width="12.5" height="9.5" rx="1.75" />
    <path d="M1.75 6.5h12.5M4.5 10h2" />
  </svg>
);

function Row({ id, label, hint, children }: { id: string; label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

export default function MaskInputExample() {
  const [card, setCard] = useState<MaskInputState>({ raw: "", complete: false, valid: false });
  const [amount, setAmount] = useState("");

  return (
    <div className="grid gap-x-8 gap-y-5 px-[18px] pt-[17px] pb-5 sm:grid-cols-2">
      <Row id="mask-phone" label="Phone" hint="Digits only; the brackets and dash come by themselves.">
        <MaskInput id="mask-phone" mask="phone" aria-describedby="mask-phone-hint" />
      </Row>
      <Row id="mask-date" label="Start date" hint="Leave it half done to see the invalid ring.">
        <MaskInput id="mask-date" mask="date" defaultValue="12/0" aria-describedby="mask-date-hint" />
      </Row>
      <Row id="mask-card" label="Card number" hint={card.complete ? (card.valid ? "Checks out." : "That number does not pass the check.") : "Try 4242 4242 4242 4242."}>
        <MaskInput id="mask-card" mask="creditCard" icon={<Card />} onValueChange={(_, s) => setCard(s)} aria-describedby="mask-card-hint" />
      </Row>
      <div className="grid grid-cols-2 gap-3">
        <Row id="mask-expiry" label="Expiry" hint="Not in the past.">
          <MaskInput id="mask-expiry" mask="cardExpiry" aria-describedby="mask-expiry-hint" />
        </Row>
        <Row id="mask-time" label="Send at" hint="24-hour">
          <MaskInput id="mask-time" mask="time" defaultValue="0930" aria-describedby="mask-time-hint" />
        </Row>
      </div>
      <Row id="mask-amount" label="Monthly cap" hint={amount ? `Stored as ${amount}` : "Grouping and the symbol follow the locale."}>
        <MaskInput id="mask-amount" mask="currency" onValueChange={(_, s) => setAmount(s.raw)} aria-describedby="mask-amount-hint" />
      </Row>
      <Row id="mask-mac" label="Device MAC" hint="Hex pairs, upper-cased as you type.">
        <MaskInput id="mask-mac" mask="macAddress" size="sm" aria-describedby="mask-mac-hint" />
      </Row>
    </div>
  );
}
