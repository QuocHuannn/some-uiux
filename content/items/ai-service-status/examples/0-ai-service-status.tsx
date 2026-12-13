"use client";

import { useMemo, useState } from "react";
import { AiServiceStatus, daysFromIncidents, type Latency, type StatusIncident, type StatusService } from "@/components/ui/some-uiux/ai-service-status/ai-service-status";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "AI Service Status";

export const NOW = "2026-11-09T09:41:00Z";
const END = "2026-11-09T00:00:00Z";

const LATENCY: Record<string, Latency> = {
  "model-a": { p50: [435, 431, 445, 453, 406, 373, 384, 378, 379, 429, 456, 435, 434, 427, 377, 360, 390, 397, 408, 453, 459, 421, 410, 400], p95: [1167, 1157, 1190, 1210, 1098, 1018, 1046, 1031, 1033, 1153, 1217, 1168, 1164, 1147, 1029, 987, 1058, 1076, 1101, 1210, 1226, 1133, 1107, 1082], target: 1500 },
  "model-b": { p50: [550, 563, 556, 490, 465, 490, 487, 502, 566, 579, 543, 539, 520, 462, 462, 509, 517, 536, 585, 570, 515, 507, 492, 455], p95: [1477, 1507, 1490, 1333, 1272, 1332, 1325, 1362, 1515, 1546, 1459, 1449, 1403, 1264, 1266, 1378, 1398, 1443, 1560, 1523, 1392, 1372, 1337, 1248], target: 1800 },
  "tool-gateway": { p50: [197, 198, 170, 149, 163, 168, 170, 199, 213, 194, 184, 181, 155, 147, 173, 184, 187, 208, 209, 179, 168, 168, 151, 158], p95: [526, 530, 461, 412, 444, 458, 463, 531, 566, 519, 497, 488, 426, 408, 469, 495, 502, 554, 555, 484, 458, 457, 417, 433], target: 600 },
  "vector-store": { p50: [95, 78, 72, 83, 87, 90, 105, 107, 93, 89, 86, 73, 75, 92, 96, 97, 107, 101, 83, 81, 81, 75, 84, 102], p95: [254, 214, 200, 227, 235, 243, 280, 284, 250, 240, 232, 202, 207, 247, 257, 261, 284, 269, 227, 220, 222, 207, 228, 271], target: 300 },
  "agent-runs": { p50: [2100, 2100, 2400, 2400, 2500, 2700, 2700, 2400, 2300, 2200, 2100, 2200, 2500, 2600, 2600, 2700, 2500, 2200, 2200, 2200, 2200, 2400, 2700, 2600], p95: [5700, 5800, 6400, 6500, 6700, 7300, 7100, 6400, 6300, 6100, 5700, 6100, 6800, 6900, 6900, 7200, 6700, 5900, 6000, 6100, 5900, 6500, 7200, 7000], target: 9000 },
};

const SERVICES: { id: string; name: string; description: string }[] = [
  { id: "model-a", name: "model-a", description: "Chat and tool calls" },
  { id: "model-b", name: "model-b", description: "Fallback model" },
  { id: "tool-gateway", name: "Tool gateway", description: "Calls to your tools" },
  { id: "vector-store", name: "Vector store", description: "Memory and search" },
  { id: "agent-runs", name: "Agent runs", description: "Start to finish" },
];

