"use client";

import { AgentLauncher } from "@/components/ui/some-uiux/agent-launcher/agent-launcher";
import { DitherField } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";

export const title = "Agent Launcher";

export default function AgentLauncherExample() {
  return <AgentLauncher controls="toolbar" background={<DitherField src="/demo/agents/foliage-blur.jpg" className="absolute inset-0" />} />;
}
