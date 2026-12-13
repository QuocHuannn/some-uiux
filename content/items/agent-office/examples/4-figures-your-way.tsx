"use client";

import { AgentOffice, type OfficeAgent, type OfficeRoom } from "@/components/ui/some-uiux/agent-office/agent-office";

export const title = "Figures your way";

const ROOMS: OfficeRoom[] = [
  { id: "ops", label: "Ops", kind: "servers", color: "#f59e0b" },
  { id: "design", label: "Design", color: "#ec4899" },
  { id: "engineering", label: "Engineering", color: "#8b5cf6" },
];

// Each figure picks its shirt colour, hair (cap, long, tall, bun, fringe) and one accessory (headset, scarf, backpack, badge).
const AGENTS: OfficeAgent[] = [
  { id: "noor", name: "Noor", room: "design", state: "working", tool: "export_frames", say: "Exporting 12 frames", color: "#6d28d9", hair: "bun", accessory: "headset" },
  { id: "kai", name: "Kai", room: "engineering", state: "working", tool: "run_tests", say: "All 212 tests green", color: "#0e7490", hair: "cap", accessory: "badge" },
  { id: "milo", name: "Milo", room: "ops", state: "done", say: "Logs for Kai", handoffTo: "kai", color: "#ea580c", hair: "tall", accessory: "backpack" },
  { id: "iris", name: "Iris", room: "design", state: "thinking", say: "Three takes on the empty state", color: "#db2777", hair: "long", accessory: "scarf" },
];

export default function FiguresYourWayExample() {
  return <AgentOffice rooms={ROOMS} agents={AGENTS} />;
}
