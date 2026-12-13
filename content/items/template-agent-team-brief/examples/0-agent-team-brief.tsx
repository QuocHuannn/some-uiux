"use client";

import { TemplateAgentTeamBrief } from "@/components/ui/some-uiux/template-agent-team-brief/template-agent-team-brief";

export const title = "Agent Team Brief";
export const flush = true;

export default function AgentTeamBriefExample() {
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))] overflow-y-auto overflow-x-hidden">
      <TemplateAgentTeamBrief embedded />
    </div>
  );
}
