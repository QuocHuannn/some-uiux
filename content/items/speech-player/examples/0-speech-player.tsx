"use client";

import { useRef, useState } from "react";
import { SpeechPlayer, simulateSpeech, type SpeechRequest } from "@/components/ui/some-uiux/speech-player/speech-player";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Speech Player";

export default function SpeechPlayerExample() {
  const [next, setNext] = useState("ok");
  // Read when a request starts, so a failure is used up by the request that hits it.
  const failNext = useRef(false);
  const synthesize = (request: SpeechRequest) => {
    const fail = failNext.current;
    if (fail) {
      failNext.current = false;
      setNext("ok");
    }
    return simulateSpeech(request, { fail });
  };

  return (
    <>
      <SpeechPlayer className="mx-auto" synthesize={synthesize} simulated />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next voice request">
            <SegmentedControl
              aria-label="Next voice request"
              size="sm"
              value={next}
              onValueChange={(v) => {
                failNext.current = v === "fail";
                setNext(v);
              }}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
