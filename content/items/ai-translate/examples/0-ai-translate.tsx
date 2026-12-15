"use client";

import { useRef, useState } from "react";
import { AiTranslate, type AiTranslateRequest } from "@/components/ui/some-uiux/ai-translate/ai-translate";
import { Switch } from "@/components/ui/some-uiux/switch";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { ROUTE_UPDATE, streamVersion } from "./demo-data";

export const title = "AI Translate";

export default function AiTranslateExample() {
  const [failNext, setFailNext] = useState(false);
  const [mode, setMode] = useState("stream");
  // Read by the translate call, so flipping the switch never restarts a translation already running.
  const failRef = useRef(false);
  const setFail = (on: boolean) => {
    failRef.current = on;
    setFailNext(on);
  };
  const translate = (request: AiTranslateRequest) => {
    const fail = failRef.current;
    if (fail) setFail(false);
    return streamVersion(ROUTE_UPDATE, request, fail);
  };

  return (
    <>
      <AiTranslate
        key={mode}
        className="mx-auto"
        text={ROUTE_UPDATE.es!}
        author={{ name: "Marisol Ortega", role: "Shift lead, Valencia" }}
        timestamp="Mon 07:45"
        translate={mode === "stream" ? translate : undefined}
        translations={mode === "ready" ? ROUTE_UPDATE : undefined}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Source">
            <SegmentedControl
              aria-label="Translation source"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "stream", label: "Streaming call" },
                { value: "ready", label: "Ready translations" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Failure">
            <Switch checked={failNext} onCheckedChange={setFail} label="Fail the next translation" disabled={mode !== "stream"} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
