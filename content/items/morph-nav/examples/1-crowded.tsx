"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MorphNav, type MorphNavItem, type MorphNavLink, type MorphNavSearchEntry } from "@/components/ui/some-uiux/morph-nav/morph-nav";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Crowded and narrow";
export const flush = true;

const Dot = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <circle cx="8" cy="8" r="4.5" />
  </svg>
);

const slug = (s: string) => `#/${s.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

// Twelve links with long names and descriptions, one without a description, one without an icon, one without a link.
const PLATFORM: MorphNavLink[] = [
  { label: "Conversation intelligence", description: "Topics, sentiment and escalations across every channel your agents answer", icon: <Dot /> },
  { label: "Knowledge base sync", description: "Keep answers current from wikis, tickets and shared drives", icon: <Dot /> },
  { label: "Human handoff", description: "Route a thread to the right person with the full context attached", icon: <Dot /> },
  { label: "Prompt and policy versioning", description: "Diff, review and roll back what your agents were told", icon: <Dot /> },
  { label: "Cost controls", icon: <Dot /> },
  { label: "Usage analytics and per-team budget alerts", description: "Spend by workspace, model and feature", icon: <Dot /> },
  { label: "Sandboxed tool execution", description: "Run code and browser tasks in isolated workers", icon: <Dot /> },
  { label: "Audit trail", description: "Every action, who approved it and when", icon: <Dot /> },
  { label: "Data residency", description: "Keep conversations in the region you choose" },
  { label: "Offline evaluation suites", description: "Replay last month's traffic against a new prompt", icon: <Dot /> },
  { label: "Voice channel (beta)", description: "Phone and in-app voice with the same agents", icon: <Dot /> },
  { label: "Single sign-on and directory sync", description: "SAML, SCIM and group-based roles", icon: <Dot /> },
].map((l, i) => (i === 4 ? l : { ...l, href: slug(l.label) }));

const MANY: MorphNavItem[] = [
  { value: "platform", label: "Platform", links: PLATFORM, columns: 2 },
  {
    value: "industries",
    label: "Solutions by industry",
    links: ["Healthcare providers", "Insurance claims", "Retail and marketplaces", "Public sector"].map((label) => ({ label, href: slug(label), description: "Templates, policies and a reference rollout" })),
  },
  { value: "enterprise", label: "Enterprise and compliance", href: "#/enterprise" },
  { value: "developers", label: "Developers", links: ["Quickstart", "API reference", "Webhooks"].map((label) => ({ label, href: slug(label) })) },
  { value: "customers", label: "Customers", href: "#/customers" },
  { value: "pricing", label: "Pricing", href: "#/pricing" },
  { value: "changelog", label: "Changelog", href: "#/changelog" },
];
const FEW = MANY.filter((it) => ["platform", "industries"].includes(it.value));

const SEARCH: MorphNavSearchEntry[] = [...PLATFORM, ...MANY.filter((it) => !it.links)].map((e) => ("value" in e ? { label: e.label, group: "Company", href: e.href } : { label: e.label, description: e.description, group: "Platform", href: e.href, icon: e.icon }));

const Mark = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <circle cx="14" cy="14" r="14" className="fill-primary" />
    <path d="M7.5 15c2.2-2.6 4.3-2.6 6.5 0s4.3 2.6 6.5 0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="stroke-primary-foreground" fill="none" />
  </svg>
);

const WIDTHS: Record<string, string> = { full: "100%", mid: "560px", narrow: "340px" };

export default function MorphNavCrowdedExample() {
  const [width, setWidth] = useState("full");
  const [links, setLinks] = useState("many");
  const [went, setWent] = useState<string | null>(null);
  return (
    <>
      <div className="flex min-h-[34rem] w-full flex-col items-center gap-8 px-3 pt-5 pb-8 sm:px-6">
        <div className="w-full max-w-full" style={{ width: WIDTHS[width] }}>
          <MorphNav
            label="Marrowfield"
            brand={{ name: "Marrowfield Cloud", mark: <Mark /> }}
            collapseBelow={480}
            items={links === "many" ? MANY : FEW}
            current="enterprise"
            search={{ items: SEARCH, placeholder: "Search features, guides and plans", label: "Search Marrowfield" }}
            action={{ label: "Book a demo", href: "#/demo", onClick: () => setWent("Book a demo") }}
            onNavigate={(d, e) => {
              e.preventDefault();
              setWent(d.label);
            }}
          />
        </div>
        <p aria-live="polite" className="min-h-5 max-w-md text-balance px-2 text-center text-[13px] text-muted-foreground">
          {went ? (
            <>
              Went to <span className="font-medium text-foreground">{went}</span>
            </>
          ) : (
            "Long section names and a twelve-link panel. Narrow the width or add sections and they fold into one menu."
          )}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Width">
            <SegmentedControl aria-label="Width" size="sm" value={width} onValueChange={setWidth} options={[{ value: "full", label: "Full" }, { value: "mid", label: "560px" }, { value: "narrow", label: "340px" }]} />
          </PanelRow>
          <PanelRow label="Sections">
            <SegmentedControl aria-label="Sections" size="sm" value={links} onValueChange={setLinks} options={[{ value: "few", label: "Two" }, { value: "many", label: "Seven" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
