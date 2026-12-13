"use client";

import { useMemo } from "react";
import { RunTrace } from "@/components/ui/some-uiux/run-trace/run-trace";
import { createAgentRun } from "@/lib/some-uiux/run";
import type { AgentEvent } from "@/lib/some-uiux/types";
import { ACTORS, LINKS } from "@/content/items/run-overview/data";

export const title = "Run Trace";

const T0 = Date.UTC(2026, 10, 24, 14, 0, 0);
const NOW = T0 + 130_100;
const call = (id: string, from: string, to: string, at: number, dur: number | null, summary: string, extra?: { error?: string }): AgentEvent[] => [
  { type: "span.start", id, from, to, summary, at: T0 + at * 1000 },
  ...(dur === null ? [] : [{ type: "span.end" as const, id, at: T0 + (at + dur) * 1000, outcome: extra?.error ? ("failure" as const) : ("success" as const), error: extra?.error }]),
];

const events: AgentEvent[] = [
  { type: "reset" },
  ...ACTORS.map((actor): AgentEvent => ({ type: "actor", actor })),
  ...LINKS.map(([from, to]): AgentEvent => ({ type: "link", from, to })),
  { type: "approval.request", id: "refund", actor: "billing", title: "Refund $49.00 to order #4812", at: T0 + 110_000 },
  ...call("a1", "escalate", "huddle", 0, 3, "post in #incidents"),
  ...call("a2", "lead", "classify", 58, 40, "Tag new tickets"),
  ...call("a3", "classify", "helpdesk", 61, 2, "list tickets: new"),
  ...call("a4", "classify", "helpdesk", 65, 3, "update #4801 tags", { error: "422: tag limit exceeded" }),
  ...call("a5", "classify", "helpdesk", 71, 2, "update #4801 tags"),
  ...call("a6", "research", "kb", 74, 3, "search: EU refund window"),
  ...call("a7", "research", "kb", 79, 4, "open: Consumer rights"),
  ...call("a8", "lead", "draft", 85, null, "Draft refund replies"),
  ...call("a9", "draft", "helpdesk", 89, 2, "read ticket #4812"),
  ...call("a10", "billing", "paylane", 92, 3, "find charge for #4812"),
];

export default function RunTraceExample() {
  const run = useMemo(() => {
    const r = createAgentRun();
    r.emit(events);
    return r;
  }, []);
  return <RunTrace run={run} now={NOW} />;
}
