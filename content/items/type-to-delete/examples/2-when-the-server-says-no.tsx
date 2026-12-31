"use client";

import { useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TypeToDelete } from "@/components/ui/some-uiux/type-to-delete/type-to-delete";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "When the server says no";

export default function WhenTheServerSaysNoExample() {
  const [answer, setAnswer] = useState("no");
  const says = useRef("no");
  return (
    <>
      <div className="mx-auto min-h-[340px] w-full max-w-md">
        <TypeToDelete
          name="Night-Shift"
          matchCase
          defaultValue="Night-Shift"
          title="Delete this workspace?"
          description="Capitals count here. The letters stay down when it fails, so trying again is one press."
          onDelete={async () => {
            await new Promise((r) => setTimeout(r, 900));
            if (says.current === "no") throw new Error("Two people are still signed in. Ask them to leave first.");
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Server">
            <SegmentedControl
              size="sm"
              aria-label="Server"
              value={answer}
              onValueChange={(v) => {
                setAnswer(v);
                says.current = v;
              }}
              options={[
                { value: "no", label: "Refuses" },
                { value: "yes", label: "Deletes" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
