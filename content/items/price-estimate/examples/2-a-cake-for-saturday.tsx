"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { PriceEstimate, type PriceQuestion } from "@/components/ui/some-uiux/price-estimate/price-estimate";

export const title = "A cake for Saturday";
export const flush = true;

const QUESTIONS: readonly PriceQuestion[] = [
  { id: "people", ask: "For how many?", options: [{ id: "ten", label: "Up to 10", add: 0 }, { id: "twenty", label: "Up to 20", line: "Cake for 20", add: 2200 }, { id: "forty", label: "Up to 40", line: "Cake for 40", add: 5400 }] },
  { id: "top", ask: "What goes on top?", options: [{ id: "plain", label: "Cream and berries", add: 0 }, { id: "name", label: "A name in icing", add: 450 }, { id: "figure", label: "A figure, made to order", add: [1800, 4500] }] },
];

export default function ACakeForSaturdayExample() {
  const [asked, setAsked] = useState(false);
  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-6 sm:py-10">
      <PriceEstimate
        title="A cake for Saturday"
        description="Pick-up from 9 on the day."
        base={{ label: "Sponge, two layers", price: 3400 }}
        questions={QUESTIONS}
        currency="EUR"
        locale="en-IE"
        unsureLabel={null}
        onValueChange={() => setAsked(false)}
        footer={({ open }) => (
          <div>
            <Button size="lg" className="w-full" onClick={() => setAsked(true)}>
              {open ? "Ask the baker" : "Order at this price"}
            </Button>
            <p role="status" className="mt-2.5 min-h-5 text-[13px] text-muted-foreground">
              {asked ? "Noted. We ring you back today to settle it." : ""}
            </p>
          </div>
        )}
      />
    </div>
  );
}
