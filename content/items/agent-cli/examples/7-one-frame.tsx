"use client";

import { useMemo } from "react";
import { AgentCli, endOf } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { pageCountScript } from "../data";

export const title = "One frame";

export default function OneFrameExample() {
  // Without a scripted answer to the last prompt, the frame at the end is the session waiting on you.
  const steps = useMemo(() => pageCountScript({ agent: "Mono", model: "Nova 5", lastPrompt: "you" }), []);
  return <AgentCli steps={steps} preset="mono" time={endOf(steps)} controls={false} height={420} className="w-full" />;
}
