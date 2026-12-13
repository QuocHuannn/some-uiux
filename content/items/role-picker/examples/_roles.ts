import type { PermissionGroup, Role } from "@/lib/some-uiux/permissions";

/** Shared demo data for the Role Picker examples: a small catalog and the roles built from it. */
export const CATALOG: PermissionGroup[] = [
  {
    id: "issues",
    label: "Issues",
    permissions: [
      { id: "issues.view", label: "View issues" },
      { id: "issues.comment", label: "Comment", dependsOn: ["issues.view"] },
      { id: "issues.edit", label: "Edit any issue", dependsOn: ["issues.view"] },
      { id: "issues.delete", label: "Delete issues", dependsOn: ["issues.edit"] },
    ],
  },
  {
    id: "project",
    label: "Project",
    permissions: [
      { id: "labels.manage", label: "Manage labels" },
      { id: "cycles.manage", label: "Plan cycles" },
      { id: "settings.manage", label: "Change settings" },
    ],
  },
  {
    id: "people",
    label: "People",
    permissions: [
      { id: "members.invite", label: "Invite members" },
      { id: "members.roles", label: "Change roles", dependsOn: ["members.invite"] },
      { id: "billing.manage", label: "Manage billing" },
    ],
  },
];

const ALL = CATALOG.flatMap((g) => g.permissions.map((p) => p.id));

export function demoRoles(canGiveAdmin: boolean): Role[] {
  return [
    { id: "admin", name: "Admin", builtIn: true, memberCount: 2, permissions: ALL, disabled: !canGiveAdmin, disabledReason: canGiveAdmin ? undefined : "Only workspace owners can give Admin" },
    { id: "member", name: "Member", builtIn: true, memberCount: 18, permissions: ["issues.view", "issues.comment", "issues.edit", "labels.manage", "cycles.manage"] },
    { id: "guest", name: "Guest", builtIn: true, memberCount: 5, permissions: ["issues.view", "issues.comment"] },
    { id: "qa", name: "QA reviewer", memberCount: 3, permissions: ["issues.view", "issues.comment", "issues.edit", "labels.manage"] },
    { id: "finance", name: "Finance", memberCount: 1, description: "Billing and invoices only", permissions: ["billing.manage"] },
  ];
}
