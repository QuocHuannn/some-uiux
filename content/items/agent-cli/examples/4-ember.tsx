"use client";

import { useMemo } from "react";
import { AgentCli } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { pageCountScript } from "../data";

export const title = "Ember";

export default function EmberExample() {
  const steps = useMemo(() => pageCountScript({ agent: "Ember", model: "Deepline 3", mode: "ask first" }), []);
  return <AgentCli steps={steps} preset="ember" autoPlay="in-view" height={400} welcome={{ provider: "Kestrel Cloud" }} className="w-full" />;
}
