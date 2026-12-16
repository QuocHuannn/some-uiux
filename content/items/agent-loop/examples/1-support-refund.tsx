"use client";

import type { CSSProperties } from "react";
import { FileText, Mail, Search, Receipt } from "lucide-react";
import { AgentLoop, type AgentLoopIteration } from "@/components/ui/some-uiux/agent-loop/agent-loop";

export const title = "Support refund";

const RUN: AgentLoopIteration[] = [
  {
    gather: { label: "Ticket 5531", detail: "Charged twice in March", tokens: 900, icon: <FileText /> },
    calls: [{ tool: "Billing", icon: <Receipt />, action: "List March charges", result: "Two charges of $48.00" }],
    verify: { passed: false, note: "Need the refund policy first" },
  },
  {
    gather: { label: "Refund policy", detail: "Section 4, 18 lines", tokens: 1700, icon: <Search /> },
    calls: [
      { tool: "Billing", icon: <Receipt />, action: "Refund one charge", result: "Refund R-2210 issued" },
      { tool: "Mail", icon: <Mail />, action: "Reply to customer", result: "Reply sent to Ines" },
    ],
    verify: { passed: true, note: "One charge left, customer told" },
  },
];

export default function AgentLoopSupportRefund() {
  return (
    <AgentLoop
      className="mx-auto"
      title="Refund agent"
      task="Ines says she was billed twice in March. Sort it out and reply to her."
      summary="One duplicate charge refunded under the policy, and Ines has a reply with the refund number."
      model={{ name: "Kestrel K2" }}
      labels={{ gather: "Read", act: "Act", verify: "Check" }}
      iterations={RUN}
      defaultSpeed={0.5}
      style={{ "--su-agent-loop-accent": "var(--chart-3)" } as CSSProperties}
    />
  );
}
