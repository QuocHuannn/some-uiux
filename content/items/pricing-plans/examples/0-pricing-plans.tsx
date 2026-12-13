"use client";

import { PricingCompare, type CompareGroup } from "@/components/ui/some-uiux/blocks/marketing/pricing-compare";
import { PricingFaq } from "@/components/ui/some-uiux/blocks/marketing/pricing-compare";
import { PricingPlans, type PricingPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-plans";

export const title = "Pricing plans";

const icon = (children: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const Person = icon(
  <>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5" />
  </>,
);
const Trend = icon(
  <>
    <path d="M4 16l4-5 4 3 6-8" />
    <path d="M14 6h4v4" />
  </>,
);
const Clock = icon(
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v4l2.5 2" />
  </>,
);
const Shield = icon(<path d="M12 3.5l7 2.5v5.5c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6z" />);

const noop = () => {};

const plans: PricingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For side projects and first dashboards.",
    price: { amount: "$0", per: "/ month", note: "No card needed" },
    cta: { label: "Start free", onClick: noop },
    highlights: [
      { icon: Person, label: "Seats", value: "2" },
      { icon: Trend, label: "Events / month", value: "50k" },
      { icon: Clock, label: "Data retention", value: "30 days" },
    ],
    featuresTitle: "Includes",
    features: [{ label: "Dashboards and funnels" }, { label: "Email reports" }, { label: "SSO", included: false }, { label: "Audit log", included: false }],
  },
  {
    id: "team",
    name: "Team",
    description: "For product teams shipping every week.",
    featured: true,
    price: {
      monthly: { amount: "$29", per: "/ seat / month", note: "Billed monthly" },
      yearly: { amount: "$23", was: "$29", per: "/ seat / month", seats: { total: 20, claimed: 13, held: 1, noun: "launch seats" }, note: "Launch price for the first 20 teams. Billed $278 per seat yearly." },
    },
    cta: { label: "Start 14-day trial", onClick: noop },
    highlights: [
      { icon: Person, label: "Seats", value: "Up to 50" },
      { icon: Trend, label: "Events / month", value: "5M" },
      { icon: Clock, label: "Data retention", value: "2 years" },
    ],
    featuresTitle: "Everything in Starter, plus",
    features: [
      { label: "Cohorts and retention" },
      { label: "Warehouse sync", tooltip: "Nightly sync to your own warehouse." },
      { label: "SSO with SAML and OIDC" },
      { label: "Audit log", included: false },
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "For regulated teams and large orgs.",
    price: { amount: "Custom", note: "Annual contract" },
    cta: { label: "Talk to sales", onClick: noop },
    highlights: [
      { icon: Person, label: "Seats", value: "Unlimited" },
      { icon: Trend, label: "Events / month", value: "Custom" },
      { icon: Shield, label: "Uptime SLA", value: "99.95%" },
    ],
    featuresTitle: "Everything in Team, plus",
    features: [{ label: "SAML and SCIM" }, { label: "Audit log and data residency" }, { label: "Dedicated support engineer" }],
    footnote: "Volume pricing from 100 seats.",
  },
];

const groups: CompareGroup[] = [
  {
    title: "Usage",
    rows: [
      { label: "Seats", values: { starter: "2", team: "50", enterprise: "Unlimited" } },
      { label: "Events / month", values: { starter: "50k", team: "5M", enterprise: "Custom" } },
      { label: "Data retention", values: { starter: "30 days", team: "2 years", enterprise: "Custom" } },
    ],
  },
  {
    title: "Analysis",
    rows: [
      { label: "Dashboards and funnels", values: { starter: true, team: true, enterprise: true } },
      { label: "Cohorts and retention", values: { starter: false, team: true, enterprise: true } },
      { label: "Warehouse sync", tooltip: "Nightly sync to your own warehouse.", values: { starter: false, team: true, enterprise: true } },
    ],
  },
  {
    title: "Security",
    rows: [
      { label: "SSO", values: { starter: false, team: "OIDC", enterprise: "SAML" } },
      { label: "SCIM provisioning", values: { starter: false, team: false, enterprise: true } },
      { label: "Audit log", values: { starter: false, team: false, enterprise: true } },
    ],
  },
];

export default function PricingPlansExample() {
  const accent = "#0ea5e9";
  return (
    <div className="flex flex-col gap-14 py-6">
      <PricingPlans
        accent={accent}
        plans={plans}
        billing={{
          defaultValue: "yearly",
          options: [
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly", badge: "save 20%" },
          ],
        }}
      />
      <PricingCompare
        accent={accent}
        differencesToggle
        plans={[
          { id: "starter", name: "Starter", price: "$0", cta: { label: "Start free", onClick: noop } },
          { id: "team", name: "Team", price: "$23 / seat", featured: true, cta: { label: "Start trial", onClick: noop } },
          { id: "enterprise", name: "Enterprise", price: "Custom", cta: { label: "Talk to sales", onClick: noop } },
        ]}
        groups={groups}
      />
      <PricingFaq
        title="Questions"
        items={[
          { question: "Can I change plans later?", answer: "Any time. Upgrades apply at once; downgrades at the end of the period, prorated." },
          { question: "What counts as an event?", answer: "Any tracked action: a page view, a click, a server call. Identify calls are free." },
          { question: "Do you offer discounts?", answer: "Yes: for non-profits, education and open-source projects." },
        ]}
      />
    </div>
  );
}
