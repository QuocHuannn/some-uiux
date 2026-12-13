import { AgentPolicy, type Policy } from "@/components/ui/some-uiux/agent-policy/agent-policy";

export const title = "Read-only summary";

const POLICY: Policy = {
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

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-xl py-4">
      <AgentPolicy value={POLICY} title="What release-bot may do" showTester={false} />
    </div>
  );
}
