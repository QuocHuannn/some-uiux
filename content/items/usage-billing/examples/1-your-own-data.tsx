"use client";

import { useRef, useState } from "react";
import { UsageBilling, type BillingPlan, type BudgetRule, type UsageMeter } from "@/components/ui/some-uiux/usage-billing/usage-billing";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own data";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// Postwick is a fictional email-sending API billed per message, attachment storage and dedicated addresses.
const METERS: UsageMeter[] = [
  { id: "mail", name: "Messages sent", unit: "msgs", used: 1_310_000, compact: true, overage: "Over the limit: €0.40/1k" },
  { id: "files", name: "Attachment storage", unit: "GB", used: 88, overage: "Over the limit: €0.05/GB" },
  { id: "ips", name: "Dedicated addresses", unit: "IPs", used: 2, peak: true },
];
const START: BillingPlan = { id: "starter", name: "Starter", price: 79, limits: { mail: 1_500_000, files: 100, ips: 2 }, perks: ["Bounce handling"] };
const NEXT: BillingPlan = { id: "volume", name: "Volume", price: 249, limits: { mail: 6_000_000, files: 500, ips: 6 }, perks: ["Inbox placement tests"] };
const DAILY = [3.1, 3.4, 2.2, 2.6, 4.8, 5.2, 5.0, 4.9, 2.4, 2.1, 5.3, 5.6, 5.8, 6.1, 5.9, 2.8, 2.5, 6.4, 6.6, 6.9, 7.2];

export default function UsageBillingOwnData() {
  const [log, setLog] = useState("no changes yet; the first upgrade is declined on purpose");
  const tries = useRef(0);

  return (
    <>
      <UsageBilling
        className="mx-auto max-w-[920px]"
        title="Plan and usage"
        cycle={{ month: "November", days: 30, today: 21 }}
        dailySpend={DAILY}
        budget={140}
        meters={METERS}
        plan={START}
        nextPlan={NEXT}
        rules={[{ id: "half", amount: 60, email: true, chat: true }]}
        onRulesChange={(rules: BudgetRule[]) => setLog(rules.map((r) => `€${r.amount}${r.email ? " email" : ""}${r.chat ? " chat" : ""}`).join(", ") || "no alerts")}
        invoices={[
          { id: "oct", number: "PW-1042", period: "October", issued: "Nov 1", amount: 96.4, status: "paid" },
          { id: "sep", number: "PW-0987", period: "September", issued: "Oct 1", amount: 88.15, status: "paid" },
        ]}
        card={{ label: "Card", last4: "2290", expires: "03/27" }}
        currency="EUR"
        locale="en-IE"
        onUpgrade={async () => {
          await wait(900);
          tries.current += 1;
          if (tries.current === 1) throw new Error("The bank declined this card. Try again or use another card.");
        }}
        onDownload={() => wait(600)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onRulesChange">
            <span className="text-[12.5px] text-muted-foreground tabular-nums">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
