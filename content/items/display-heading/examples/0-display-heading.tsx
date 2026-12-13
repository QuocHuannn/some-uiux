"use client";

import { useState } from "react";
import { DisplayIntro } from "@/components/ui/some-uiux/blocks/marketing/display-heading";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Display Heading";
export const flush = true;

type Accent = "marker" | "word" | "stop" | "none";
type Size = "md" | "lg" | "xl";

export default function DisplayHeadingExample() {
  const [accent, setAccent] = useState<Accent>("marker");
  const [size, setSize] = useState<Size>("lg");
  return (
    <>
      <div className="bg-background p-6 text-foreground sm:p-12">
        <DisplayIntro
          accent={accent}
          highlight="the group chat"
          size={size}
          lead="Lantern Rota keeps the shift rota where the shifts are. Swaps, gaps and hours, in one place."
          actions={
            <>
              <Button size="lg">Plan a week</Button>
              <Button size="lg" variant="ghost">
                See a rota
              </Button>
            </>
          }
        >
          Shift rotas without the group chat.
        </DisplayIntro>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Accent">
            <SegmentedControl
              aria-label="Accent"
              size="sm"
              value={accent}
              onValueChange={(v) => setAccent(v as Accent)}
              options={[
                { value: "marker", label: "Marker" },
                { value: "word", label: "Word" },
                { value: "stop", label: "Stop" },
                { value: "none", label: "None" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as Size)}
              options={[
                { value: "md", label: "72" },
                { value: "lg", label: "88" },
                { value: "xl", label: "96" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
