"use client";

import { useState } from "react";
import { PermissionMatrix } from "@/components/ui/some-uiux/permission-matrix/permission-matrix";
import { CATALOG, QA_LEAD, ROLES } from "./_data";

export const title = "Compare roles";

export default function CompareRolesExample() {
  const [value, setValue] = useState(QA_LEAD);
  return (
    <div className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card p-4 [--pm-max-h:480px]">
      <PermissionMatrix catalog={CATALOG} value={value} onValueChange={setValue} editingLabel="QA Lead" compare={ROLES} defaultOpenGroups={["issues"]} />
    </div>
  );
}
