"use client";

import { useState } from "react";
import { AgentPolicy, type Policy, type PolicyCase } from "@/components/ui/some-uiux/agent-policy/agent-policy";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Try a case";

const POLICY: Policy = {
  fallback: "ask",
  tools: [
    { id: "t1", tool: "read_file", outcome: "allow" },
    { id: "t2", tool: "search_code", outcome: "allow" },
    { id: "t3", tool: "shell", args: "git status*", outcome: "allow" },
    { id: "t4", tool: "shell", args: "git push*", outcome: "ask" },
    { id: "t5", tool: "shell", args: "rm -rf*", outcome: "deny" },
    { id: "t6", tool: "forge.*", outcome: "allow" },
  ],
  files: [
    { id: "f1", pattern: "~/acme/storefront/**", outcome: "allow" },
    { id: "f2", pattern: "~/acme/**/.env*", outcome: "deny" },
  ],
  hosts: [
    { id: "h1", pattern: "*.acme.dev", outcome: "allow" },
    { id: "h2", pattern: "registry.npmjs.org", outcome: "allow" },
    { id: "h3", pattern: "*", outcome: "ask" },
  ],
  caps: { spendUsd: 5, steps: 200 },
};

const SAMPLES: { label: string; call: PolicyCase }[] = [
  { label: "git push", call: { tool: "shell", args: "git push origin main" } },
  { label: "Read .env", call: { tool: "read_file", args: "~/acme/storefront/.env.local" } },
  { label: "Call an API", call: { tool: "fetch", args: "GET https://api.acme.dev/v2/orders?status=open" } },
  { label: "Unknown host", call: { tool: "fetch", args: "GET https://status.example.org/feed" } },
  { label: "Open a PR", call: { tool: "forge.create_pull_request", args: "title=Fix checkout rounding" } },
  { label: "Send email", call: { tool: "send_email", args: "to=billing@acme.dev" } },
];

export default function Example() {
  const [policy, setPolicy] = useState(POLICY);
  const [call, setCall] = useState<PolicyCase>(SAMPLES[0]!.call);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 py-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sample calls">
        {SAMPLES.map((s) => (
          <Button key={s.label} variant="secondary" size="sm" onClick={() => setCall(s.call)}>
            {s.label}
          </Button>
        ))}
      </div>
      <AgentPolicy value={policy} onChange={setPolicy} testCase={call} onTestCaseChange={setCall} usage={{ steps: 12, spentUsd: 0.4 }} />
    </div>
  );
}
