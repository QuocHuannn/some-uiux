"use client";

import { useRef, useState } from "react";
import { TldrToggle, type TldrRequest } from "@/components/ui/some-uiux/tldr-toggle/tldr-toggle";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { FERRY_POST, demoSummarize } from "./demo-data";

export const title = "TL;DR Toggle";

export default function TldrToggleExample() {
  const [failNext, setFailNext] = useState(false);
  // Read when a run starts, so flipping the switch never restarts a run already going.
  const failRef = useRef(false);
  const setFail = (on: boolean) => {
    failRef.current = on;
    setFailNext(on);
  };
  const summarize = (request: TldrRequest) => {
    const fail = failRef.current;
    if (fail) setFail(false);
    return demoSummarize(request, fail);
  };

  return (
    <>
      <TldrToggle className="mx-auto" article={FERRY_POST} summarize={summarize} simulated autoPlay />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Failure">
            <Switch checked={failNext} onCheckedChange={setFail} label="Make the next run fail" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
