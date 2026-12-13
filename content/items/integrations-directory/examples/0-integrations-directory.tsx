"use client";

import { useState } from "react";
import { IntegrationsDirectory, type Integration } from "@/components/ui/some-uiux/integrations-directory/integrations-directory";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Integrations Directory";

/** Demo "now", so the sync times stay put. */
const NOW = Date.parse("2026-12-04T10:00:00Z");
const minsAgo = (m: number) => new Date(NOW - m * 60_000).toISOString();

const SYNC_SETTINGS = [
  { id: "auto", label: "Sync automatically", description: "Every 15 minutes", enabled: true },
  { id: "notify", label: "Tell me when a sync fails", enabled: false },
];

const INTEGRATIONS: Integration[] = [
  { id: "ledgerline", name: "Ledgerline", category: "Finance", tint: "var(--chart-1)", description: "Send paid invoices and refunds to your books, matched to the right accounts.", connected: true, account: "finance@halden.example", lastSync: minsAgo(12), badge: "Popular", publisher: "Built by Ledgerline", permissions: ["Read invoices and refunds", "Create journal entries", "Read your chart of accounts"], settings: SYNC_SETTINGS },
  { id: "helpstead", name: "Helpstead", category: "Support", tint: "var(--chart-2)", description: "Turn customer emails into tickets and show order history next to each one.", connected: true, account: "support.halden.example", lastSync: minsAgo(3), publisher: "Built by Helpstead", permissions: ["Read customers and orders", "Create and update tickets"], settings: SYNC_SETTINGS },
  { id: "docketry", name: "Docketry", category: "Docs", tint: "var(--chart-3)", description: "Search your team's pages from anywhere and link them to records.", publisher: "Built by us", permissions: ["Read pages you can see", "Create links between pages and records"] },
  { id: "pipewell", name: "Pipewell CRM", category: "Sales", tint: "var(--chart-4)", description: "Keep contacts and deals in step both ways, with owners and stages.", connected: true, account: "Halden sales", lastSync: minsAgo(60 * 26), publisher: "Built by Pipewell", permissions: ["Read and write contacts", "Read and write deals", "Read team members"], settings: SYNC_SETTINGS },
  { id: "ringpost", name: "Ringpost Chat", category: "Communication", tint: "var(--chart-5)", description: "Post alerts and daily summaries to channels, and reply to approvals from chat.", badge: "New", publisher: "Built by us", permissions: ["Post messages to channels you pick", "Read replies in those threads"] },
  { id: "formwell", name: "Formwell", category: "Marketing", tint: "var(--chart-1)", description: "Add form answers as contacts and tag them by the form they came from.", publisher: "Built by Formwell", permissions: ["Read form answers", "Create contacts"] },
  { id: "paysteady", name: "Paysteady", category: "Finance", tint: "var(--chart-2)", description: "Take card and bank payments at checkout and see payouts in one place.", publisher: "Built by Paysteady", permissions: ["Create payments and refunds", "Read payouts"] },
  { id: "countwise", name: "Countwise Analytics", category: "Analytics", tint: "var(--chart-3)", description: "Send product events and revenue so funnels and cohorts match your numbers.", badge: "Beta", publisher: "Built by Countwise", permissions: ["Send events", "Read revenue totals"] },
  { id: "daybook", name: "Daybook Calendar", category: "Communication", tint: "var(--chart-4)", description: "Book meetings from a record and log them on its timeline when they happen.", publisher: "Built by Daybook", permissions: ["Read your free and busy times", "Create events"] },
  { id: "driftbox", name: "Driftbox Storage", category: "Docs", tint: "var(--chart-5)", description: "Attach files from shared folders and keep them up to date when they change.", publisher: "Built by Driftbox", permissions: ["Read files you pick", "Watch those files for changes"] },
  { id: "statusline", name: "Statusline", category: "Support", tint: "var(--chart-1)", description: "Show live incidents to customers in the help widget and pause campaigns during one.", publisher: "Built by us", permissions: ["Read incidents and maintenance"] },
  { id: "labelhouse", name: "Labelhouse", category: "Operations", tint: "var(--chart-2)", description: "Buy shipping labels, print packing slips and send tracking to customers.", publisher: "Built by Labelhouse", permissions: ["Read orders to ship", "Buy labels on your account", "Email tracking to customers"] },
];

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export default function Example() {
  const [data, setData] = useState<"all" | "empty">("all");
  const [fails, setFails] = useState(false);
  return (
    <>
      <IntegrationsDirectory
        key={data}
        integrations={data === "all" ? INTEGRATIONS : []}
        now={NOW}
        onConnect={async (i) => {
          await wait(900);
          if (fails) throw new Error(`${i.name} did not answer. Check that the account is active, then try again.`);
          return { account: "halden.example" };
        }}
        onDisconnect={() => wait(700)}
        onSync={async (i) => {
          await wait(800);
          if (fails) throw new Error(`${i.name} did not answer.`);
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              size="sm"
              aria-label="Data"
              value={data}
              onValueChange={(v) => setData(v as "all" | "empty")}
              options={[
                { value: "all", label: "Twelve connectors" },
                { value: "empty", label: "None" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Backend">
            <SegmentedControl
              size="sm"
              aria-label="Backend"
              value={fails ? "fails" : "works"}
              onValueChange={(v) => setFails(v === "fails")}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
