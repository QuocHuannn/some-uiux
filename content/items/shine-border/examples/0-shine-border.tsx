"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { ShineBorder } from "@/components/ui/some-uiux/shine-border";

export const title = "Shine Border";

const Tick = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-[3px] size-3.5 shrink-0">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

interface Plan {
  name: string;
  price: string;
  note: string;
  features: string[];
  cta: string;
  featured?: boolean;
}

const PLANS: Plan[] = [
  { name: "Starter", price: "$0", note: "For trying it on one project", features: ["1 workspace", "100 runs a month", "Community support"], cta: "Start free" },
  { name: "Team", price: "$24", note: "Per seat, billed yearly", features: ["Unlimited workspaces", "5,000 runs a month", "Approvals in Huddle", "Email support"], cta: "Start a 14-day trial", featured: true },
  { name: "Business", price: "$49", note: "Per seat, billed yearly", features: ["SSO and audit log", "25,000 runs a month", "Priority support"], cta: "Talk to sales" },
];

export default function ShineBorderExample() {
  return (
    <div className="grid gap-4 px-4 py-4 sm:grid-cols-3">
      {PLANS.map((plan) => (
        <div key={plan.name} className="relative flex flex-col rounded-[16px] border bg-card p-6">
          {plan.featured && <ShineBorder mode="continuous" width={2} />}
          <div className="flex items-center gap-3">
            <h3 className="text-[16px] font-semibold">{plan.name}</h3>
            {plan.featured && (
              <span className="rounded-[8px] bg-indigo-500/12 px-2 py-[5px] text-[13px] font-medium leading-snug text-indigo-700 dark:text-indigo-300">Most teams pick this</span>
            )}
          </div>
          <p className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[36px] font-semibold tracking-tight">{plan.price}</span>
            <span className="text-[13.5px] text-muted-foreground">/ month</span>
          </p>
          <p className="mt-[9px] text-[13.5px] text-muted-foreground">{plan.note}</p>
          <ul className="mb-6 mt-4 flex flex-col gap-2 text-[13.5px]">
            {plan.features.map((f) => (
              <li key={f} className="flex gap-2.5">
                <Tick />
                {f}
              </li>
            ))}
          </ul>
          <Button variant={plan.featured ? "primary" : "secondary"} className="mt-auto w-full">
            {plan.cta}
          </Button>
        </div>
      ))}
    </div>
  );
}
