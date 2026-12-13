"use client";

import { useRef } from "react";
import { AgentBuilder } from "@/components/ui/some-uiux/agent-builder/agent-builder";
import { DRAFT, LIVE, MODELS, SAMPLES, TOOLS, caption, simulate, sleep } from "./0-agent-builder";

export const title = "Publish fails, then retries";

export default function AgentBuilderPublishFails() {
  const attempts = useRef(0);
  return (
    <div>
      <AgentBuilder
        defaultConfig={DRAFT}
        published={LIVE}
        version={12}
        models={MODELS}
        tools={TOOLS}
        samplePrompts={SAMPLES}
        onTest={(message, config) => simulate(message, config)}
        onPublish={async (_config, signal) => {
          await sleep(900, signal);
          if (attempts.current++ === 0) throw new Error("The deploy API did not answer. Nothing was changed.");
        }}
      />
      <p className={`mt-3 ${caption}`}>The first Publish fails and says why. Try again goes through.</p>
    </div>
  );
}
