"use client";

import { useState } from "react";
import { IntegrationsSection } from "@/components/ui/some-uiux/integrations-section/integrations-section";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { CONNECTORS } from "./_data";

export const title = "Hub";
export const flush = true;

const Mark = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.5 21.5 12 12 21.5 2.5 12z" />
  </svg>
);

export default function IntegrationsHubExample() {
  const [motion, setMotion] = useState<"on" | "off">("on");
  return (
    <>
      <IntegrationsSection
        variant="hub"
        eyebrow="Integrations"
        title="One agent, every system it needs"
        lead="Point at a connector to see what the agent does with it. Each one is read-only until you grant more."
        integrations={CONNECTORS.slice(0, 8)}
        hub={<Mark />}
        action={{ label: "See all integrations", href: "#integrations" }}
        note="Plus a REST API and webhooks for everything else."
        paused={motion === "off"}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Motion">
            <SegmentedControl
              aria-label="Motion"
              size="sm"
              value={motion}
              onValueChange={(v) => setMotion(v as "on" | "off")}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Paused" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
