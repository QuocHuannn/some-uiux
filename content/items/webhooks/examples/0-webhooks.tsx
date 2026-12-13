"use client";

import { useRef, useState } from "react";
import { Webhooks, type DeliveryDetail, type WebhookDelivery, type WebhookEndpoint } from "@/components/ui/some-uiux/webhooks/webhooks";

export const title = "Webhooks";

export const AS_OF = "2026-11-12T03:00:00Z";
const ASOF_MS = Date.parse(AS_OF);

export const EVENT_TYPES = ["run.completed", "run.failed", "approval.requested", "tool_call.failed", "eval.regressed"];

export const ENDPOINTS: WebhookEndpoint[] = [
  { id: "ep_runs", name: "Run events", url: "https://hooks.northwind.example/agents/runs", events: ["run.completed", "run.failed"], description: "Tells the support dashboard when an agent run ends.", createdBy: "Mai Tran", createdAt: "2026-09-14", apiVersion: "2026-10-01", secretHint: "9f3a", secret: "whsec_k3Qx7m2VbT5nLw0pRz8uYd4Jc9f3a" },
  { id: "ep_approvals", name: "Approvals to chat", url: "https://chat-bridge.northwind.example/approvals", events: ["approval.requested", "run.failed", "tool_call.failed"], description: "Posts approval requests to the team chat.", createdBy: "Jon Okafor", createdAt: "2026-10-02", apiVersion: "2026-10-01", secretHint: "c71e", secret: "whsec_Hq8Lm2VxT5nBw0pRz7uYd4Jcc71e" },
  { id: "ep_evals", name: "Eval alerts", url: "https://ops.northwind.example/hooks/eval-alerts", events: ["eval.regressed", "tool_call.failed", "approval.requested", "run.failed"], description: "Pages the on-call when a nightly eval drops below its floor.", createdBy: "Mai Tran", createdAt: "2026-10-21", apiVersion: "2026-10-01", secretHint: "4b0d" },
  { id: "ep_audit", name: "Audit log sink", url: "https://audit.northwind.example/ingest", events: ["run.completed", "approval.requested", "tool_call.failed", "eval.regressed", "run.failed"], description: "Copies every event into the audit log.", paused: true, createdBy: "Lena Kovacs", createdAt: "2026-08-30", apiVersion: "2026-07-15", secretHint: "e2a8" },
];

// Per endpoint, 48 half hour buckets from 24 hours before AS_OF: [delivered, failed].
const BUCKETS: Record<string, [number, number][]> = {
  ep_runs: [[0,0],[1,0],[2,0],[1,0],[3,0],[1,0],[2,0],[2,0],[0,0],[2,0],[1,0],[3,0],[5,0],[1,0],[0,0],[2,0],[1,0],[1,0],[0,0],[4,0],[1,0],[3,0],[3,0],[1,0],[2,0],[2,0],[0,0],[0,0],[1,0],[3,0],[2,0],[0,0],[2,0],[1,0],[1,0],[1,0],[2,0],[1,0],[1,0],[0,0],[2,0],[2,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0]],
  ep_approvals: [[0,0],[0,0],[1,0],[2,0],[2,0],[0,0],[0,0],[2,0],[1,0],[0,0],[0,0],[0,0],[1,0],[1,0],[0,0],[1,0],[2,0],[0,0],[1,1],[0,0],[0,0],[1,0],[0,0],[0,0],[3,0],[2,0],[0,0],[2,0],[1,0],[2,0],[0,0],[1,0],[1,0],[1,0],[0,0],[0,0],[2,0],[0,0],[2,0],[0,0],[1,0],[0,0],[0,0],[1,0],[1,0],[0,0],[0,0],[2,0]],
  ep_evals: [[0,0],[1,1],[0,0],[1,0],[0,0],[1,0],[0,0],[2,0],[1,0],[2,0],[1,0],[0,1],[1,0],[0,1],[0,0],[2,0],[1,0],[0,0],[0,0],[2,0],[0,0],[0,1],[3,0],[0,0],[1,0],[0,0],[2,1],[1,0],[0,2],[3,0],[1,0],[1,0],[1,0],[0,1],[1,1],[1,0],[0,0],[0,1],[0,1],[0,1],[1,0],[0,0],[1,0],[0,0],[0,0],[0,0],[1,1],[0,0]],
  ep_audit: [[0,0],[0,0],[2,1],[0,0],[0,0],[1,0],[0,0],[0,1],[0,0],[0,0],[1,0],[2,0],[0,0],[2,0],[1,1],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0],[1,0],[1,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[1,0],[1,0],[0,0],[0,0],[0,1],[1,0],[0,0],[1,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0]],
};

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeDeliveries(): WebhookDelivery[] {
  const out: WebhookDelivery[] = [];
  const start = ASOF_MS - 86_400_000;
  const bucket = 86_400_000 / 48;
  Object.entries(BUCKETS).forEach(([endpointId, list], ei) => {
    const r = rng(11 + ei);
    const events = ENDPOINTS.find((e) => e.id === endpointId)!.events;
    let n = 0;
    list.forEach(([ok, failed], i) => {
      const total = ok + failed;
      for (let j = 0; j < total; j++) {
        const bad = j < failed;
        const at = start + i * bucket + ((j + 0.5) / total) * bucket;
        out.push({
          id: `dlv_${endpointId.slice(3)}_${++n}`,
          endpointId,
          event: events[Math.floor(r() * events.length)],
          statusCode: bad ? ([503, 500, 502, null, 429][Math.floor(r() * 5)] as number | null) : 200,
          durationMs: bad ? 1400 + Math.floor(r() * 900) : 60 + Math.floor(r() * 240),
          at: new Date(at).toISOString(),
          attempt: bad && r() > 0.5 ? 3 : undefined,
        });
      }
    });
  });
  // The eval endpoint's newest rows are fixed, so the controlled example reads the same on every render.
  const newest: [string, number | null, number, number?][] = [
    ["tool_call.failed", 200, 156],
    ["tool_call.failed", 503, 2300, 3],
    ["tool_call.failed", 200, 104],
    ["eval.regressed", 200, 206],
    ["approval.requested", 503, 1800],
    ["tool_call.failed", 500, 1500, 3],
    ["tool_call.failed", 500, 1500],
    ["tool_call.failed", 200, 161],
  ];
  out
    .filter((d) => d.endpointId === "ep_evals")
    .sort((a, b) => Date.parse(String(b.at)) - Date.parse(String(a.at)))
    .slice(0, newest.length)
    .forEach((d, i) => {
      const [event, statusCode, durationMs, attempt] = newest[i];
      Object.assign(d, { event, statusCode, durationMs, attempt });
    });
  return out;
}

