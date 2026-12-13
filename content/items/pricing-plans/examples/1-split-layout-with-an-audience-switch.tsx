"use client";

import { useState } from "react";
import { PricingCompare, PricingTrust, type CompareGroup } from "@/components/ui/some-uiux/blocks/marketing/pricing-compare";
import { PricingPlans, type PricingPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-plans";

export const title = "Split layout with an audience switch";

const noop = () => {};

const plans: PricingPlan[] = [
  {
    id: "free",
    name: "Free",
    description: "For a first notebook and a few drafts a week.",
    price: { amount: "$0", per: "forever", note: "No card needed" },
    cta: { label: "Start writing", onClick: noop },
    highlights: [
      { label: "Notebooks", value: "3" },
      { label: "AI drafts a month", value: "20" },
      { label: "Version history", value: "7 days" },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    badge: "2 months free",
    featured: true,
    audience: ["solo"],
    description: "Everything you write, on every device, with drafts on tap.",
    price: {
      yearly: { amount: "$8", was: "$10", per: "/ month", note: "Billed $96 yearly" },
      monthly: { amount: "$10", per: "/ month", note: "Billed monthly" },
    },
    cta: { label: "Start Pro", onClick: noop, hint: "30-day refund, no questions." },
    featuresTitle: "What you get",
    highlights: [
      { label: "Notebooks", value: "Unlimited" },
      { label: "AI drafts a month", value: "1,000" },
      { label: "Version history", value: "1 year" },
    ],
    features: [{ label: "Publish to your own domain" }, { label: "Offline on phone, tablet and desktop", tooltip: "Edits sync when you are back online." }],
  },
  {
    id: "team",
    name: "Team",
    featured: true,
    audience: ["team"],
    description: "Shared notebooks with roles, for a newsroom or a docs team.",
    price: {
      yearly: { amount: "$14", was: "$18", per: "/ seat / month", note: "Billed yearly, from 3 seats" },
      monthly: { amount: "$18", per: "/ seat / month", note: "Billed monthly, from 3 seats" },
    },
    cta: { label: "Start Team", onClick: noop, hint: "Over 50 seats? We send an invoice." },
    featuresTitle: "What your team gets",
    highlights: [
      { label: "Shared notebooks", value: "Unlimited" },
      { label: "AI drafts a month", value: "3,000 / seat" },
      { label: "Version history", value: "Forever" },
    ],
    features: [{ label: "Roles: owner, editor, reviewer" }, { label: "SSO with OIDC" }, { label: "Admin audit log" }],
  },
];

const groups = (paid: "pro" | "team"): CompareGroup[] => [
  {
    title: "Writing",
    rows: [
      { label: "Templates", href: "#templates", values: { free: "12", [paid]: "48" } },
      { label: "Export formats", href: "#export", values: { free: "2", [paid]: "6" } },
      { label: "AI drafts a month", values: { free: "20", [paid]: paid === "pro" ? "1,000" : "3,000" } },
    ],
  },
  {
    title: "Together",
    rows: [
      { label: "Comments and suggestions", values: { free: true, [paid]: true } },
      { label: "Shared notebooks", values: { free: false, [paid]: paid === "team" } },
      { label: "SSO with OIDC", values: { free: false, [paid]: paid === "team" } },
    ],
  },
];

export default function PricingSplitExample() {
  const [audience, setAudience] = useState("solo");
  const [billing, setBilling] = useState("yearly");
  const paid = audience === "team" ? "team" : "pro";
  const price = audience === "team" ? (billing === "yearly" ? "$14 / seat" : "$18 / seat") : billing === "yearly" ? "$8 / month" : "$10 / month";
  return (
    <div className="flex flex-col gap-12 py-6">
      <div className="flex flex-col gap-4 sm:items-center sm:text-center">
        <h3 className="text-[28px] font-semibold tracking-[-0.03em]">Write it once, publish anywhere</h3>
        <PricingTrust items={["Cancel any time", "Export everything, any time", "30-day refund"]} />
      </div>
      <PricingPlans
        accent="#0d9488"
        layout="split"
        plans={plans}
        audience={{
          value: audience,
          onValueChange: setAudience,
          options: [
            { value: "solo", label: "Just me" },
            { value: "team", label: "Team", hint: "3+ seats" },
          ],
        }}
        billing={{
          placement: "featured",
          value: billing,
          onValueChange: setBilling,
          options: [
            { value: "yearly", label: "Yearly" },
            { value: "monthly", label: "Monthly" },
          ],
        }}
      />
      <PricingCompare
        accent="#0d9488"
        narrow="table"
        plans={[
          { id: "free", name: "Free", price: "$0", cta: { label: "Start writing", onClick: noop } },
          { id: paid, name: paid === "team" ? "Team" : "Pro", price: `${price}`, featured: true, cta: { label: "Start " + (paid === "team" ? "Team" : "Pro"), onClick: noop } },
        ]}
        groups={groups(paid)}
      />
    </div>
  );
}
