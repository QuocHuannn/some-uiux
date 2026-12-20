"use client";

import type { CSSProperties } from "react";
import { ObservabilityTrace, type TraceSpan } from "@/components/ui/some-uiux/observability-trace/observability-trace";

export const title = "Nightly export";

const SPANS: TraceSpan[] = [
  { id: "job", name: "export.nightly", service: "scheduler", start: 0, duration: 2840 },
  { id: "q", name: "orders.query", service: "warehouse", parent: "job", start: 40, duration: 1180 },
  { id: "w", name: "csv.write", service: "worker", parent: "job", start: 1240, duration: 960 },
  { id: "z", name: "gzip", service: "worker", parent: "w", start: 1260, duration: 410 },
  { id: "u", name: "bucket.put", service: "storage", parent: "job", start: 2220, duration: 520 },
  { id: "n", name: "notify.team", service: "chat", parent: "job", start: 2760, duration: 60 },
];

export default function BatchJobExample() {
  return (
    <ObservabilityTrace
      className="mx-auto"
      spans={SPANS}
      services={{ scheduler: "Scheduler", warehouse: "Warehouse", worker: "Worker", storage: "Storage", chat: "Team chat" }}
      style={{ "--su-trace-accent": "var(--chart-4)" } as CSSProperties}
    />
  );
}
