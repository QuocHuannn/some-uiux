"use client";

import { useMemo, useState } from "react";
import { DictationComposer, browserSpeechSource, scriptedSpeechSource } from "@/components/ui/some-uiux/dictation-button/dictation-button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { COMPOSER_PHRASES } from "./demo-phrases";

export const title = "Dictation Button";

export default function DictationButtonExample() {
  const [mode, setMode] = useState("script");
  // A new speech source per mode; the browser one asks for the microphone only when the mic is pressed.
  const source = useMemo(() => (mode === "browser" ? browserSpeechSource() : scriptedSpeechSource({ phrases: COMPOSER_PHRASES, deny: mode === "refused" })), [mode]);

  return (
    <>
      <DictationComposer key={mode} className="mx-auto" source={source} simulated={mode !== "browser"} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speech">
            <SegmentedControl
              aria-label="Speech source"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "script", label: "Scripted" },
                { value: "refused", label: "Scripted, mic refused" },
                { value: "browser", label: "This browser" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
