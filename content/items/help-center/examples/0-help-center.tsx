"use client";

import { useState } from "react";
import { HelpCenter, type HelpArticle, type HelpCategory } from "@/components/ui/some-uiux/blocks/content/help-center";

export const title = "Help Center";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const CATEGORIES: HelpCategory[] = [
  { id: "start", title: "Getting started", description: "Connect your first agent and watch a run.", icon: <Icon d="M4 10h12M10 4l6 6-6 6" /> },
  { id: "billing", title: "Plans and billing", description: "Invoices, seats, upgrades and refunds.", icon: <Icon d="M3 6h14v9H3zM3 9h14" /> },
  {
    id: "security",
    title: "API keys and security",
    description: "Keys, roles, SSO and audit logs.",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12.5 7.5a3 3 0 1 1-1 2.24L5 16H3v-2l6.5-6.5" />
      </svg>
    ),
  },
  { id: "runs", title: "Runs and approvals", description: "Plans, approvals, traces and costs.", icon: <Icon d="M4 5h8M4 10h12M4 15h6" /> },
];

const ARTICLES: HelpArticle[] = [
  {
    id: "first-agent",
    category: "start",
    title: "Connect your first agent",
    summary: "Install the SDK, send one event, and see it live.",
    popular: true,
    updated: "2026-11-02",
    blocks: [
      { type: "p", text: "You need an API key and five minutes." },
      { type: "ol", items: ["Create a key under Settings, API keys.", "Install the SDK in your agent's project.", "Send a run.start event and open Runs."] },
      { type: "callout", tone: "info", text: "Events arrive within a second. If nothing shows, check the key's project." },
    ],
  },
  {
    id: "invite",
    category: "start",
    title: "Invite your team",
    summary: "Add people and choose what they can approve.",
    blocks: [{ type: "p", text: "Open Settings, Team, and send invites. Choose a role for each person: viewers can watch runs; approvers can approve plans and actions." }],
  },
  {
    id: "change-plan",
    category: "billing",
    title: "Change your plan",
    summary: "Upgrade, downgrade or cancel at any time.",
    popular: true,
    updated: "2026-10-20",
    blocks: [{ type: "p", text: "Open Settings, Billing, and choose a plan. Upgrades start right away and are prorated; downgrades start at the next renewal." }],
  },
  {
    id: "invoices",
    category: "billing",
    title: "Download invoices",
    summary: "Every invoice as a PDF, with your tax ID.",
    blocks: [{ type: "p", text: "Invoices are under Settings, Billing, Invoices. Add your company's tax ID before you download them." }],
  },
  {
    id: "rotate-key",
    category: "security",
    title: "Rotate an API key",
    summary: "Replace a key without downtime.",
    popular: true,
    blocks: [
      { type: "p", text: "Create a second key, deploy it, then revoke the old one. Both work until you revoke." },
      { type: "callout", tone: "warning", text: "A revoked key stops working within a minute, everywhere." },
    ],
  },
  {
    id: "run-waiting",
    category: "runs",
    title: "Why is a run waiting?",
    summary: "Runs pause when an approval is pending.",
    popular: true,
    blocks: [{ type: "p", text: "A run waits when an agent asks for approval. Open the run and look for the highlighted step, or check Approvals in the sidebar." }],
  },
  {
    id: "cost-limit",
    category: "runs",
    title: "Set a cost limit per run",
    summary: "Stop runs that spend more than you expect.",
    blocks: [{ type: "p", text: "Under Settings, Limits, set a maximum per run. A run that reaches it pauses and asks for approval to go on." }],
  },
];

export default function HelpCenterExample() {
  const [log, setLog] = useState("Open a category or an article, then rate it");
  return (
    <div className="px-1 py-6 sm:px-4">
      <HelpCenter
        categories={CATEGORIES}
        articles={ARTICLES}
        description="Guides and answers for Relaybox."
        onFeedback={(id, helpful, comment) => setLog(`onFeedback(${JSON.stringify(id)}, ${helpful}${comment ? `, ${JSON.stringify(comment)}` : ""})`)}
        contact={{ title: "Still stuck?", text: "Our team answers within one working day.", label: "Contact support", onClick: () => setLog("contact") }}
      />
      <p aria-live="polite" className="mt-6 font-mono text-[11.5px] text-muted-foreground">
        {log}
      </p>
    </div>
  );
}
