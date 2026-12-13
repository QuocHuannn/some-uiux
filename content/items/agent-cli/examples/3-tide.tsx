"use client";

import { useMemo } from "react";
import { AgentCli } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { brokenBuildScript } from "../data";

export const title = "Tide";

export default function TideExample() {
  const steps = useMemo(() => brokenBuildScript({ agent: "Tide", model: "Lumen 2 Pro", mode: "build" }), []);
  return (
    <AgentCli
      steps={steps}
      preset="tide"
      autoPlay="in-view"
      height={400}
      welcome={{
        version: "v2.4.0",
        branch: "main",
        commands: [
          { name: "/new", description: "start a fresh session", keys: "ctrl+n" },
          { name: "/sessions", description: "open an earlier one", keys: "ctrl+o" },
          { name: "/models", description: "switch the model", keys: "ctrl+m" },
        ],
      }}
      className="w-full"
    />
  );
}
