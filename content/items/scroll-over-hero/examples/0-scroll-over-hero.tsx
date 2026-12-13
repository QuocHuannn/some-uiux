"use client";

import { useState } from "react";
import { ScaledScreen, ScrollOverHero } from "@/components/ui/some-uiux/blocks/marketing/scroll-over-hero";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { AgentTeamPage } from "../agent-team-page";

export const title = "Scroll-over Hero";
export const flush = true;

export default function Example() {
  const [len, setLen] = useState(1);
  return (
    <>
      <div className="h-[640px] overflow-y-auto overscroll-contain bg-background">
        <ScrollOverHero
          eyebrow="Agent ops"
          title="Every run, in one calm place"
          description="Watch agents plan, ask and finish, with the budget and the time left always in view."
          actions={[{ label: "Start free", href: "#start" }, { label: "See a run", href: "#run" }]}
          windowTitle={["Relaybox", "Agent team"]}
          scrollLength={len}
          media={
            <ScaledScreen width={1280} height={800}>
              <AgentTeamPage />
            </ScaledScreen>
          }
        />
        <div className="h-24" />
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview</p>
        <PanelControls>
          <PanelRow label="Scroll length">
            <div className="-my-px flex items-center gap-2.5">
              <div className="w-32 sm:w-40">
                <Slider size="sm" aria-label="Scroll length" value={len} onValueChange={setLen} min={0.5} max={2.5} step={0.5} />
              </div>
              <span className="w-10 font-mono text-[12px] tabular-nums text-muted-foreground">{len}</span>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
