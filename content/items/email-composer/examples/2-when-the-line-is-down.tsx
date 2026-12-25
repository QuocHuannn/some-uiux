"use client";

import { useRef, useState } from "react";
import { EmailComposer } from "@/components/ui/some-uiux/email-composer/email-composer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { demoUpload } from "./demo-mail";

export const title = "When the line is down";

/** A tenant reports a fault. Turn the connection off to see a file and a send fail, and what is left to do. */
export default function LineDownExample() {
  const [link, setLink] = useState("works");
  const works = useRef(true);
  return (
    <>
      <EmailComposer
        className="mx-auto"
        title="Report a fault"
        contacts={[{ name: "Harbour Lettings, repairs", email: "repairs@harbour.example" }]}
        upload={(file, onProgress, signal) => demoUpload(works.current)(file, onProgress, signal)}
        schedule={false}
        undoSeconds={2}
        maxMB={10}
        defaultDraft={{ to: ["repairs@harbour.example"], subject: "", body: "The boiler in flat 6 shows E133 and there is no hot water. I have attached a photo of the display.\n\nI am home after four every day this week." }}
        onSend={async () => {
          await new Promise((r) => setTimeout(r, 800));
          if (!works.current) throw new Error("offline");
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Connection">
            <SegmentedControl
              size="sm"
              aria-label="Connection"
              value={link}
              onValueChange={(v) => {
                setLink(v);
                works.current = v === "works";
              }}
              options={[
                { value: "works", label: "Works" },
                { value: "down", label: "Down" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
