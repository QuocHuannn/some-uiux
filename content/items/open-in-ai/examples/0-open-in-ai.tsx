"use client";

import { useState } from "react";
import { OpenInAi } from "@/components/ui/some-uiux/blocks/site/open-in-ai";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { PROMPT, SECRET, SECURE_PROMPT } from "./relaybox";

export const title = "Open in AI";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function OpenInAiExample() {
  const [fold, setFold] = useState("6");
  const [secure, setSecure] = useState(true);
  return (
    <>
      <div className="w-full max-w-[640px] px-4 py-8">
        <OpenInAi
          key={`${fold}-${secure}`}
          prompt={PROMPT}
          securePrompt={secure ? SECURE_PROMPT : undefined}
          secret={secure ? SECRET : undefined}
          foldLines={Number(fold)}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Fold after">
            <SegmentedControl
              aria-label="Fold after"
              size="sm"
              value={fold}
              onValueChange={setFold}
              options={[
                { value: "6", label: "6 lines" },
                { value: "3", label: "3 lines" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={secure} icon={secure ? <Check /> : undefined} className={secure ? PRESSED : UNPRESSED} onClick={() => setSecure((s) => !s)}>
            Secure prompt
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
