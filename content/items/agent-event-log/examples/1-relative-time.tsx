"use client";

import { AgentEventLog, type AgentEvent } from "@/components/ui/some-uiux/agent-event-log/agent-event-log";

export const title = "Relative time, many events";

const BASE = Date.UTC(2026, 11, 4, 9, 30, 0);
const NAMES = ["tool.call", "tool.result", "response.output_text.delta", "response.output_text.delta", "response.output_text.delta", "response.done"];
const EVENTS: AgentEvent[] = Array.from({ length: 600 }, (_, i) => {
  const name = NAMES[i % NAMES.length]!;
  return {
    id: `r${i}`,
    name: i === 377 ? "tool.error" : name,
    direction: name === "tool.result" || name.startsWith("response") ? ("server" as const) : ("client" as const),
    at: BASE + i * 37,
    data: i === 377 ? { error: { message: "search_orders timed out after 10 s" } } : { index: i, name },
  };
});

export default function RelativeTimeExample() {
  return (
    <div className="mx-auto w-full max-w-[720px] py-4">
      <AgentEventLog title="Run events" events={EVENTS} timeFormat="relative" height={320} />
    </div>
  );
}
