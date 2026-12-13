"use client";

import { useMemo } from "react";
import { AgentCli } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { brokenBuildScript } from "../data";

export const title = "Mono";

export default function MonoExample() {
  const steps = useMemo(() => brokenBuildScript({ agent: "Mono", model: "Nova 5" }), []);
  return (
    <AgentCli
      steps={steps}
      preset="mono"
      autoPlay="in-view"
      height={400}
      welcome={{ version: "v2.4.0", permissions: "workspace write", headline: "Sessions now resume where you left them.", subhead: "Run /resume to pick one from this folder." }}
      className="w-full"
    />
  );
}
