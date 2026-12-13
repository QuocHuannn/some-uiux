"use client";

import { useState } from "react";
import { ModelRouter, simulate, type ModelRoute, type RouterModel } from "@/components/ui/some-uiux/model-router/model-router";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Model Router";

const MODELS: RouterModel[] = [
  { id: "atlas-4", model: "Atlas 4", provider: "Arcwell" },
  { id: "atlas-4-mini", model: "Atlas 4 Mini", provider: "Arcwell" },
  { id: "lumen-large", model: "Lumen Large", provider: "Lumen" },
  { id: "vela-fast", model: "Vela Fast", provider: "Vela" },
  { id: "vela-pro", model: "Vela Pro", provider: "Vela" },
  { id: "corvid-2", model: "Corvid 2", provider: "Corvid" },
  { id: "north-8b", model: "North 8B (local)", provider: "Northstar", monogram: "Ns" },
];

const ALL = ["error", "timeout", "rate-limit"] as const;
const ROUTES: ModelRoute[] = [
  {
    id: "chat",
    name: "Chat",
    match: 'model = "chat-default"',
    strategy: "fallback",
    targets: [
      { modelId: "atlas-4", weight: 0, timeoutSec: 30 },
      { modelId: "lumen-large", weight: 0, timeoutSec: 30 },
      { modelId: "vela-fast", weight: 0, timeoutSec: 20 },
    ],
    fallbackOn: [...ALL],
    retries: 1,
    cache: { enabled: false, ttlSec: 3600 },
    traffic: [
      { modelId: "atlas-4", requests: 15_880 },
      { modelId: "lumen-large", requests: 2_140, fallbacks: 2_140 },
      { modelId: "vela-fast", requests: 380, fallbacks: 380 },
    ],
  },
  {
    id: "summaries",
    name: "Summaries",
    match: 'tag = "summarize"',
    strategy: "balance",
    targets: [
      { modelId: "atlas-4-mini", weight: 70, timeoutSec: 20 },
      { modelId: "vela-fast", weight: 30, timeoutSec: 20 },
    ],
    fallbackOn: [...ALL],
    retries: 2,
    cache: { enabled: true, ttlSec: 3600 },
    traffic: [
      { modelId: "atlas-4-mini", requests: 9_210 },
      { modelId: "vela-fast", requests: 3_870 },
    ],
  },
  {
    id: "review",
    name: "Code review",
    match: 'project = "code-review-bot"',
    strategy: "fallback",
    targets: [
      { modelId: "corvid-2", weight: 0, timeoutSec: 60 },
      { modelId: "atlas-4", weight: 0, timeoutSec: 60 },
    ],
    fallbackOn: ["error", "timeout"],
    retries: 0,
    cache: { enabled: false, ttlSec: 3600 },
    traffic: [
      { modelId: "corvid-2", requests: 4_410 },
      { modelId: "atlas-4", requests: 120, fallbacks: 120 },
    ],
  },
  {
    id: "default",
    name: "Everything else",
    match: "",
    catchAll: true,
    strategy: "fallback",
    targets: [
      { modelId: "atlas-4-mini", weight: 0, timeoutSec: 30 },
      { modelId: "north-8b", weight: 0, timeoutSec: 15 },
    ],
    fallbackOn: [...ALL],
    retries: 1,
    cache: { enabled: false, ttlSec: 3600 },
    traffic: [
      { modelId: "atlas-4-mini", requests: 6_020 },
      { modelId: "north-8b", requests: 85, fallbacks: 85 },
    ],
  },
];

const LATENCY: Record<string, number> = { "atlas-4": 840, "atlas-4-mini": 410, "lumen-large": 1120, "vela-fast": 380, "vela-pro": 960, "corvid-2": 1350, "north-8b": 220 };
type Scenario = "first" | "limited" | "down";
type Outcome = "ok" | "fail";
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function ModelRouterExample() {
  const [scenario, setScenario] = useState<Scenario>("limited");
  const [outcome, setOutcome] = useState<Outcome>("ok");
  return (
    <>
      <div className="mx-auto w-full max-w-[1040px] px-1 py-6 sm:px-0">
        <ModelRouter
          models={MODELS}
          defaultRoutes={ROUTES}
          onSave={async () => {
            await wait(700);
            if (outcome === "fail") throw new Error("The gateway refused the update. Nothing was changed.");
          }}
          onTest={async (route) => {
            await wait(300);
            const primary = route.strategy === "balance" ? [...route.targets].sort((a, b) => b.weight - a.weight)[0]?.modelId : route.targets[0]?.modelId;
            return simulate(route, (id) =>
              id === "__cache__"
                ? { outcome: scenario === "first" ? "ok" : "error", ms: 0 }
                : scenario === "down"
                  ? { outcome: "error", ms: 260 }
                  : scenario === "limited" && id === primary
                    ? { outcome: "rate-limit", ms: 120 }
                    : { outcome: "ok", ms: LATENCY[id] ?? 600 },
            );
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Test request">
            <SegmentedControl
              size="sm"
              aria-label="Test request"
              value={scenario}
              onValueChange={(v) => setScenario(v as Scenario)}
              options={[
                { value: "first", label: "All answer" },
                { value: "limited", label: "Primary rate limited" },
                { value: "down", label: "All down" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Save">
            <SegmentedControl
              size="sm"
              aria-label="Save"
              value={outcome}
              onValueChange={(v) => setOutcome(v as Outcome)}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
