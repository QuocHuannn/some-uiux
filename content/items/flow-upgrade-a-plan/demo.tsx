"use client";

import { useCallback, useState } from "react";
import { UpgradeAPlanFlow, type UpgradeAPlanStage } from "@/components/ui/some-uiux/flows/upgrade-a-plan";
import type { PricingPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-plans";
import type { BillingSettingsProps } from "@/components/ui/some-uiux/blocks/settings/settings-billing";
import type { UsageDay } from "@/components/ui/some-uiux/usage-meter/usage-meter";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const DAY = 86_400_000;
const STAGES: UpgradeAPlanStage[] = ["usage", "plans", "billing"];
const DAILY = [212, 236, 188, 141, 22, 96, 205];

function sleep(ms: number) {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

type PlanId = "starter" | "team" | "scale";
const PRICE: Record<PlanId, { name: string; month: number; year: number; credits: number; seats: number }> = {
  starter: { name: "Starter", month: 19, year: 15, credits: 5000, seats: 3 },
  team: { name: "Team", month: 49, year: 39, credits: 25000, seats: 5 },
  scale: { name: "Scale", month: 129, year: 103, credits: 100000, seats: 20 },
};

const price = (id: PlanId) => ({
  monthly: { amount: `$${PRICE[id].month}`, per: "/ month" },
  yearly: { amount: `$${PRICE[id].year}`, was: `$${PRICE[id].month}`, per: "/ month", note: `Billed $${PRICE[id].year * 12} yearly` },
});

const PLANS: PricingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For one person trying agents out.",
    price: price("starter"),
    cta: { label: "Switch to Starter" },
    featuresTitle: "Includes",
    features: [{ label: "5,000 credits a month" }, { label: "3 seats" }, { label: "Run history for 14 days" }, { label: "Approvals by email", included: false }],
  },
  {
    id: "team",
    name: "Team",
    description: "For a team that runs agents every day.",
    featured: true,
    price: price("team"),
    cta: { label: "Switch to Team", hint: "You pay the difference for the rest of this cycle." },
    featuresTitle: "Everything in Starter, plus",
    features: [{ label: "25,000 credits a month" }, { label: "5 seats, more at $8 each" }, { label: "Run history for a year" }, { label: "Approvals by email" }],
  },
  {
    id: "scale",
    name: "Scale",
    description: "For many teams and stricter reviews.",
    price: price("scale"),
    cta: { label: "Switch to Scale" },
    featuresTitle: "Everything in Team, plus",
    features: [{ label: "100,000 credits a month" }, { label: "20 seats" }, { label: "Audit log" }, { label: "Single sign-on" }],
  },
];

/** The demo's "today": noon UTC on a fixed day, so the server's HTML and every browser print the same dates. */
const TODAY = Date.UTC(2026, 11, 13, 12);

function account(plan: PlanId, cycle: string, today: number): Omit<BillingSettingsProps, "onChangePlan" | "onUpdatePayment" | "onCancel"> {
  const p = PRICE[plan];
  const yearly = cycle === "yearly";
  const lastMonth = new Date(today);
  lastMonth.setUTCMonth(lastMonth.getUTCMonth() - 1);
  const twoMonths = new Date(today);
  twoMonths.setUTCMonth(twoMonths.getUTCMonth() - 2);
  return {
    plan: { name: p.name, amount: (yearly ? p.year * 12 : p.month) * 100, currency: "usd", interval: yearly ? "year" : "month", status: "active", periodEnd: today + (yearly ? 365 : 30) * DAY, quantity: { value: p.seats, unit: "seats" } },
    usage: [
      { label: "Credits", used: 4280, limit: p.credits },
      { label: "Seats", used: 3, limit: p.seats },
    ],
    paymentMethod: { brand: "visa", last4: "4242", expMonth: 8, expYear: 2028 },
    invoices: [
      ...(plan === "starter" ? [] : [{ id: "inv-3", number: "RB-0412", date: today, amount: yearly ? p.year * 1200 - 1900 : Math.round(((p.month - 19) * 21) / 30) * 100, currency: "usd", status: "paid" as const, description: `${p.name}, ${yearly ? "yearly, less Starter credit" : "prorated for 21 days"}` }]),
      { id: "inv-2", number: "RB-0388", date: lastMonth.getTime(), amount: 1900, currency: "usd", status: "paid", description: "Starter, monthly" },
      { id: "inv-1", number: "RB-0351", date: twoMonths.getTime(), amount: 1900, currency: "usd", status: "paid", description: "Starter, monthly" },
    ],
    now: today,
  };
}

/** The journey opened at `start` (0 usage, 1 plans, 2 billing), then live from there. */
export function UpgradeAPlanDemo({ start }: { start: number }) {
  const at = STAGES[Math.min(2, Math.max(0, start))]!;
  const today = TODAY;
  const [stage, setStage] = useState<UpgradeAPlanStage>(at);
  const [plan, setPlan] = useState<PlanId>(start >= 2 ? "team" : "starter");
  const [cycle, setCycle] = useState("monthly");
  const [runs, setRuns] = useState(0);

  const restart = useCallback(() => {
    setStage(at);
    setPlan(start >= 2 ? "team" : "starter");
    setCycle("monthly");
    setRuns((n) => n + 1);
  }, [at, start]);

  const p = PRICE[plan];
  const daily: UsageDay[] = DAILY.map((value, i) => ({ date: today - (DAILY.length - 1 - i) * DAY, value }));

  return (
    <>
      <div className="mx-auto w-full max-w-[880px] px-4 py-8 sm:py-10">
        <UpgradeAPlanFlow
          key={runs}
          stage={stage}
          onStageChange={setStage}
          usage={{
            title: "Credits",
            plan: p.name,
            total: p.credits,
            unit: "credits",
            segments: [
              { id: "support", label: "Support agent", value: 2140 },
              { id: "research", label: "Research agent", value: 1460 },
              { id: "reports", label: "Weekly reports", value: 680 },
            ],
            resetsAt: today + 9 * DAY,
            now: today,
            limits: [
              { id: "seats", label: "Seats", used: 3, total: p.seats, unit: "seats" },
              { id: "runs", label: "Runs today", used: 212, total: plan === "starter" ? 400 : 2000, unit: "runs" },
            ],
            daily,
            defaultPeriod: "7d",
          }}
          plans={PLANS}
          currentPlanId={plan}
          billingOptions={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly", badge: "save 20%" },
          ]}
          billingCycle={cycle}
          onBillingCycleChange={setCycle}
          onChoosePlan={async (id) => {
            await sleep(900);
            if (id === "scale") throw new Error("Your bank declined the Scale price on the card ending 4242. Nothing changed; update the card or pick Team.");
            setPlan(id as PlanId);
          }}
          account={account(plan, cycle, today)}
          onUpdatePayment={() => {}}
          onCancel={async () => {
            await sleep(700);
            return { ok: true, message: `${p.name} ends at the end of this cycle. You keep it until then.` };
          }}
        />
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
