"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PlanComparison, type ComparisonValue, type PlanComparisonGroup, type PlanComparisonPeriod, type PlanComparisonPlan } from "@/components/ui/some-uiux/blocks/marketing/plan-comparison";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Plan comparison";

const PERIODS: PlanComparisonPeriod[] = [
  { value: "monthly", label: "Monthly", note: "Billed month to month, cancel any time" },
  { value: "yearly", label: "Yearly", badge: "Save 20%", note: "Billed once a year, per seat" },
];

const UNIT = { monthly: "per seat / month", yearly: "per seat / month, billed yearly" };

const THREE: PlanComparisonPlan[] = [
  { id: "solo", name: "Solo", tagline: "One person, every model", price: { monthly: 12, yearly: 10 }, unit: UNIT },
  { id: "team", name: "Team", tagline: "Shared agents for small teams", price: { monthly: 24, yearly: 19 }, unit: UNIT, badge: "Most popular", featured: true },
  { id: "business", name: "Business", tagline: "Controls for the whole company", price: { monthly: 49, yearly: 39 }, unit: UNIT },
];

const FIVE: PlanComparisonPlan[] = [
  { id: "free", name: "Free", tagline: "Try it on a side project", price: 0, unit: "forever" },
  ...THREE,
  { id: "enterprise", name: "Enterprise", tagline: "Private deployment and a named engineer", priceLabel: "Custom", unit: "annual contract" },
];

/** One row's values in plan order: Free, Solo, Team, Business, Enterprise. */
const v = (free: ComparisonValue, solo: ComparisonValue, team: ComparisonValue, business: ComparisonValue, enterprise: ComparisonValue) => ({ free, solo, team, business, enterprise });

const GROUPS: PlanComparisonGroup[] = [
  {
    id: "usage",
    title: "Usage",
    rows: [
      { id: "runs", label: "Agent runs a month", values: v("200", "2,000", "10,000", "50,000", "Unlimited") },
      { id: "models", label: "Models", values: v("2 fast models", "Every model", "Every model", "Every model", "Every model") },
      { id: "context", label: "Context window", values: v("32k tokens", "200k tokens", "200k tokens", "1M tokens", "1M tokens") },
      { id: "files", label: "File uploads", values: v(true, true, true, true, true) },
    ],
  },
  {
    id: "collaboration",
    title: "Collaboration",
    rows: [
      { id: "workspaces", label: "Shared workspaces", values: v(false, false, "3", "Unlimited", "Unlimited") },
      { id: "agents", label: "Shared agents", hint: "Build once, the whole team runs it", values: v(false, false, true, true, true) },
      { id: "reviews", label: "Review before an agent acts", values: v(false, { value: "partial", note: "Email only" }, true, true, true) },
      { id: "history", label: "Run history", values: v("7 days", "30 days", "90 days", "1 year", "Custom") },
    ],
  },
  {
    id: "security",
    title: "Security and admin",
    rows: [
      { id: "sso", label: "Single sign-on", values: v(false, false, { value: "partial", note: "Add-on" }, true, true) },
      { id: "audit", label: "Audit log", values: v(false, false, false, true, true) },
      { id: "residency", label: "Data residency", values: v(false, false, false, { value: "partial", note: "EU only" }, true) },
      { id: "training", label: "Your data never trains models", values: v(true, true, true, true, true) },
    ],
  },
  {
    id: "support",
    title: "Support",
    rows: [
      { id: "help", label: "Help", values: v("Community", "Email", "Email", "Priority email", "Named engineer") },
      { id: "uptime", label: "Uptime commitment", values: v(false, false, false, "99.9%", "99.95%") },
    ],
  },
];

const LONG: PlanComparisonGroup[] = [
  ...GROUPS.slice(0, 3),
  {
    id: "integrations",
    title: "Integrations",
    rows: [
      { id: "connectors", label: "Connectors for your docs, tickets, code and chat tools, with incremental sync", values: v("3", "10", "All 60+", "All 60+", "All 60+ and custom") },
      { id: "webhooks", label: "Webhooks", values: v(false, true, true, true, true) },
      { id: "api", label: "API access with per-key spending limits and usage reports", values: v(false, { value: "partial", note: "Read only" }, true, true, true) },
      { id: "mcp", label: "Bring your own tool servers", values: v(false, false, true, true, true) },
      { id: "sandbox", label: "Code sandbox", hint: "Agents run code in an isolated machine that is wiped after every run, so nothing they install or download outlives the run", values: v(false, "1 at a time", "5 at a time", "20 at a time", "Unlimited") },
    ],
  },
  {
    id: "governance",
    title: "Governance",
    rows: [
      { id: "roles", label: "Custom roles", values: v(false, false, false, true, true) },
      { id: "budgets", label: "Spend limits per team", values: v(false, false, true, true, true) },
      { id: "retention", label: "Retention rules", values: v(false, false, false, true, true) },
      { id: "export", label: "Export every run", values: v(false, true, true, true, true) },
      { id: "redaction", label: "Redact personal data before it reaches a model", values: v(false, false, false, { value: "partial", note: "Emails and phone numbers" }, true) },
    ],
  },
  GROUPS[3]!,
];

const PLAN_OPTIONS = [
  { value: "three", label: "Three" },
  { value: "five", label: "Five" },
];
const ROW_OPTIONS = [
  { value: "standard", label: "Standard" },
  { value: "long", label: "Long" },
];

export default function PlanComparisonExample() {
  const [count, setCount] = useState("three");
  const [rows, setRows] = useState("standard");
  const plans = count === "five" ? FIVE : THREE;
  return (
    <>
      <PlanComparison
        key={`${count}-${rows}`}
        title="Pick the plan that fits"
        description="Every plan runs the same agents. What changes is how much they run, who shares them and the controls around them."
        plans={plans}
        groups={rows === "long" ? LONG : GROUPS}
        periods={PERIODS}
        defaultPeriod="yearly"
        footnote="Prices in USD, before tax."
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Plans">
            <SegmentedControl aria-label="Plans" size="sm" value={count} onValueChange={setCount} options={PLAN_OPTIONS} />
          </PanelRow>
          <PanelRow label="Rows">
            <SegmentedControl aria-label="Rows" size="sm" value={rows} onValueChange={setRows} options={ROW_OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
