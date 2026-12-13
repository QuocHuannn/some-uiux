"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SpringPlayground, DEFAULT_SPRING, type SpringConfig } from "@/components/ui/some-uiux/spring-playground/spring-playground";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Spring Playground";

export default function SpringPlaygroundExample() {
  const [spring, setSpring] = useState<SpringConfig>(DEFAULT_SPRING);
  const [compare, setCompare] = useState(true);
  const [graph, setGraph] = useState(true);

  return (
    <>
      <div className="mx-auto w-full max-w-[880px] py-2">
        <SpringPlayground title="Panel open" value={spring} onValueChange={setSpring} compare={compare} graph={graph} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Ease-out row">
            <SegmentedControl
              aria-label="Ease-out row"
              size="sm"
              value={compare ? "on" : "off"}
              onValueChange={(v) => setCompare(v === "on")}
              options={[
                { value: "on", label: "Show" },
                { value: "off", label: "Hide" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Graph">
            <SegmentedControl
              aria-label="Graph"
              size="sm"
              value={graph ? "on" : "off"}
              onValueChange={(v) => setGraph(v === "on")}
              options={[
                { value: "on", label: "Show" },
                { value: "off", label: "Hide" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
