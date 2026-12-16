"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MorphNav, type MorphNavItem, type MorphNavSearchEntry } from "@/components/ui/some-uiux/morph-nav/morph-nav";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Morph nav";
export const flush = true;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const I = {
  agent: <Icon d="M8 2.5v2M4.5 6.5h7a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1ZM6.25 9.25h.01M9.75 9.25h.01" />,
  flow: <Icon d="M4 3.5h3v3H4zM9 9.5h3v3H9zM5.5 6.5v2a1 1 0 0 0 1 1H9" />,
  eval: <Icon d="M3 12.5h10M4.5 10V7.5M8 10V4.5M11.5 10V6" />,
  trace: <Icon d="M2.5 8h2l1.5-3.5 2.5 7 1.5-3.5h3.5" />,
  shield: <Icon d="M8 2.5 12.5 4v3.5c0 2.9-2 4.9-4.5 6-2.5-1.1-4.5-3.1-4.5-6V4L8 2.5ZM6.25 8l1.25 1.25L10 6.75" />,
  route: <Icon d="M4 4.5a1.5 1.5 0 1 0 0-.01M12 11.5a1.5 1.5 0 1 0 0-.01M5.5 4.5h3.75a2 2 0 0 1 0 4H6.75a2 2 0 0 0 0 4h3.75" />,
  headset: <Icon d="M3.5 9.5v-1a4.5 4.5 0 0 1 9 0v1M3.5 9.5h1.5v3H4.5a1 1 0 0 1-1-1v-2ZM12.5 9.5H11v3h.5a1 1 0 0 0 1-1v-2Z" />,
  book: <Icon d="M3 3.5h4a1 1 0 0 1 1 1v8a1 1 0 0 0-1-1H3zM13 3.5H9a1 1 0 0 0-1 1v8a1 1 0 0 1 1-1h4z" />,
  code: <Icon d="M5.5 5 2.5 8l3 3M10.5 5l3 3-3 3M9 3.5l-2 9" />,
  gear: <Icon d="M8 5.75a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5ZM8 2v1.5M8 12.5V14M2 8h1.5M12.5 8H14M3.75 3.75l1.06 1.06M11.19 11.19l1.06 1.06M3.75 12.25l1.06-1.06M11.19 4.81l1.06-1.06" />,
  pulse: <Icon d="M2.5 8h2.5l1.5-2 3 4 1.5-2h2.5" />,
  box: <Icon d="M8 2.5 13 5v6l-5 2.5L3 11V5l5-2.5ZM3 5l5 2.5L13 5M8 7.5v6" />,
};

const Arrow = () => (
  <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
  </svg>
);

/** A card beside the Product links: a run drawn as a little timeline, in kit tokens. */
function LaunchCard() {
  return (
    <div className="flex h-full flex-col gap-2">
      <div aria-hidden="true" className="relative h-28 overflow-hidden rounded-xl bg-muted ring-1 ring-border">
        <svg viewBox="0 0 220 112" className="absolute inset-0 size-full" preserveAspectRatio="none">
          {[22, 46, 70, 94].map((y, i) => (
            <g key={y}>
              <rect x="14" y={y - 6} width="44" height="12" rx="6" className="fill-foreground/10" />
              <rect x={66 + i * 18} y={y - 5} width={70 - i * 8} height="10" rx="5" className={i === 2 ? "fill-primary" : "fill-foreground/25"} />
            </g>
          ))}
          <line x1="140" y1="10" x2="140" y2="104" strokeDasharray="3 4" className="stroke-foreground/30" />
        </svg>
      </div>
      <div className="px-1">
        <p className="text-[13.5px] font-medium text-foreground">Replay any agent run</p>
        <p className="text-[12.5px] leading-[18px] text-muted-foreground">Scrub through each step, tool call and token.</p>
      </div>
      <button type="button" className="mt-auto inline-flex w-fit items-center gap-1 rounded-md px-1 text-[12.5px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        See what shipped <Arrow />
      </button>
    </div>
  );
}

/** A short customer quote beside the Solutions links. */
function QuoteCard() {
  return (
    <figure className="flex h-full flex-col justify-between gap-3 rounded-xl bg-muted p-3.5 ring-1 ring-border">
      <blockquote className="text-[13.5px] leading-5 text-foreground">“Our support queue clears before lunch now. Agents draft, people approve.”</blockquote>
      <figcaption className="flex items-center gap-2">
        <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">MO</span>
        <span className="text-[12px] leading-4 text-muted-foreground">
          <span className="block font-medium text-foreground">Mara Okafor</span>
          Head of Support, Fernway Freight
        </span>
      </figcaption>
    </figure>
  );
}

