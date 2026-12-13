export const title = "With an agent run";

export default function WithAnAgentRun() {
  return (
    <p className="max-w-prose text-[14px] leading-relaxed text-muted-foreground">
      The approvals of an adapter stream (Claude Agent SDK, AI SDK, OpenAI Agents) become inbox items with <code className="font-mono text-[13px]">inboxFromApprovals</code>, and a new request that arrives in the stream is a new row.{" "}
      <code className="font-mono text-[13px]">decisionOf</code> turns the answer back into the run&apos;s decision.
    </p>
  );
}
