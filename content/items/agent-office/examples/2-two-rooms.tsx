"use client";

import { useState } from "react";
import { AgentOffice, type OfficeAgent, type OfficeRoom } from "@/components/ui/some-uiux/agent-office/agent-office";

export const title = "Two rooms";

const ROOMS: OfficeRoom[] = [
  { id: "infra", label: "Infra", kind: "servers", color: "#8b5cf6" },
  { id: "support", label: "Support", color: "#10b981" },
];

const AGENTS: OfficeAgent[] = [
  {
    id: "patch",
    name: "Patch",
    room: "infra",
    state: "blocked",
    say: "Restart the primary database?",
    color: "#7c3aed",
    hair: "tall",
    approval: { title: "Restart the primary database", detail: "db restart main --graceful\nDowntime: about 40 seconds\nReplica takes reads meanwhile" },
  },
  { id: "juno", name: "Juno", room: "support", state: "working", tool: "search_orders", say: "Three refunds waiting on carriers", color: "#1d6fd1", hair: "cap", accessory: "headset" },
  { id: "rivet", name: "Rivet", room: "infra", state: "working", tool: "rollout", say: "Rolling out api 4.2 to 3 of 9 pods", color: "#be123c", accessory: "backpack" },
];

export default function TwoRoomsExample() {
  const [agents, setAgents] = useState(AGENTS);
  const set = (id: string, change: Partial<OfficeAgent>) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...change } : a)));
  return (
    <AgentOffice
      rooms={ROOMS}
      agents={agents}
      onApprove={(a) => set(a.id, { state: "working", tool: "db_restart", say: "Restarting, replica is taking reads" })}
      onDecline={(a) => set(a.id, { state: "idle", tool: undefined, say: "Holding the restart until tonight" })}
    />
  );
}
