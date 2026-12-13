"use client";

import { AgentBuilder, type AgentConfig } from "@/components/ui/some-uiux/agent-builder/agent-builder";
import { MODELS, SAMPLES, TOOLS, simulate, sleep, upload } from "./0-agent-builder";

export const title = "A new agent";

const EMPTY: AgentConfig = { name: "", model: "", instructions: "", tools: [], files: [] };

export default function AgentBuilderNew() {
  return (
    <AgentBuilder
      defaultConfig={EMPTY}
      published={EMPTY}
      version={1}
      models={MODELS}
      tools={TOOLS}
      limits={{ instructions: 4000 }}
      accept=".pdf,.md,.txt"
      samplePrompts={SAMPLES}
      onUpload={upload}
      onTest={(message, config) => simulate(message, config)}
      onPublish={(_config, signal) => sleep(900, signal)}
    />
  );
}
