import type { ChordCategory, ChordGroup } from "@/components/ui/some-uiux/chord-diagram/chord-diagram";

export const SERVICES: ChordGroup[] = [
  { id: "gateway", label: "Gateway", category: "edge" },
  { id: "auth", label: "Auth", category: "edge" },
  { id: "orchestrator", label: "Orchestrator", category: "agents" },
  { id: "tools", label: "Tool runner", category: "agents" },
  { id: "retrieval", label: "Retrieval", category: "data" },
  { id: "vector", label: "Vector store", category: "data" },
  { id: "notify", label: "Notifier", category: "edge" },
];

export const CATEGORIES: ChordCategory[] = [
  { id: "edge", label: "Edge" },
  { id: "agents", label: "Agent runtime" },
  { id: "data", label: "Data" },
];

/** Thousands of calls per hour from the row service to the column service. */
export const BEFORE = [
  [0, 92, 148, 0, 31, 0, 12],
  [24, 0, 9, 0, 0, 0, 3],
  [61, 18, 0, 174, 133, 0, 46],
  [0, 4, 158, 0, 22, 0, 0],
  [0, 0, 97, 6, 0, 211, 0],
  [0, 0, 0, 0, 189, 0, 0],
  [8, 0, 0, 0, 0, 0, 0],
];
/** After moving retrieval behind a cache: fewer store reads, more tool calls. */
export const AFTER = [
  [0, 88, 171, 0, 26, 0, 15],
  [21, 0, 11, 0, 0, 0, 4],
  [74, 15, 0, 236, 118, 0, 58],
  [0, 5, 219, 0, 41, 0, 0],
  [0, 0, 104, 9, 0, 87, 0],
  [0, 0, 0, 0, 79, 0, 0],
  [10, 0, 0, 0, 0, 0, 0],
];