const ITEMS: MorphNavItem[] = [
  {
    value: "product",
    label: "Product",
    links: [
      { label: "Agents", description: "Plan, act and hand back to a person", icon: I.agent, href: "#/agents" },
      { label: "Workflows", description: "Chain agents with approval steps", icon: I.flow, href: "#/workflows" },
      { label: "Evals", description: "Score every release before it ships", icon: I.eval, href: "#/evals" },
      { label: "Traces", description: "Each step, tool call and cost", icon: I.trace, href: "#/traces" },
      { label: "Guardrails", description: "Policies checked on every turn", icon: I.shield, href: "#/guardrails" },
      { label: "Model routing", description: "Pick the right model per task", icon: I.route, href: "#/routing" },
    ],
    aside: <LaunchCard />,
    footer: (
      <button type="button" className="inline-flex items-center gap-1.5 rounded-md text-[12.5px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        Scheduled evals are live <Arrow />
      </button>
    ),
  },
  {
    value: "solutions",
    label: "Solutions",
    links: [
      { label: "Support teams", description: "Drafted replies, human sign-off", icon: I.headset, href: "#/support" },
      { label: "Research", description: "Sources in, cited brief out", icon: I.book, href: "#/research" },
      { label: "Engineering", description: "Review agents in your pull requests", icon: I.code, href: "#/engineering" },
      { label: "Operations", description: "Back-office tasks on a schedule", icon: I.gear, href: "#/operations" },
    ],
    columns: 1,
    aside: <QuoteCard />,
  },
  {
    value: "developers",
    label: "Developers",
    links: [
      { label: "Docs", description: "Guides from first agent to production", icon: I.book, href: "#/docs" },
      { label: "API reference", description: "Every endpoint and event", icon: I.code, href: "#/api" },
      { label: "SDKs", description: "TypeScript, Python and Go", icon: I.box, href: "#/sdks" },
      { label: "Status", description: "Uptime and incident history", icon: I.pulse, href: "#/status" },
    ],
    columns: 1,
  },
  { value: "pricing", label: "Pricing", href: "#/pricing" },
];

const SEARCH: MorphNavSearchEntry[] = [
  { label: "Agents", description: "Plan, act and hand back to a person", group: "Product", icon: I.agent, href: "#/agents" },
  { label: "Evals", description: "Score every release before it ships", group: "Product", icon: I.eval, href: "#/evals", keywords: "test benchmark quality" },
  { label: "Pricing", description: "Free, Team and Enterprise plans", group: "Company", icon: I.box, href: "#/pricing", keywords: "plans cost billing" },
  { label: "Docs", description: "Guides from first agent to production", group: "Developers", icon: I.book, href: "#/docs" },
  { label: "Status", description: "Uptime and incident history", group: "Developers", icon: I.pulse, href: "#/status" },
  { label: "Workflows", description: "Chain agents with approval steps", group: "Product", icon: I.flow, href: "#/workflows" },
  { label: "Traces", description: "Each step, tool call and cost", group: "Product", icon: I.trace, href: "#/traces", keywords: "logs debug observability" },
  { label: "Guardrails", description: "Policies checked on every turn", group: "Product", icon: I.shield, href: "#/guardrails", keywords: "safety policy pii" },
  { label: "Model routing", description: "Pick the right model per task", group: "Product", icon: I.route, href: "#/routing", keywords: "llm fallback" },
  { label: "Support teams", description: "Drafted replies, human sign-off", group: "Solutions", icon: I.headset, href: "#/support" },
  { label: "Research", description: "Sources in, cited brief out", group: "Solutions", icon: I.book, href: "#/research" },
  { label: "API reference", description: "Every endpoint and event", group: "Developers", icon: I.code, href: "#/api", keywords: "rest webhooks" },
  { label: "SDKs", description: "TypeScript, Python and Go", group: "Developers", icon: I.box, href: "#/sdks" },
  { label: "Security", description: "SSO, audit log and data residency", group: "Company", icon: I.shield, href: "#/security", keywords: "soc compliance" },
];

const Mark = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="8" className="fill-foreground" />
    <path d="m8.75 9.25 5.25 9.5 5.25-9.5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="stroke-background" fill="none" />
  </svg>
);

function Stage({ children }: { children: ReactNode }) {
  return <div className="relative flex min-h-[30rem] w-full flex-col items-center gap-10 px-3 pt-5 pb-8 sm:px-6 sm:pt-6">{children}</div>;
}

export default function MorphNavExample() {
  const [bar, setBar] = useState("full");
  const [layout, setLayout] = useState("auto");
  const [search, setSearch] = useState("on");
  const [went, setWent] = useState<string | null>(null);
  return (
    <>
      <Stage>
        <MorphNav
          className="max-w-3xl"
          label="Velloquin"
          brand={{ name: "Velloquin", mark: <Mark />, href: "#/" }}
          items={ITEMS}
          current="product"
          compact={bar === "compact"}
          collapseBelow={layout === "folded" ? 100000 : 520}
          search={search === "on" ? { items: SEARCH, placeholder: "Search Velloquin", label: "Search Velloquin" } : undefined}
          action={{ label: "Book a demo", onClick: () => setWent("Book a demo") }}
          onNavigate={(d, e) => {
            e.preventDefault();
            setWent(d.label);
          }}
        />
        <div className="flex w-full max-w-xl flex-col items-center gap-3 text-center">
          <h3 className="text-balance text-[22px] font-semibold tracking-tight sm:text-[26px]">Agents your team can review</h3>
          <p className="max-w-md text-pretty text-[14px] text-muted-foreground">Links report their destination below instead of leaving the page. The keyboard works too: arrows step between sections.</p>
          <p aria-live="polite" className="min-h-5 text-[13px] text-muted-foreground">
            {went ? (
              <>
                Went to <span className="font-medium text-foreground">{went}</span>
              </>
            ) : (
              "No destination picked yet"
            )}
          </p>
        </div>
      </Stage>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Bar">
            <SegmentedControl aria-label="Bar" size="sm" value={bar} onValueChange={setBar} options={[{ value: "full", label: "Regular" }, { value: "compact", label: "Slim" }]} />
          </PanelRow>
          <PanelRow label="Sections">
            <SegmentedControl aria-label="Sections" size="sm" value={layout} onValueChange={setLayout} options={[{ value: "auto", label: "Auto" }, { value: "folded", label: "One menu" }]} />
          </PanelRow>
          <PanelRow label="Search">
            <SegmentedControl aria-label="Search" size="sm" value={search} onValueChange={setSearch} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
