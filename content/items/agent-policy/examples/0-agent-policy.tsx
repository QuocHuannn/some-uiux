"use client";

import { useState } from "react";
import { AgentPolicy, type Policy } from "@/components/ui/some-uiux/agent-policy/agent-policy";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Policy";

const REPO: Policy = {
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
const LOCKED: Policy = {
  fallback: "deny",
  tools: [
    { id: "t1", tool: "read_file", outcome: "allow" },
    { id: "t2", tool: "search_code", outcome: "allow" },
    { id: "t3", tool: "shell", outcome: "ask" },
  ],
  files: [{ id: "f1", pattern: "~/acme/storefront/docs/**", outcome: "allow" }],
  hosts: [],
  caps: { spendUsd: 1, steps: 40 },
};
const USAGE = { early: { steps: 12, spentUsd: 0.4 }, late: { steps: 199, spentUsd: 4.9 } };

export default function Example() {
  const [preset, setPreset] = useState("repo");
  const [policy, setPolicy] = useState<Policy>(REPO);
  const [run, setRun] = useState<keyof typeof USAGE>("early");
  return (
    <div className="mx-auto w-full max-w-3xl py-4">
      <AgentPolicy value={policy} onChange={setPolicy} usage={USAGE[run]} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Policy">
            <SegmentedControl
              size="sm"
              aria-label="Policy"
              value={preset}
              onValueChange={(v) => {
                setPreset(v);
                setPolicy(v === "repo" ? REPO : LOCKED);
              }}
              options={[
                { value: "repo", label: "Repo helper" },
                { value: "locked", label: "Locked down" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Run so far">
            <SegmentedControl
              size="sm"
              aria-label="Run so far"
              value={run}
              onValueChange={(v) => setRun(v as keyof typeof USAGE)}
              options={[
                { value: "early", label: "12 steps, $0.40" },
                { value: "late", label: "199 steps, $4.90" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
