import type { Role } from "@/lib/some-uiux/permissions";
import type { MemberRow } from "@/components/ui/some-uiux/member-roles-table/member-roles-table";

/** Shared demo data for the Member Roles Table examples. */
export const ROLES: Role[] = [
  { id: "owner", name: "Owner", builtIn: true, memberCount: 1, description: "Everything, including billing and deleting the workspace" },
  { id: "admin", name: "Admin", builtIn: true, memberCount: 2, description: "Everything but billing" },
  { id: "member", name: "Member", builtIn: true, memberCount: 21, description: "Work on issues, comments and docs" },
  { id: "viewer", name: "Viewer", builtIn: true, memberCount: 9, description: "Read only" },
  { id: "qa-lead", name: "QA Lead", memberCount: 4, description: "Test and close issues across projects" },
  { id: "tester", name: "Tester", memberCount: 3, description: "File and verify issues" },
];

export const MEMBERS: MemberRow[] = [
  {
    id: "mira",
    name: "Mira Okafor",
    email: "mira@larkspur.studio",
    workspaceRole: "owner",
    lockedReason: "The last owner can't be changed or removed",
    projectRoles: [
      { projectId: "orbit", projectName: "Orbit", roleId: "admin" },
      { projectId: "kestrel", projectName: "Kestrel", roleId: "member" },
    ],
  },
  {
    id: "tomas",
    name: "Tomas Lindqvist",
    email: "tomas@larkspur.studio",
    workspaceRole: "member",
    projectRoles: [
      { projectId: "orbit", projectName: "Orbit", roleId: "tester" },
      { projectId: "kestrel", projectName: "Kestrel", roleId: null },
    ],
  },
  { id: "ines", name: "Ines Duarte", email: "ines@larkspur.studio", workspaceRole: "qa-lead", projectRoles: [{ projectId: "orbit", projectName: "Orbit", roleId: "qa-lead" }] },
  { id: "kai", name: "Kai Brennan", email: "kai@larkspur.studio", workspaceRole: "viewer", projectRoles: [{ projectId: "kestrel", projectName: "Kestrel", roleId: "viewer" }] },
  {
    id: "ravi",
    name: "Ravi Menon",
    email: "ravi@larkspur.studio",
    workspaceRole: "member",
    projectRoles: [
      { projectId: "orbit", projectName: "Orbit", roleId: "member" },
      { projectId: "kestrel", projectName: "Kestrel", roleId: "member" },
    ],
  },
];

