"use client";

import { useState } from "react";
import { AgentOffice, type OfficeAgent, type OfficeRoom } from "@/components/ui/some-uiux/agent-office/agent-office";

export const title = "Six rooms, a desk for everyone";

const ROOMS: OfficeRoom[] = [
  { id: "support", label: "Support" },
  { id: "finance", label: "Finance" },
  { id: "lounge", label: "Lounge", kind: "lounge", color: "#14b8a6" },
  { id: "research", label: "Research", color: "#3b82f6" },
  { id: "engineering", label: "Engineering", color: "#8b5cf6" },
  { id: "planning", label: "Planning", color: "#f43f5e" },
];

const AGENTS: OfficeAgent[] = [
  {
    id: "ledger",
    name: "Ledger",
    room: "finance",
    state: "blocked",
    say: "Refund over the limit, need a yes",
    color: "#4f46e5",
    approval: { title: "Refund $240.00 to order 4471", detail: "issue_refund(order: 4471, amount: 240.00)\nReason: damaged in transit" },
  },
  { id: "smith", name: "Smith", room: "engineering", state: "working", tool: "run_tests", say: "Tests 38 of 42 green", color: "#be123c", hair: "cap" },
  { id: "anvil", name: "Anvil", room: "engineering", state: "working", color: "#7c3aed", hair: "bun" },
  { id: "bolt", name: "Bolt", room: "engineering", state: "working", tool: "deploy", say: "Staging is on 4.2", color: "#0f9d63", accessory: "headset" },
  { id: "compass", name: "Compass", room: "planning", state: "working", tool: "draft_doc", say: "Writing the Q1 plan", color: "#0e9aa7", hair: "long" },
  { id: "juno", name: "Juno", room: "support", state: "working", tool: "search_orders", say: "Found order 4471", color: "#9333ea", hair: "cap" },
  { id: "wren", name: "Wren", room: "research", state: "done", color: "#0891b2", hair: "fringe" },
  { id: "scout", name: "Scout", room: "research", state: "thinking", say: "Two sources disagree on Q3 churn", color: "#1d6fd1", hair: "cap" },
  { id: "slate", name: "Slate", room: "planning", state: "idle", color: "#ea580c", accessory: "scarf" },
];

export default function SixRoomsExample() {
  const [agents, setAgents] = useState(AGENTS);
  const set = (id: string, change: Partial<OfficeAgent>) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...change } : a)));
  return (
    <AgentOffice
      rooms={ROOMS}
      agents={agents}
      onApprove={(a) => set(a.id, { state: "working", tool: "issue_refund", say: "Refunded $240.00" })}
      onDecline={(a) => set(a.id, { state: "idle", tool: undefined, say: "Declined" })}
    />
  );
}
