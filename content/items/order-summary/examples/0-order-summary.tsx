"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { OrderSummary } from "@/components/ui/some-uiux/blocks/checkout/order-summary";
import type { OrderLine, Promo, TaxLine } from "@/components/ui/some-uiux/blocks/checkout/checkout-utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Order Summary";

const LINES: OrderLine[] = [
  { id: "seats", name: "Lattice Team", detail: "4 seats, billed monthly", amount: 1800, quantity: 4 },
  { id: "archive", name: "Trace archive, 1 year", detail: "Add-on", amount: 900 },
];

// The codes your server would accept. A real check calls your API with the signal so a closed field cancels it.
const CODES: Record<string, Promo> = {
  SPRING30: { code: "SPRING30", percentOff: 30 },
  TEAM15: { code: "TEAM15", label: "Team plan, 15% off", percentOff: 15 },
  WELCOME5: { code: "WELCOME5", amountOff: 500 },
};

const TAX: Record<string, TaxLine | null> = {
  added: { label: "VAT 20%", rate: 0.2 },
  included: { label: "VAT 20%", rate: 0.2, inclusive: true },
  later: null,
};

function check(code: string, signal: AbortSignal): Promise<Promo> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      const promo = CODES[code];
      if (promo) resolve(promo);
      else reject(new Error(code === "SUMMER24" ? "That code ended on 31 August." : "We don't know that code. Check the spelling and try again."));
    }, 700);
    signal.addEventListener("abort", () => clearTimeout(t));
  });
}

export default function Example() {
  const [tax, setTax] = useState("added");
  const [promo, setPromo] = useState<Promo | null>(null);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[380px] flex-col gap-3 p-3 sm:p-4">
        <OrderSummary
          lines={LINES}
          promo={promo}
          onPromoChange={setPromo}
          onApplyPromo={check}
          tax={TAX[tax]}
          note="Then the same each month plus VAT, from 13 January 2027. Cancel any time."
        />
        <p className="text-[12.5px] text-muted-foreground">
          Try <span className="font-mono">SPRING30</span>, <span className="font-mono">TEAM15</span> or <span className="font-mono">WELCOME5</span>; <span className="font-mono">SUMMER24</span> has expired.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tax">
            <SegmentedControl
              aria-label="Tax"
              size="sm"
              value={tax}
              onValueChange={setTax}
              options={[
                { value: "added", label: "Added" },
                { value: "included", label: "Included" },
                { value: "later", label: "At payment" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Code">
            <Button size="sm" variant="secondary" onClick={() => setPromo(null)} disabled={!promo}>
              Clear the code
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
