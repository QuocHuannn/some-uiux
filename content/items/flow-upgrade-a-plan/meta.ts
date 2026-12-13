import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-upgrade-a-plan",
  title: "Upgrade a plan flow",
  description: "See credits running low, compare the plans, switch to a bigger one, and check the new bill. Steps: Usage, Plans, Billing.",
  section: "Flows",
  category: "Account flows",
  usedFor: ["Upsell when credits run low", "Plan switch inside the product", "Prorated upgrade mid-cycle", "Show the new bill after a change", "Self-serve plan changes"],
  examples: [
    { title: "Usage", controls: ["Restart"], registry: ["flow-upgrade-a-plan"] },
    { title: "Plans", controls: ["Restart"], registry: ["flow-upgrade-a-plan"] },
    { title: "Billing", controls: ["Restart"], registry: ["flow-upgrade-a-plan"] },
  ],
  registry: ["flow-upgrade-a-plan", "usage-meter", "pricing-plans", "settings-billing"],
  props: [
    {
      title: "UpgradeAPlanFlow",
      rows: [
        { name: "usage", type: "UsageMeterProps", description: "The usage card: total, segments, limits, daily bars, reset date. The flow adds the upgrade button." },
        { name: "onUpgrade", type: "(state) => void", description: "Upgrade (or Add credits near the limit) was pressed, with the meter's state. The flow opens the plans." },
        { name: "plans", type: "PricingPlan[]", description: "The plans to compare. Each plan's cta.label reads as the switch, e.g. \"Switch to Team\"." },
        { name: "currentPlanId", type: "string", description: "The plan the account is on: marked \"Your current plan\" and it cannot be chosen." },
        { name: "billingOptions", type: "BillingOption[]", description: "Monthly, yearly: a switch over the plans. Prices keyed by these values follow it." },
        { name: "billingCycle / defaultBillingCycle / onBillingCycleChange", type: "string", default: "the first option", description: "The cycle on show, controlled or not. onChoosePlan gets it." },
        { name: "onChoosePlan", type: "(planId, cycle?) => void | Promise<void>", description: "Switches the plan. The buttons wait while it runs; when it resolves the flow opens billing, a throw shows its message over the plans." },
        { name: "account", type: "BillingSettingsProps", description: "The account after the switch: plan, usage, payment method, invoices." },
        { name: "onUpdatePayment", type: "() => void", description: "Update on the payment method." },
        { name: "onCancel", type: "() => Promise<SettingsResult>", description: "Cancels at period end, after a confirmation. Without it there is no Cancel." },
        { name: "stage / defaultStage / onStageChange", type: "\"usage\" | \"plans\" | \"billing\"", default: "\"usage\"", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Usage", moves: "Credits by agent against the plan, seats and runs below; near the limit the action turns into a primary Add credits. Either button opens the plans.", timing: "until the person asks" },
    { state: "Plans", moves: "The current plan is marked and cannot be chosen; the cycle switch reprices the cards. Choosing one shows Switching… and holds the other buttons.", timing: "until onChoosePlan settles" },
    { state: "Error", moves: "A refused switch stays on the plans with the reason under them; nothing else changes.", timing: "until the next choice" },
    { state: "Billing", moves: "The new plan with its renewal, usage against the new limits, the card, and the prorated invoice on top. Change plan goes back to the plans.", timing: "after the switch" },
  ],
  worksWith: [
    { slug: "usage-meter", title: "Usage Meter", note: "Credits by agent against the plan, with Upgrade or Add credits." },
    { slug: "pricing-plans", title: "Pricing Plans", note: "The plans to compare, priced for the cycle on show." },
    { slug: "settings-layout", title: "Settings Layout", note: "Where the billing section lives in a settings page." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-upgrade-a-plan.json`. The flow file is yours to edit; it only moves between the blocks, marks the current plan and waits on the switch.",
        "Call your billing provider's plan change from `onChoosePlan` (it gets the plan id and the cycle); throw with a sentence to keep the person on the plans. Once it resolves, pass the updated account as `account` and the new limits in `usage`. `onUpdatePayment` and `onCancel` go to the same provider.",
      ],
    },
  ],
  whenToUse: ["People hit a quota inside the product and should be able to move up without leaving for a pricing page."],
  whenNotToUse: ["A first purchase with a card form: use the Buy a plan flow.", "Plan changes that need a sales contract: link to a form instead."],
};

export default meta;

export const flow: FlowSpec = {
  order: 12,
  domain: "account",
  blocks: ["usage-meter", "pricing-plans", "settings-billing"],
  states: ["ready", "error", "done"],
  phone: true,
  steps: [
    { id: "usage", label: "Usage", hint: "Close to the limit", caption: "Credits by agent against the plan, other quotas below, and the upgrade button that opens the plans.", state: "ready", data: ["usage"], callbacks: ["onUpgrade(state)"] },
    { id: "plans", label: "Plans", hint: "Pick a bigger one", caption: "The current plan is marked and cannot be chosen; switching to a bigger one waits on the plan change, and a refusal stays here with its reason.", state: "ready", data: ["plans", "currentPlanId", "billingOptions?"], callbacks: ["onChoosePlan(planId, cycle)"] },
    { id: "billing", label: "Billing", hint: "The new bill", caption: "The new plan with its renewal and limits, the card on file, and the prorated charge at the top of the invoices.", state: "done", data: ["account"], callbacks: ["onUpdatePayment()", "onCancel()"] },
  ],
};
