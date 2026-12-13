"use client";

import { useState } from "react";
import { AgentBuild } from "@/components/ui/some-uiux/agent-build/agent-build";
import { HeroCentered } from "@/components/ui/some-uiux/blocks/marketing/hero";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "A hero";

export default function AgentBuildHeroExample() {
  const [run, setRun] = useState(0);
  return (
    <div>
      <AgentBuild
        replay={run}
        target={
          <HeroCentered
            spacing="tight"
            eyebrow={{ badge: "Beta", label: "New: run replays" }}
            title="Ship the screen, not the scaffolding"
            lead="Describe the section. Three agents draw it, type it and line it up, and what lands is the real thing."
            primary={{ label: "Start building" }}
            secondary={{ label: "Read the docs" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/demo/agents/launch-cover.webp" alt="A launch board with cards pinned in rows" width={640} height={360} className="mx-auto mt-10 aspect-video w-full max-w-[560px] rounded-2xl object-cover" />
          </HeroCentered>
        }
      />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Build again
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
