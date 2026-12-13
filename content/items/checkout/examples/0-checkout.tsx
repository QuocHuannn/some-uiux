"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Checkout, type CheckoutDiscount, type CheckoutPlan, type CheckoutTax } from "@/components/ui/some-uiux/checkout/checkout";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Checkout";

const PLANS: CheckoutPlan[] = [
  {
    id: "pro",
    name: "Pro",
    description: "For one person who runs agents every day.",
    price: { month: 2000, year: 19200 },
    perSeat: false,
    features: ["2M tokens a month on every model", "Agents that run on a schedule", "30-day run history"],
  },
  {
    id: "team",
    name: "Team",
    description: "Shared agents, prompts and spend limits for a team.",
    price: { month: 4000, year: 38400 },
    minSeats: 2,
    features: ["5M tokens per seat each month, pooled", "Shared prompt library and evals", "Spend limits per project", "90-day run history and audit log"],
  },
];

const TAX: Record<string, CheckoutTax> = {
  US: { rate: 0.0825, label: "Sales tax" },
  CA: { rate: 0.13, label: "HST" },
  GB: { rate: 0.2, label: "VAT" },
  DE: { rate: 0.19, label: "VAT" },
  FR: { rate: 0.2, label: "VAT" },
  NL: { rate: 0.21, label: "VAT" },
  AU: { rate: 0.1, label: "GST" },
  JP: { rate: 0.1, label: "Consumption tax" },
  SG: { rate: 0.09, label: "GST" },
};

const CODES: Record<string, CheckoutDiscount> = {
  LAUNCH20: { code: "LAUNCH20", percentOff: 20, charges: 3 },
  WELCOME50: { code: "WELCOME50", amountOff: 5000, charges: 1 },
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function CheckoutExample() {
  const [result, setResult] = useState<"ok" | "declined">("ok");
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-4xl px-1 py-6 sm:px-0">
        <Checkout
          key={run}
          plans={PLANS}
          defaultPlanId="team"
          defaultSeats={8}
          seller={{ name: "Fieldnote AI", mark: "FN" }}
          startsAt="2026-12-12T00:00:00Z"
          tax={(country) => TAX[country] ?? null}
          defaultCountry="US"
          defaultEmail="maya@fieldnote.example"
          back={{ href: "#", label: "Back to Fieldnote AI" }}
          onApplyDiscount={async (code) => {
            await wait(500);
            if (code === "SUMMER25") return { error: "This code expired on Sep 30, 2026." };
            return CODES[code] ?? { error: "That code isn't valid. Codes are case-insensitive; check for a typo." };
          }}
          onPay={async () => {
            await wait(1200);
            return result === "ok" ? { ok: true } : { ok: false, error: "Your bank declined the card. Nothing was charged; try another card or call your bank." };
          }}
          successAction={{ label: "Open workspace", onClick: () => setRun((n) => n + 1) }}
          footnote="Demo: card 4242 4242 4242 4242, any future expiry, any 3 digits. Try LAUNCH20 or WELCOME50 as a code."
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Payment">
            <SegmentedControl
              size="sm"
              aria-label="Payment result"
              value={result}
              onValueChange={(v) => setResult(v as "ok" | "declined")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "declined", label: "Declined" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
