"use client";

import { useState } from "react";
import { ManifestoScroll } from "@/components/ui/some-uiux/manifesto-scroll/manifesto-scroll";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own words";

const TEXTS = {
  short: ["Every show is made by *someone who lives here.*", "No adverts voiced from elsewhere.", "When the power fails, we stay on air *on the generator.*"],
  long: [
    "Programming decisions are made at an open meeting on the first Tuesday, and *anyone with a library card* can vote.",
    "Presenters are volunteers; engineers are paid.",
    "Requests are played in the order they arrive, including the awkward ones.",
    "Our accounts are pinned to the noticeboard by the door *every quarter, unedited.*",
    "Nothing here is sponsored.",
  ],
} as const;

export default function YourOwnWordsExample() {
  const [text, setText] = useState<keyof typeof TEXTS>("short");
  const [signed, setSigned] = useState("yes");
  const [log, setLog] = useState("Scroll the frame to lock sentences");
  const sentences = TEXTS[text];
  return (
    <>
      <ManifestoScroll
        key={text}
        sentences={sentences}
        signatory={signed === "yes" ? { name: "Tamsin Achebe", role: "Station manager, Low Hill Community Radio" } : null}
        length={text === "long" ? 4 : 2.6}
        onLockedChange={(n) => setLog(`onLockedChange: ${n} of ${sentences.length}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Text">
            <SegmentedControl
              size="sm"
              aria-label="Text"
              value={text}
              onValueChange={(v) => {
                setText(v as keyof typeof TEXTS);
                setLog("Scroll the frame to lock sentences");
              }}
              options={[
                { value: "short", label: "Three lines" },
                { value: "long", label: "Five, longer" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Signature">
            <SegmentedControl
              size="sm"
              aria-label="Signature"
              value={signed}
              onValueChange={setSigned}
              options={[
                { value: "yes", label: "Signed" },
                { value: "no", label: "None" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Callback">
            <span className="truncate font-mono text-xs text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
