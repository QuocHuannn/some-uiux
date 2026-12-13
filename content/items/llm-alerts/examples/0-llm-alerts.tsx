"use client";

import { useState } from "react";
import { LlmAlerts, type AlertRule } from "@/components/ui/some-uiux/llm-alerts/llm-alerts";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "LLM Alerts";

/** A fixed clock so the demo reads the same everywhere: December 12, 2026, 10:30 UTC. */
const NOW = Date.UTC(2026, 11, 12, 10, 30);
const at = (day: number, h: number, m = 0) => new Date(Date.UTC(2026, 11, day, h, m)).toISOString();
/** 24 hourly values ending at the current hour: a base level with a gentle wobble, then `tail` for the last hours. */
const series = (base: number, wobble: number, tail: number[] = [], bump?: [number, number]) => {
  const head = Array.from({ length: 24 - tail.length }, (_, i) => Math.round((base + wobble * Math.sin(i * 1.7) + wobble * 0.5 * Math.cos(i * 0.9)) * 100) / 100);
  if (bump) head[bump[0]] = bump[1];
  return [...head, ...tail];
};

const RULES: AlertRule[] = [
  {
    id: "errors",
    name: "Chat errors spiking",
    metric: "error-rate",
    comparator: "above",
    threshold: 5,
    windowMinutes: 10,
    minRequests: 50,
    filter: "route is /chat",
    severity: "critical",
    channels: [
      { kind: "email", target: "oncall@halden.example" },
      { kind: "chat", target: "#ai-ops" },
    ],
    state: "firing",
    series: series(1.1, 0.3, [3.2, 6.8, 7.4]),
    history: [
      { id: "e1", firedAt: at(12, 9, 52), resolvedAt: null, peak: 7.9 },
      { id: "e0", firedAt: at(10, 14, 3), resolvedAt: at(10, 14, 21), peak: 6.1 },
    ],
  },
  {
    id: "latency",
    name: "Slow answers",
    metric: "latency-p95",
    comparator: "above",
    threshold: 6,
    windowMinutes: 15,
    minRequests: 20,
    severity: "warning",
    channels: [{ kind: "webhook", target: "https://hooks.halden.example/pager" }],
    state: "ok",
    series: series(4, 0.6, [], [4, 6.9]),
    history: [{ id: "l1", firedAt: at(11, 14, 10), resolvedAt: at(11, 14, 38), peak: 6.9 }],
  },
  {
    id: "spend",
    name: "Spend per hour",
    metric: "cost-hour",
    comparator: "above",
    threshold: 80,
    windowMinutes: 60,
    severity: "warning",
    channels: [
      { kind: "email", target: "finance@halden.example" },
      { kind: "chat", target: "#spend" },
    ],
    state: "muted",
    mutedUntil: at(12, 12, 0),
    series: series(52, 7, [84, 91, 96]),
    history: [{ id: "s1", firedAt: at(12, 8, 5), resolvedAt: null, peak: 96 }],
  },
  {
    id: "evals",
    name: "Support eval score drop",
    metric: "eval-score",
    comparator: "below",
    threshold: 85,
    windowMinutes: 360,
    severity: "critical",
    filter: "agent is Support agent",
    channels: [{ kind: "chat", target: "#support-quality" }],
    state: "ok",
    series: series(90, 1.6),
    history: [],
  },
  {
    id: "throttled",
    name: "Throttling climbing",
    metric: "throttled",
    comparator: "above",
    threshold: 200,
    windowMinutes: 60,
    minRequests: 0,
    severity: "info",
    channels: [{ kind: "chat", target: "#ai-ops" }],
    state: "ok",
    series: series(70, 40),
    history: [{ id: "t1", firedAt: at(8, 16, 0), resolvedAt: at(8, 17, 45), peak: 312 }],
  },
];

type Data = "alerts" | "empty";
type Outcome = "ok" | "fail";
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function LlmAlertsExample() {
  const [data, setData] = useState<Data>("alerts");
  const [outcome, setOutcome] = useState<Outcome>("ok");
  const settle = async () => {
    await wait(500);
    if (outcome === "fail") throw new Error("The alerting service did not answer. Nothing changed.");
  };
  return (
    <>
      <div className="mx-auto w-full max-w-[980px] px-1 py-6 sm:px-0">
        <LlmAlerts key={data} defaultRules={data === "alerts" ? RULES : []} now={NOW} onMute={settle} onUnmute={settle} onResolve={settle} onSaveRule={settle} onDeleteRule={settle} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              size="sm"
              aria-label="Data"
              value={data}
              onValueChange={(v) => setData(v as Data)}
              options={[
                { value: "alerts", label: "Alerts" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Actions">
            <SegmentedControl
              size="sm"
              aria-label="Actions"
              value={outcome}
              onValueChange={(v) => setOutcome(v as Outcome)}
              options={[
                { value: "ok", label: "Succeed" },
                { value: "fail", label: "Fail" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
