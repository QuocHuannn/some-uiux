"use client";

import { useEffect, useRef, useState } from "react";
import { Sheet } from "lucide-react";
import { PadlockToggle } from "@/components/ui/some-uiux/padlock-toggle/padlock-toggle";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Padlock Toggle";
export const flush = true;

export default function PadlockToggleExample() {
  const [locked, setLocked] = useState(false);
  const [access, setAccess] = useState<"owner" | "viewer">("owner");
  const [note, setNote] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const change = (next: boolean) => {
    window.clearTimeout(timer.current);
    // Optimistic: the padlock moves at once; a refusal puts it back.
    setLocked(next);
    setNote("");
    if (access === "viewer") {
      timer.current = window.setTimeout(() => {
        setLocked(!next);
        setNote("Only the sheet's owner can change this.");
      }, 650);
    }
  };

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="pt-sheet" className="grid w-full max-w-xs justify-items-center gap-4 rounded-xl border border-border bg-card px-4 pt-4 pb-5 shadow-xs">
          <div className="flex w-full items-center gap-2.5 border-b border-border pb-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
              <Sheet aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0">
              <h3 id="pt-sheet" className="truncate text-sm font-medium">
                Q3 marketing budget
              </h3>
              <p className="truncate text-[12.5px] text-muted-foreground">Spreadsheet · 6 tabs</p>
            </div>
          </div>
          <PadlockToggle
            checked={locked}
            onCheckedChange={change}
            label="Lock the sheet for edits"
            lockedText="Read-only"
            unlockedText="Editable"
            lockedHint="Cells are frozen; comments still work"
            unlockedHint="Everyone in Finance can change cells"
          />
          <p role="status" className="min-h-5 text-[12.5px] text-red-600 dark:text-red-400">
            {note}
          </p>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Signed in as">
            <SegmentedControl
              aria-label="Signed in as"
              size="sm"
              value={access}
              onValueChange={(v) => setAccess(v as "owner" | "viewer")}
              options={[
                { value: "owner", label: "Owner" },
                { value: "viewer", label: "Viewer" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
