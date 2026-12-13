"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PermissionMatrix } from "@/components/ui/some-uiux/permission-matrix/permission-matrix";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { CATALOG, QA_LEAD, ROLES } from "./_data";

export const title = "Permission Matrix";

type Mode = "edit" | "compare" | "readonly";
const HELD_BACK = new Set(["issues.delete-any", "ws.billing", "ws.sso", "project.archive"]);

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function PermissionMatrixExample() {
  const [mode, setMode] = useState<Mode>("edit");
  const [locked, setLocked] = useState(false);
  const [saved, setSaved] = useState(QA_LEAD);
  const [value, setValue] = useState(QA_LEAD);
  const [dirty, setDirty] = useState(false);
  const [key, setKey] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card">
        <div className="px-4 pt-4 pb-4 sm:px-5">
          <h3 className="text-[15px] font-semibold">QA Lead</h3>
          <p className="mt-0.5 mb-4 text-[13px] text-muted-foreground">Custom role · 4 members · Can test and close issues across projects</p>
          <PermissionMatrix
            key={key}
            catalog={CATALOG}
            value={value}
            onValueChange={(next) => setValue(next)}
            baseline={saved}
            onDirtyChange={setDirty}
            editingLabel="QA Lead"
            startFrom={ROLES}
            compare={mode === "compare" ? ROLES : undefined}
            readOnly={mode === "readonly"}
            readOnlyReason="You can see this role but not change it. Ask a workspace admin."
            isDisabled={locked ? (id) => (HELD_BACK.has(id) ? "You can only grant what you hold" : false) : undefined}
            defaultOpenGroups={["issues", "comments"]}
          />
        </div>
        {mode !== "readonly" && (
          <div className="flex items-center justify-between gap-3 border-t px-4 py-3 sm:px-5">
            <p className="text-[13px] text-muted-foreground">{dirty ? "You have changes that are not saved." : "Changes are saved when you press Save."}</p>
            <Button size="sm" variant={dirty ? "primary" : "secondary"} disabled={!dirty} onClick={() => setSaved(value)}>
              Save
            </Button>
          </div>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl aria-label="Mode" size="sm" value={mode} onValueChange={(v) => setMode(v as Mode)} options={[{ value: "edit", label: "Edit" }, { value: "compare", label: "Compare" }, { value: "readonly", label: "Read-only" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={locked ? <Check /> : undefined} className={locked ? PRESSED : UNPRESSED} aria-pressed={locked} onClick={() => setLocked(!locked)}>
            Cells you cannot grant
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="ml-auto"
            onClick={() => {
              setSaved(QA_LEAD);
              setValue(QA_LEAD);
              setKey((k) => k + 1);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
