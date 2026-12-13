"use client";

import { useState } from "react";
import { RolePicker } from "@/components/ui/some-uiux/role-picker";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { CATALOG, demoRoles } from "./_roles";

export const title = "Role Picker";

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function RolePickerExample() {
  const [role, setRole] = useState<string | null>("qa");
  const [size, setSize] = useState<"sm" | "md">("md");
  const [canGiveAdmin, setCanGiveAdmin] = useState(false);
  const [none, setNone] = useState(false);
  return (
    <div className="max-w-[340px]">
      <RolePicker
        roles={demoRoles(canGiveAdmin)}
        catalog={CATALOG}
        value={role}
        onValueChange={setRole}
        size={size}
        noneOption={none ? { label: "No project role", description: "Falls back to the workspace role" } : undefined}
        aria-label="Role for Aiko Mori"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={[{ value: "sm", label: "Sm" }, { value: "md", label: "Md" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={canGiveAdmin ? <Check /> : undefined} className={canGiveAdmin ? PRESSED : UNPRESSED} aria-pressed={canGiveAdmin} onClick={() => setCanGiveAdmin(!canGiveAdmin)}>
            Can give Admin
          </Button>
          <Button variant="secondary" size="sm" icon={none ? <Check /> : undefined} className={none ? PRESSED : UNPRESSED} aria-pressed={none} onClick={() => setNone(!none)}>
            None entry
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
