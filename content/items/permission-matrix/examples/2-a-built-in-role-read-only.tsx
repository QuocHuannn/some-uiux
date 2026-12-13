"use client";

import { PermissionMatrix } from "@/components/ui/some-uiux/permission-matrix/permission-matrix";
import { CATALOG, ROLES } from "./_data";

export const title = "A built-in role, read-only";

const VIEWER = ROLES.find((r) => r.id === "viewer")!;

export default function ReadOnlyExample() {
  return (
    <div className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card p-4">
      <PermissionMatrix catalog={CATALOG} value={VIEWER.permissions ?? []} editingLabel="Viewer" readOnly readOnlyReason="Built-in roles cannot be changed. Duplicate it to make a custom role." defaultOpenGroups={["issues"]} />
    </div>
  );
}
