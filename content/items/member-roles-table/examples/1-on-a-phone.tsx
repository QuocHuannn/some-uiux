"use client";

import { useState } from "react";
import { MemberRolesTable, type MemberRow } from "@/components/ui/some-uiux/member-roles-table/member-roles-table";
import { MEMBERS, ROLES } from "./_data";

export const title = "On a phone";

export default function OnAPhoneExample() {
  const [members, setMembers] = useState<MemberRow[]>(MEMBERS.slice(0, 3));
  return (
    <div className="mx-auto w-full max-w-[390px] rounded-2xl border bg-card">
      <MemberRolesTable
        members={members}
        roles={ROLES}
        onWorkspaceRoleChange={(id, roleId) => setMembers((ms) => ms.map((m) => (m.id === id ? { ...m, workspaceRole: roleId } : m)))}
        onProjectRoleChange={(id, projectId, roleId) =>
          setMembers((ms) => ms.map((m) => (m.id === id ? { ...m, projectRoles: m.projectRoles?.map((p) => (p.projectId === projectId ? { ...p, roleId } : p)) } : m)))
        }
        onRemove={(id) => setMembers((ms) => ms.filter((m) => m.id !== id))}
      />
    </div>
  );
}
