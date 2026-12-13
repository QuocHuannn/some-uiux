"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { AgentActivityGlobe } from "@/components/ui/some-uiux/agent-globe/agent-globe";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Agent Activity Globe";

export default function AgentGlobeExample() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <AgentActivityGlobe paused={paused} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={paused} onPressedChange={setPaused}>
              Pause the globe
            </Toggle>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
