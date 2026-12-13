"use client";

import { TemplateAgentOps, type TemplateAgentOpsProps } from "../template-agent-ops/template-agent-ops";

export type DashboardAgentOpsProps = TemplateAgentOpsProps;

/** The Agent Ops template under its original name, kept so existing installs keep working: RunOverview, RunTrace and RunBudgetBoard on one run. */
export function DashboardAgentOps(props: DashboardAgentOpsProps) {
  return <TemplateAgentOps {...props} />;
}

export default DashboardAgentOps;
