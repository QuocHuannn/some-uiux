"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { BulkScopeConfirm } from "@/components/ui/some-uiux/bulk-scope-confirm/bulk-scope-confirm";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Delete files";
export const flush = true;

const SELECTION = [
  { value: "some", label: "Three files" },
  { value: "none", label: "Nothing" },
];

export default function DeleteFilesExample() {
  const [selection, setSelection] = useState("some");
  const none = selection === "none";
  return (
    <div className="mx-auto grid w-full max-w-[480px] justify-items-center gap-3 px-4 py-10">
      <BulkScopeConfirm
        action="Delete"
        noun={["file", "files"]}
        page={{
          count: none ? 0 : 3,
          sample: none ? [] : ["kickoff-notes.md", "floorplan-v2.pdf", "budget-draft.xlsx"],
          breakdown: none ? [] : [{ label: "you own", count: 2 }, { label: "shared with the client", count: 1, risky: true }],
        }}
        all={{
          count: 86,
          sample: ["site-photos-0412.zip", "kickoff-notes.md", "floorplan-v2.pdf", "budget-draft.xlsx", "permit-scan.png"],
          breakdown: [
            { label: "you own", count: 61 },
            { label: "owned by others", count: 17, risky: true },
            { label: "shared with the client", count: 8, risky: true },
          ],
        }}
        onConfirm={() => {
          const { promise, resolve } = Promise.withResolvers<void>();
          window.setTimeout(resolve, 900);
          return promise;
        }}
        onCancel={() => {}}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Selected">
            <SegmentedControl aria-label="Selected" size="sm" options={SELECTION} value={selection} onValueChange={setSelection} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
