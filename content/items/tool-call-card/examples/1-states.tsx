"use client";

import { ToolCallCard } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import type { Actor, Span } from "@/lib/some-uiux/types";

export const title = "States";
export const flush = true;

const ACTORS: Actor[] = [
  { id: "web", type: "tool", label: "web_search" },
  { id: "fetch", type: "tool", label: "fetch_page" },
];

/** A fixed clock, so the running call always reads 1s. */
const NOW = 1_760_000_000_000;
const SPANS: Span[] = [
  { id: "a", from: "agent", to: "web", startedAt: NOW - 1200, summary: "Searched the web for “CRM pricing per seat 2026”" },
  { id: "b", from: "agent", to: "fetch", startedAt: NOW - 3000, endedAt: NOW - 2190, outcome: "success", summary: "Read northwind-crm.example/pricing" },
  {
    id: "c",
    from: "agent",
    to: "fetch",
    startedAt: NOW - 2000,
    endedAt: NOW - 1580,
    outcome: "failure",
    summary: "Read ledgerly.example/pricing",
    input: { url: "https://ledgerly.example/pricing", format: "text" },
    error: "403 Forbidden: the page blocks automated readers.",
  },
];

export default function ToolCallStatesExample() {
  return (
    <div className="mx-auto flex w-full max-w-[672px] flex-col gap-0.5 px-4 py-6">
      {SPANS.map((s) => (
        <ToolCallCard key={s.id} span={s} actors={ACTORS} now={NOW} onRetry={() => {}} />
      ))}
    </div>
  );
}
