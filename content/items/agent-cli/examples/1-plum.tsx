"use client";

import { useMemo } from "react";
import { AgentCli } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { pageCountScript } from "../data";

export const title = "Plum";

export default function PlumExample() {
  const steps = useMemo(() => pageCountScript({ agent: "Plum", model: "Atlas Max 5", mode: "auto edits" }), []);
  return (
    <AgentCli
      steps={steps}
      preset="plum"
      autoPlay="in-view"
      height={400}
      welcome={{
        version: "v2.4.0",
        user: "Sam",
        org: "Kestrel Labs",
        tips: ["Point at a file, or paste the error you see", "Type / for everything you can run here"],
        whatsNew: ["Plans can be edited before they run", "Long diffs fold their unchanged lines"],
      }}
      className="w-full"
    />
  );
}
