"use client";

import { ContextTreemap, type ContextSegment } from "@/components/ui/some-uiux/context-treemap/context-treemap";

export const title = "Near the limit";

const k = (n: number) => Math.round(n * 1000);

const SEGMENTS: ContextSegment[] = [
  { id: "system", label: "System prompt", tokens: k(4.1), kind: "system" },
  { id: "tools", label: "Tools", tokens: k(22.8), kind: "tools" },
  { id: "repo", label: "Repo map", tokens: k(26.4), kind: "other" },
  {
    id: "history",
    label: "Conversation",
    tokens: 0,
    kind: "history",
    parts: [
      { id: "t1", label: "Turn 1", tokens: k(6.2) },
      { id: "t2", label: "Turn 2", tokens: k(14.9) },
      { id: "t3", label: "Turn 3", tokens: k(21.3) },
      { id: "t4", label: "Turn 4", tokens: k(11.8) },
      { id: "t5", label: "Turn 5", tokens: k(9.4) },
    ],
  },
  { id: "reserve", label: "Output reserve", tokens: k(8), kind: "output" },
];

export default function NearTheLimitExample() {
  return (
    <div className="mx-auto w-full max-w-[640px] py-2">
      <ContextTreemap segments={SEGMENTS} limit={128_000} title="Coder's context" height={220} />
    </div>
  );
}
