"use client";

import { useState } from "react";
import { ObservabilityTrace } from "@/components/ui/some-uiux/observability-trace/observability-trace";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Observability Trace";

export default function ObservabilityTraceExample() {
  const [map, setMap] = useState(true);
  return (
    <>
      <ObservabilityTrace className="mx-auto" hideMap={!map} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Service map">
            <Switch checked={map} onCheckedChange={setMap} label="Show the service map" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
