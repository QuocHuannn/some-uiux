"use client";

import { useState } from "react";
import { RateLimitRules, type RateLimitRule, type ThrottledRequest } from "@/components/ui/some-uiux/rate-limit-rules/rate-limit-rules";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Rate Limit Rules";

/** A fixed clock so the demo reads the same everywhere: December 12, 2026, 10:30 UTC. */
const NOW = Date.UTC(2026, 11, 12, 10, 30);

const RULES: RateLimitRule[] = [
  { id: "trial", name: "Trial customers", scope: "property", property: "plan", quota: 200_000, unit: "tokens", windowSeconds: 86_400, enabled: true, usage: { subject: "plan=trial", used: 171_400 } },
  { id: "burst", name: "Per user burst", scope: "user", quota: 60, unit: "requests", windowSeconds: 60, enabled: true, usage: { subject: "user_8f21c", used: 58 } },
  { id: "spend", name: "Per user daily spend", scope: "user", quota: 5, unit: "cost", windowSeconds: 86_400, enabled: true, usage: { subject: "user_03ab9", used: 3.12 } },
  { id: "batch", name: "Batch keys", scope: "key", quota: 1_000, unit: "requests", windowSeconds: 600, enabled: false, usage: { subject: "nightly-evals", used: 412 } },
  { id: "ceiling", name: "Workspace ceiling", scope: "global", quota: 3_000, unit: "requests", windowSeconds: 60, enabled: true, usage: { subject: "everyone", used: 1_240 } },
];

// Deterministic demo log: a seeded generator at module level, so the server and the browser build the same rows.
let seed = 7;
const rand = () => ((seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647);
const SUBJECTS: Record<string, string[]> = {
  trial: ["plan=trial"],
  burst: ["user_8f21c", "user_8f21c", "user_51d0e", "user_c7a42"],
  spend: ["user_03ab9", "user_e19f4"],
  ceiling: ["everyone"],
};
const MODELS = ["Atlas 4", "Atlas 4 Mini", "Lumen Large", "Vela Fast"];
// Busy hours (UTC) get more refusals: the afternoon peak yesterday and this morning's batch.
const WEIGHT = (h: number) => (h >= 14 && h <= 17 ? 5 : h >= 8 && h <= 10 ? 4 : h >= 0 && h <= 5 ? 0.4 : 1.2);
const THROTTLED: ThrottledRequest[] = [];
for (let i = 0; i < 24; i++) {
  const start = NOW - (24 - i) * 3_600_000;
  const n = Math.round(WEIGHT(new Date(start).getUTCHours()) * (1 + rand() * 2));
  for (let j = 0; j < n; j++) {
    const ruleId = rand() < 0.55 ? "burst" : rand() < 0.5 ? "trial" : rand() < 0.75 ? "spend" : "ceiling";
    const subjects = SUBJECTS[ruleId]!;
    THROTTLED.push({
      id: `t${i}-${j}`,
      at: new Date(start + Math.floor(rand() * 3_600_000)).toISOString(),
      ruleId,
      subject: subjects[Math.floor(rand() * subjects.length)]!,
      model: MODELS[Math.floor(rand() * MODELS.length)]!,
      retryAfter: ruleId === "burst" || ruleId === "ceiling" ? 1 + Math.floor(rand() * 40) : 60 * (5 + Math.floor(rand() * 600)),
    });
  }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
type Data = "rules" | "empty";

export default function RateLimitRulesExample() {
  const [data, setData] = useState<Data>("rules");
  return (
    <>
      <div className="mx-auto w-full max-w-[860px] px-1 py-6 sm:px-0">
        <RateLimitRules
          key={data}
          defaultRules={data === "rules" ? RULES : []}
          throttled={data === "rules" ? THROTTLED : []}
          now={NOW}
          onSaveRule={() => wait(500)}
          onToggleRule={() => wait(200)}
          onDeleteRule={() => wait(400)}
        />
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
                { value: "rules", label: "Rules" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
