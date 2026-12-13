"use client";
/** @flow slug="upgrade-a-plan" */

/**
 * Upgrade a plan: the Usage Meter (credits by agent against the plan, other quotas, Upgrade or Add credits), Pricing
 * Plans with the current plan marked and the bigger ones to switch to, then Billing settings with the new plan, the
 * card and the prorated invoice. Wire `onChoosePlan` to your billing provider's plan change and pass the account it
 * returns as `account`; `onUpdatePayment` and `onCancel` go to the same provider.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/upgrade-a-plan
 */
import { useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { UsageMeter, type UsageMeterProps, type UsageState } from "@/components/ui/some-uiux/usage-meter/usage-meter";
import { PricingPlans, type BillingOption, type PricingPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-plans";
import { BillingSettings, type BillingSettingsProps } from "@/components/ui/some-uiux/blocks/settings/settings-billing";
import type { SettingsResult } from "@/components/ui/some-uiux/blocks/settings/settings-utils";

export type UpgradeAPlanStage = "usage" | "plans" | "billing";

export interface UpgradeAPlanFlowProps {
  /** The usage card: total, segments, limits, daily bars, reset date. The flow adds the upgrade button. */
  usage: Omit<UsageMeterProps, "onUpgrade" | "className">;
  /** Upgrade (or Add credits, near the limit) was pressed, with the meter's state. The flow opens the plans. */
  onUpgrade?: (state: UsageState) => void;
  /** The plans to compare. Each plan's `cta.label` reads as the switch, e.g. "Switch to Team". */
  plans: PricingPlan[];
  /** The plan the account is on: marked, and it cannot be chosen. */
  currentPlanId: string;
  /** Monthly, yearly: a switch over the plans. Prices keyed by these values follow it. */
  billingOptions?: BillingOption[];
  /** The cycle on show. Leave it out and the flow keeps its own. */
  billingCycle?: string;
  defaultBillingCycle?: string;
  onBillingCycleChange?: (cycle: string) => void;
  /** Switches the plan. While it runs the buttons wait; when it resolves the flow opens billing, a throw shows its message. */
  onChoosePlan: (planId: string, cycle?: string) => void | Promise<void>;
  /** The account after the switch: plan, usage, card, invoices. */
  account: Omit<BillingSettingsProps, "onChangePlan" | "onUpdatePayment" | "onCancel">;
  /** Update on the payment method. */
  onUpdatePayment?: () => void;
  /** Cancels at period end (asks to confirm first). */
  onCancel?: () => Promise<SettingsResult>;
  /** Controlled stage. Leave it out and the flow keeps its own. */
  stage?: UpgradeAPlanStage;
  defaultStage?: UpgradeAPlanStage;
  onStageChange?: (stage: UpgradeAPlanStage) => void;
  className?: string;
}

/** See the limit coming, pick a bigger plan, check the new bill. */
export function UpgradeAPlanFlow({
  usage,
  onUpgrade,
  plans,
  currentPlanId,
  billingOptions,
  billingCycle,
  defaultBillingCycle,
  onBillingCycleChange,
  onChoosePlan,
  account,
  onUpdatePayment,
  onCancel,
  stage: stageProp,
  defaultStage = "usage",
  onStageChange,
  className,
}: UpgradeAPlanFlowProps) {
  const [own, setOwn] = useState<UpgradeAPlanStage>(defaultStage);
  const stage = stageProp ?? own;
  const [choosing, setChoosing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ownCycle, setOwnCycle] = useState(defaultBillingCycle ?? billingOptions?.[0]?.value);
  const cycle = billingCycle ?? ownCycle;
  const go = (s: UpgradeAPlanStage) => {
    setError(null);
    setOwn(s);
    onStageChange?.(s);
  };

  const choose = async (id: string) => {
    if (choosing) return;
    setChoosing(id);
    setError(null);
    try {
      await onChoosePlan(id, cycle);
      go("billing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The plan could not be changed. Nothing was charged; try again.");
    } finally {
      setChoosing(null);
    }
  };

  const shown = plans.map<PricingPlan>((p) =>
    p.id === currentPlanId
      ? { ...p, cta: { label: "Your current plan", variant: "ghost", disabled: true } }
      : { ...p, cta: { ...p.cta, href: undefined, label: choosing === p.id ? "Switching…" : p.cta.label, disabled: choosing !== null, onClick: () => void choose(p.id) } },
  );

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {stage === "usage" ? (
        <UsageMeter
          {...usage}
          onUpgrade={(state) => {
            onUpgrade?.(state);
            go("plans");
          }}
        />
      ) : stage === "plans" ? (
        <>
          <PricingPlans
            plans={shown}
            billing={
              billingOptions && cycle !== undefined
                ? {
                    options: billingOptions,
                    value: cycle,
                    onValueChange: (v) => {
                      setOwnCycle(v);
                      onBillingCycleChange?.(v);
                    },
                  }
                : undefined
            }
          />
          {error && (
            <p role="alert" className="text-[12.5px] text-red-600 dark:text-red-400 [overflow-wrap:anywhere]">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => go("usage")}>
              Back to usage
            </Button>
          </div>
        </>
      ) : (
        <BillingSettings {...account} onChangePlan={() => go("plans")} onUpdatePayment={onUpdatePayment} onCancel={onCancel} />
      )}
    </div>
  );
}

export default UpgradeAPlanFlow;
