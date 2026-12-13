"use client";

import { SubagentList, type Subagent } from "@/components/ui/some-uiux/subagent-list/subagent-list";

export const title = "Finished, with long names";

const AGENTS: Subagent[] = [
  { id: "1", name: "Migrate every invoice template in the legacy billing service to the new renderer", model: "Model S", status: "done", elapsedMs: 252_000, progress: 1, tokens: 148_200, cost: 1.78, task: "Port the 31 templates and keep their snapshots green.", result: "31 templates ported. Two needed a manual date format; both are noted in the PR." },
  { id: "2", name: "Snapshot tests", model: "Model F", status: "done", elapsedMs: 64_000, progress: 1, tokens: 12_900, cost: 0.15 },
  { id: "3", name: "Accessibility pass", model: "Model F", status: "stopped", elapsedMs: 18_000, progress: 0.3, tokens: 4_100, cost: 0.05, result: "Stopped by you" },
  { id: "4", name: "Changelog entry", model: "Model F", status: "done", elapsedMs: 9_000, progress: 1, tokens: 1_800, cost: 0.02 },
];

export default function FinishedExample() {
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-4 py-4">
      <SubagentList title="Helpers for the renderer migration" agents={AGENTS} defaultOpen={["1"]} lead={{ name: "Release lead", model: "Model L", status: "done", note: "Merged into one pull request" }} />
      <SubagentList agents={[]} />
    </div>
  );
}
