import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "member-roles-table",
  title: "Member Roles Table",
  description: "Everyone in a workspace with their roles: a workspace role and one per project, each a Role Picker, and remove. The last owner's row is locked with the reason.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Members settings", "Project access", "Team admin", "Access reviews", "Onboarding a team"],
  examples: [
    { title: "Member Roles Table", controls: ["Project roles", "Reset"], registry: ["member-roles-table"] },
    { title: "On a phone", controls: [], registry: ["member-roles-table"] },
  ],
  registry: ["member-roles-table", "role-picker", "permissions"],
  props: [
    {
      rows: [
        { name: "members", type: "MemberRow[]", default: "required", description: "{ id, name, email?, avatarUrl?, workspaceRole, projectRoles?, lockedReason? }. projectRoles are { projectId, projectName, roleId }." },
        { name: "roles", type: "Role[]", default: "required", description: "The roles every picker offers." },
        { name: "catalog", type: "PermissionGroup[]", description: "For each role's line in the pickers." },
        { name: "onWorkspaceRoleChange", type: "(memberId, roleId) => void", description: "Without it the workspace pickers are off." },
        { name: "onProjectRoleChange", type: "(memberId, projectId, roleId) => void", description: "roleId is null for No project role. Without it the project pickers are off." },
        { name: "onRemove", type: "(memberId) => void", description: "Shows remove at the end of each row that is not locked." },
        { name: "className", type: "string", description: "On the outer element; the layout stacks below 640px of its width." },
      ],
    },
  ],
  handles: [
    "Shows each member with their avatar, name and email, a workspace role and a role per project, every one a Role Picker.",
    "Gives project roles a No project role entry, so a member can fall back to their workspace role.",
    "Locks a row that must not change, such as the last owner: the pickers turn off and remove becomes a lock with the reason.",
    "Stacks each row into a card below 640px of its own width, with the same table semantics.",
  ],
  states: [
    { state: "Change a role", moves: "The picker shows the new role; your handler saves it", timing: "none" },
    { state: "Remove", moves: "Your handler drops the row", timing: "none" },
    { state: "No members", moves: "One row says nobody is here yet", timing: "none" },
  ],
  worksWith: [
    { slug: "role-picker", title: "Role Picker", note: "Every role in the table." },
    { slug: "permission-matrix", title: "Permission Matrix", note: "What each role can do." },
    { slug: "settings-layout", title: "Settings layout", note: "A settings section around the table, with Invite as its action." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A table with rows and cells that stay rows and cells when the layout stacks.",
        "Each picker and button is named after the member: \"Orbit role for Tomas Lindqvist\", \"Remove Ravi Menon\".",
        "A locked row has a focusable lock that reads its reason, and its pickers are disabled.",
      ],
    },
  ],
  whenToUse: [
    "The members page of a workspace: who is in it, their workspace role and a role per project.",
    "An access review where a lead changes roles row by row and removes people who left.",
  ],
  whenNotToUse: [
    "Members with invites, seats and pending states: use [Settings layout](/docs/settings-layout).",
    "Editing what a role allows: use [Permission Matrix](/docs/permission-matrix).",
  ],
};

export default meta;
