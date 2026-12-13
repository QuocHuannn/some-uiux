"use client";

import { useState } from "react";
import { PermissionMatrix } from "@/components/ui/some-uiux/permission-matrix/permission-matrix";
import { CATALOG } from "./_data";

export const title = "Cells you cannot grant";

/** What the person editing holds: they can only hand out these. */
const HELD = new Set(CATALOG.flatMap((g) => g.permissions.map((p) => p.id)).filter((id) => !["issues.edit-any", "issues.delete-any", "issues.assign-others"].includes(id)));

export default function CellsYouCannotGrantExample() {
  const [value, setValue] = useState(["issues.read", "issues.edit-own", "comments.read"]);
  return (
    <div className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card p-4">
      <PermissionMatrix
        catalog={CATALOG}
        value={value}
        onValueChange={setValue}
        editingLabel="Tester"
        isDisabled={(id) => (HELD.has(id) ? false : "You can only grant what you hold. Ask an admin.")}
        defaultOpenGroups={["issues"]}
      />
    </div>
  );
}
