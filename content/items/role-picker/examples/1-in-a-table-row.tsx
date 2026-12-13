"use client";

import { useState } from "react";
import { RolePicker } from "@/components/ui/some-uiux/role-picker";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { CATALOG, demoRoles } from "./_roles";

export const title = "In a table row";

const ROLES = demoRoles(false);

export default function InATableRowExample() {
  const [role, setRole] = useState<string | null>("member");
  return (
    <div className="flex max-w-[560px] items-center gap-3 rounded-2xl border bg-card px-4 py-3">
      <Avatar label="Rui Matos" size="md" shape="circle" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium">Rui Matos</p>
        <p className="truncate text-[12.5px] text-muted-foreground">rui@fernhill.io</p>
      </div>
      <RolePicker roles={ROLES} catalog={CATALOG} value={role} onValueChange={setRole} size="sm" aria-label="Project role for Rui Matos" />
    </div>
  );
}