export const PAST: StatusIncident[] = [
  {
    id: "inc-failover",
    title: "model-a rate limited; traffic failed over to model-b",
    severity: "minor",
    startedAt: "2026-11-02T14:05:00Z",
    durationMinutes: 23,
    services: ["model-a", "model-b"],
    updates: [
      { kind: "resolved", at: "2026-11-02T14:28:00Z", text: "model-a serves all traffic again. Replies on model-b were slower by about a second while it lasted." },
      { kind: "monitoring", at: "2026-11-02T14:20:00Z", text: "The quota was raised. We are watching error rates before moving traffic back." },
      { kind: "identified", at: "2026-11-02T14:11:00Z", text: "A burst of agent runs hit the provider quota. Traffic is failing over to model-b." },
      { kind: "investigating", at: "2026-11-02T14:05:00Z", text: "Requests to model-a are being rate limited. We are looking into why." },
    ],
  },
  {
    id: "inc-gateway",
    title: "Tool gateway timeouts",
    severity: "minor",
    startedAt: "2026-10-22T08:30:00Z",
    durationMinutes: 22,
    services: ["tool-gateway", "agent-runs"],
    updates: [
      { kind: "resolved", at: "2026-10-22T08:52:00Z", text: "A stuck worker was replaced. Tool calls are back to normal." },
      { kind: "investigating", at: "2026-10-22T08:30:00Z", text: "Some tool calls are timing out." },
    ],
  },
  {
    id: "inc-vector",
    title: "Vector store searches failing",
    severity: "major",
    startedAt: "2026-10-09T16:10:00Z",
    durationMinutes: 95,
    services: ["vector-store", "agent-runs"],
    updates: [
      { kind: "resolved", at: "2026-10-09T17:45:00Z", text: "Searches succeed. Agent runs that needed memory were retried." },
      { kind: "identified", at: "2026-10-09T16:40:00Z", text: "An index rebuild ran out of disk. We are freeing space." },
      { kind: "investigating", at: "2026-10-09T16:10:00Z", text: "Searches against the vector store return errors." },
    ],
  },
  {
    id: "inc-queue",
    title: "Agent runs stuck in the queue",
    severity: "minor",
    startedAt: "2026-09-24T11:00:00Z",
    durationMinutes: 46,
    services: ["agent-runs"],
    updates: [
      { kind: "resolved", at: "2026-09-24T11:46:00Z", text: "The queue drained after we added workers." },
      { kind: "investigating", at: "2026-09-24T11:00:00Z", text: "New runs wait longer than usual to start." },
    ],
  },
  {
    id: "inc-deploy",
    title: "model-b elevated errors after a deploy",
    severity: "minor",
    startedAt: "2026-08-30T20:15:00Z",
    durationMinutes: 31,
    services: ["model-b"],
    updates: [
      { kind: "resolved", at: "2026-08-30T20:46:00Z", text: "The change was rolled back." },
      { kind: "identified", at: "2026-08-30T20:15:00Z", text: "A config change raised errors on model-b." },
    ],
  },
];

export const OPEN: StatusIncident = {
  id: "inc-open",
  title: "model-a rate limited; traffic is failing over to model-b",
  severity: "minor",
  startedAt: "2026-11-09T09:02:00Z",
  services: ["model-a", "model-b"],
  updates: [
    { kind: "identified", at: "2026-11-09T09:09:00Z", text: "Traffic is failing over to model-b. Replies are slower while it lasts." },
    { kind: "investigating", at: "2026-11-09T09:02:00Z", text: "Requests to model-a are being rate limited." },
  ],
};

/** During an incident model-a slows down a lot over the last hours. */
function slow(l: Latency): Latency {
  const bump = (v: number[], f: number, spike: number[]) => v.map((x, i) => (i < v.length - 3 ? Math.round(x * f) : spike[i - (v.length - 3)]));
  return { ...l, p50: bump(l.p50, 2.2, [1050, 2050, 2000]), p95: bump(l.p95, 2.2, [2780, 4800, 4650]) };
}

export function makeServices(incidents: StatusIncident[]): StatusService[] {
  const hot = incidents.some((i) => i.id === OPEN.id);
  return SERVICES.map((s) => ({
    ...s,
    days: daysFromIncidents(END, 90, incidents, s.id, NOW),
    latency: hot && s.id === "model-a" ? slow(LATENCY[s.id]) : LATENCY[s.id],
    secondary: s.id === "model-a" ? { label: "Tokens per second", value: hot ? "31" : "84" } : s.id === "model-b" ? { label: "Tokens per second", value: "61" } : s.id === "tool-gateway" ? { label: "Rate limited", value: "0.4%" } : undefined,
  }));
}

export const caption = "text-[13px] leading-[19.5px] text-muted-foreground";

export default function AiServiceStatusExample() {
  const [hot, setHot] = useState(false);
  const incidents = useMemo(() => (hot ? [OPEN, ...PAST] : PAST), [hot]);
  const services = useMemo(() => makeServices(incidents), [incidents]);
  return (
    <AiServiceStatus
      title="Northwind AI"
      services={services}
      incidents={incidents}
      now={NOW}
      action={
        <Button variant="secondary" size="sm" onClick={() => setHot((v) => !v)}>
          {hot ? "Resolve incident" : "Simulate incident"}
        </Button>
      }
    />
  );
}