export const DELIVERIES = makeDeliveries();

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newSecret = () => `whsec_${Array.from({ length: 32 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("")}`;

export async function loadDetail(id: string, signal: AbortSignal): Promise<DeliveryDetail> {
  await sleep(550, signal);
  const d = DELIVERIES.find((x) => x.id === id);
  const bad = !!d && d.statusCode !== 200;
  const type = d?.event ?? "run.completed";
  return {
    request: {
      payload: {
        id,
        type,
        created: Math.floor(Date.parse(String(d?.at ?? AS_OF)) / 1000),
        api_version: "2026-10-01",
        data: { run_id: `run_${id.slice(4)}`, agent: "support-triage", status: type === "run.failed" ? "failed" : "completed", duration_s: 41, tokens: { input: 18240, output: 1312 }, tools: ["lookup", "search"] },
      },
      headers: { "content-type": "application/json", "user-agent": "northwind-webhooks/1.0", "x-northwind-event": type, "x-northwind-delivery": id, "x-northwind-signature": "t=1794189418,v1=5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd" },
    },
    response: { statusCode: d?.statusCode ?? null, durationMs: d?.durationMs ?? 0, body: bad ? '{"error":"upstream unavailable"}' : '{"received":true}' },
  };
}

export const caption = "text-[13px] leading-[19.5px] text-muted-foreground";

export default function WebhooksExample() {
  const [endpoints, setEndpoints] = useState(ENDPOINTS);
  const [selected, setSelected] = useState<string | null>("ep_runs");
  const tries = useRef(0);
  return (
    <div>
      <Webhooks
        title="Webhooks console"
        endpoints={endpoints}
        deliveries={DELIVERIES}
        eventTypes={EVENT_TYPES}
        selected={selected}
        onSelect={setSelected}
        asOf={AS_OF}
        loadDelivery={loadDetail}
        onRetry={async (_d, signal) => {
          await sleep(900, signal);
          if (tries.current++ % 2 === 0) throw new Error("Still 503");
          return 200;
        }}
        onRotateSecret={async (_e, signal) => {
          await sleep(700, signal);
          return newSecret();
        }}
        onAdd={async (input, signal) => {
          await sleep(800, signal);
          const secret = newSecret();
          const id = `ep_new${endpoints.length}`;
          setEndpoints((all) => [...all, { id, name: new URL(input.url).hostname, url: input.url, events: input.events, description: input.description || undefined, createdBy: "You", createdAt: "2026-11-12", apiVersion: "2026-10-01", secretHint: secret.slice(-4) }]);
          return { id, secret };
        }}
      />
      <p className={`mt-3 ${caption}`}>Pick an endpoint, then a delivery. Retry a failure (the first retry fails, the next goes through). Try Add endpoint and Rotate.</p>
    </div>
  );
}
