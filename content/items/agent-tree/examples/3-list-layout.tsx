"use client";

import { useState } from "react";
import { AgentTree } from "@/components/ui/some-uiux/agent-tree/agent-tree";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { NOW, staticTree } from "../data";

export const title = "List layout";

const nodes = [staticTree()];

export default function ListLayoutExample() {
  const [density, setDensity] = useState<"compact" | "roomy">("roomy");
  return (
    <>
      <AgentTree title="Pricing page" nodes={nodes} now={NOW} layout="list" density={density} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Density">
            <SegmentedControl
              aria-label="Density"
              size="sm"
              value={density}
              onValueChange={(v) => setDensity(v as "compact" | "roomy")}
              options={[
                { value: "compact", label: "Compact" },
                { value: "roomy", label: "Roomy" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
