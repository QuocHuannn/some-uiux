"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { MemberRolesTable, type MemberRow } from "@/components/ui/some-uiux/member-roles-table/member-roles-table";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { MEMBERS, ROLES } from "./_data";

export const title = "Member Roles Table";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function MemberRolesTableExample() {
  const [members, setMembers] = useState<MemberRow[]>(MEMBERS);
  const [projects, setProjects] = useState(true);
  const rows = projects ? members : members.map((m) => ({ ...m, projectRoles: [] }));
  return (
    <>
      <section aria-labelledby="mrt-title" className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card pt-5">
        <div className="mb-3 flex items-start justify-between gap-3 px-5">
          <div className="min-w-0">
            <h3 id="mrt-title" className="text-[15px] font-semibold">
              Members
            </h3>
            <p className="mt-1 text-[13px] text-muted-foreground">Who can work in Larkspur Studio and what they can do</p>
          </div>
          <Button size="sm" variant="primary">
            Invite
          </Button>
        </div>
        <MemberRolesTable
          members={rows}
          roles={ROLES}
          onWorkspaceRoleChange={(id, roleId) => setMembers((ms) => ms.map((m) => (m.id === id ? { ...m, workspaceRole: roleId } : m)))}
          onProjectRoleChange={(id, projectId, roleId) =>
            setMembers((ms) => ms.map((m) => (m.id === id ? { ...m, projectRoles: m.projectRoles?.map((p) => (p.projectId === projectId ? { ...p, roleId } : p)) } : m)))
          }
          onRemove={(id) => setMembers((ms) => ms.filter((m) => m.id !== id))}
        />
      </section>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={projects ? <Check /> : undefined} className={projects ? PRESSED : UNPRESSED} aria-pressed={projects} onClick={() => setProjects(!projects)}>
            Project roles
          </Button>
          <Button variant="secondary" size="sm" className="ml-auto" onClick={() => setMembers(MEMBERS)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
