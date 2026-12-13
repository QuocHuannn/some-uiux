"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { BuyAPlanFlow, type BuyAPlanStage, type PlanOrder } from "@/components/ui/some-uiux/flows/buy-a-plan";
import type { PricingPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-plans";
import { lastFour, type CardDraft, type PaymentResult } from "@/components/ui/some-uiux/blocks/checkout/checkout-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const STAGES: BuyAPlanStage[] = ["plans", "pay", "receipt"];
const SEATS = 3;

function sleep(ms: number, signal?: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const id = setTimeout(resolve, ms);
  signal?.addEventListener("abort", () => {
    clearTimeout(id);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

type PlanId = "solo" | "team" | "scale";
const SEAT_PRICE: Record<PlanId, { name: string; month: number; year: number }> = {
  solo: { name: "Solo", month: 0, year: 0 },
  team: { name: "Team", month: 24, year: 19 },
  scale: { name: "Scale", month: 59, year: 47 },
};

const price = (id: PlanId, per: string) => ({
  monthly: { amount: `$${SEAT_PRICE[id].month}`, per },
  yearly: { amount: `$${SEAT_PRICE[id].year}`, was: SEAT_PRICE[id].month ? `$${SEAT_PRICE[id].month}` : undefined, per, note: SEAT_PRICE[id].month ? "Billed yearly" : undefined },
});

const PLANS: PricingPlan[] = [
  {
    id: "solo",
    name: "Solo",
    description: "For one person trying agents out.",
    price: price("solo", "/ month"),
    cta: { label: "Choose Solo" },
    featuresTitle: "Includes",
    features: [{ label: "500 runs a month" }, { label: "1 seat" }, { label: "Run history for 7 days" }, { label: "Approvals by email", included: false }],
  },
  {
    id: "team",
    name: "Team",
    description: "For a team that runs agents every day.",
    featured: true,
    price: price("team", "/ seat / month"),
    cta: { label: "Choose Team" },
    featuresTitle: "Everything in Solo, plus",
    features: [{ label: "20,000 runs a month" }, { label: "Up to 25 seats" }, { label: "Run history for a year" }, { label: "Approvals by email" }],
  },
  {
    id: "scale",
    name: "Scale",
    description: "For many teams and stricter reviews.",
    price: price("scale", "/ seat / month"),
    cta: { label: "Choose Scale" },
    featuresTitle: "Everything in Team, plus",
    features: [{ label: "Unlimited runs" }, { label: "Audit log" }, { label: "Single sign-on" }, { label: "A named contact" }],
  },
];

const DRAFT: CardDraft = { email: "mira@fernhill.example", number: "4242 4242 4242 4242", expiry: "08 / 29", cvc: "314", name: "Mira Castell" };

/** The demo's order time: a fixed instant, so the server's HTML and the browser print the same renewal date. */
const ORDERED_AT = Date.UTC(2026, 11, 13, 14, 5);

const renewal = (yearly: boolean) => {
  const d = new Date(ORDERED_AT);
  if (yearly) d.setUTCFullYear(d.getUTCFullYear() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
};

function orderFor(planId: string, cycle?: string): PlanOrder {
  const p = SEAT_PRICE[(planId in SEAT_PRICE ? planId : "team") as PlanId];
  const yearly = cycle === "yearly";
  return {
    lines: [{ id: planId, name: `Fernhill ${p.name}`, detail: `${SEATS} seats, billed ${yearly ? "yearly" : "monthly"}`, amount: (yearly ? p.year * 12 : p.month) * 100, quantity: SEATS }],
    tax: { label: "VAT 20%", rate: 0.2 },
    note: `Renews ${yearly ? "yearly" : "monthly"} from ${renewal(yearly)}. Cancel any time.`,
  };
}

const paid = (card: string, paidAt: number): PaymentResult => ({ receiptNumber: "R-2048-1193", paidAt, method: { brand: "visa", last4: lastFour(card) } });

const noop = () => () => {};

/** The journey opened at `start` (0 plans, 1 pay, 2 receipt), then live from there. */
export function BuyAPlanDemo({ start }: { start: number }) {
  const at = STAGES[Math.min(2, Math.max(0, start))]!;
  const [stage, setStage] = useState<BuyAPlanStage>(at);
  const [cycle, setCycle] = useState("monthly");
  const [runs, setRuns] = useState(0);
  const [result] = useState<PaymentResult | undefined>(() => (start >= 2 ? paid(DRAFT.number, ORDERED_AT) : undefined));
  // Receipt Card prints the payment time in the viewer's time zone, which the server cannot know: a frame opened on the
  // receipt draws it once in the browser (a box of its size stands in for the server's HTML).
  const hydrated = useSyncExternalStore(noop, () => true, () => false);

  const restart = useCallback(() => {
    setStage(at);
    setCycle("monthly");
    setRuns((n) => n + 1);
  }, [at]);

  return (
    <>
      <div className="mx-auto w-full max-w-[880px] px-4 py-8 sm:py-10">
        {start >= 2 && !hydrated ? (
          <div aria-hidden="true" className="mx-auto min-h-[560px] w-full max-w-[460px] rounded-2xl border bg-card" />
        ) : (
        <BuyAPlanFlow
          key={runs}
          stage={stage}
          onStageChange={setStage}
          plans={PLANS}
          currentPlanId="solo"
          billingOptions={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly", badge: "save 20%" },
          ]}
          billingCycle={cycle}
          onBillingCycleChange={setCycle}
          orderFor={orderFor}
          defaultPlanId={start >= 1 ? "team" : undefined}
          defaultResult={result}
          defaultDraft={start >= 1 ? DRAFT : { email: DRAFT.email }}
          merchant="Fernhill Studio"
          onApplyPromo={async (code, signal) => {
            await sleep(700, signal);
            if (code.trim().toUpperCase() === "LAUNCH20") return { code: "LAUNCH20", label: "Launch week, 20% off", percentOff: 20 };
            throw new Error("That code is not valid or has expired.");
          }}
          onPay={async (draft) => {
            await sleep(1400);
            // Stands in for the provider: the test card ending 0002 is declined.
            if (lastFour(draft.number) === "0002") throw Object.assign(new Error(), { code: "card_declined" });
            return paid(draft.number, Date.now());
          }}
          onEmailReceipt={async () => {
            await sleep(800);
          }}
          onDownloadReceipt={() => {}}
        />
        )}
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
