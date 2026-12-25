"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Button } from "@/components/ui/some-uiux/button";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";

export const title = "A declined card";
export const flush = true;

const CARDS = [
  { value: "4417", label: "Debit card ending 4417", description: "Expires 08/28" },
  { value: "0962", label: "Credit card ending 0962", description: "Expires 02/29" },
];
type Step = "declined" | "choosing" | "paying" | "paid";

export default function ADeclinedCardExample() {
  const [step, setStep] = useState<Step>("declined");
  const [card, setCard] = useState("4417");
  const area = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Each step replaces the button that led to it, so focus goes to the first control of the next one.
  useEffect(() => {
    if (!moved.current) return;
    if (step === "declined") area.current?.querySelector<HTMLElement>("button")?.focus();
    if (step === "choosing") area.current?.querySelector<HTMLElement>("[role=radio][tabindex='0']")?.focus();
    if (step === "paid") area.current?.focus();
  }, [step]);
  const go = (next: Step) => {
    moved.current = true;
    setStep(next);
  };

  return (
    <div className="mx-auto w-full max-w-md p-3 sm:py-8">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-[17px] font-semibold tracking-tight">Two nights at Fern Cottage</h3>
        <span className="text-[15px] font-semibold tabular-nums">£236</span>
      </div>
      <p className="mt-1 text-[13.5px] text-muted-foreground">Friday 12 to Sunday 14 March, 2 guests</p>
      <div ref={area} tabIndex={-1} className="mt-5 outline-none">
        {step === "declined" && (
          <Alert tone="danger" title="Your bank declined the card ending 7730" action={{ label: "Pay with another card", onClick: () => go("choosing") }}>
            Nothing was taken, and the cottage stays yours to book for another 20 minutes.
          </Alert>
        )}
        {(step === "choosing" || step === "paying") && (
          <>
            <RadioGroup legend="Pay with" variant="card" options={CARDS} value={card} onValueChange={setCard} disabled={step === "paying"} />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                loading={step === "paying"}
                onClick={() => {
                  go("paying");
                  setTimeout(() => go("paid"), 1400);
                }}
              >
                {step === "paying" ? "Paying £236" : "Pay £236"}
              </Button>
              {step === "choosing" && (
                <Button variant="ghost" onClick={() => go("declined")}>
                  Go back
                </Button>
              )}
            </div>
          </>
        )}
        {step === "paid" && (
          <Alert tone="success" title="Fern Cottage is yours">
            £236 paid with the card ending {card}. The key code comes by text on the Friday morning.
          </Alert>
        )}
      </div>
    </div>
  );
}
