import type { PermissionGroup, Role } from "@/lib/some-uiux/permissions";

/** Shared demo data for the Permission Matrix examples: an issue tracker's permissions and its roles. */
export const CATALOG: PermissionGroup[] = [
  {
    id: "issues",
    label: "Issues",
    permissions: [
      { id: "issues.read", label: "Read issues", description: "See issues and their history" },
      { id: "issues.create", label: "Create issues", description: "Open new issues in a project", dependsOn: ["issues.read"] },
      { id: "issues.edit-own", label: "Edit own issues", description: "Title, body and fields of issues you opened", dependsOn: ["issues.read"] },
      { id: "issues.edit-any", label: "Edit any issue", description: "Change issues opened by anyone", dependsOn: ["issues.edit-own"] },
      { id: "issues.delete-own", label: "Delete own issues", description: "Issues you opened", dependsOn: ["issues.edit-own"] },
      { id: "issues.delete-any", label: "Delete any issue", description: "Remove issues opened by anyone", dependsOn: ["issues.delete-own", "issues.edit-any"] },
      { id: "issues.status", label: "Change status", description: "Move an issue between columns", dependsOn: ["issues.read"] },
      { id: "issues.complete", label: "Complete issues", description: "Close an issue as done", dependsOn: ["issues.status"] },
      { id: "issues.assign-self", label: "Assign to self", description: "Pick up an issue yourself", dependsOn: ["issues.read"] },
      { id: "issues.assign-others", label: "Assign others", description: "Hand an issue to a teammate", dependsOn: ["issues.assign-self"] },
      { id: "issues.priority", label: "Set priority", description: "Urgent, high, medium or low", dependsOn: ["issues.read"] },
      { id: "issues.labels", label: "Manage labels", description: "Add and remove labels on issues", dependsOn: ["issues.read"] },
      { id: "issues.criteria", label: "Edit criteria", description: "Acceptance criteria of an issue", dependsOn: ["issues.edit-own"] },
      { id: "issues.sub", label: "Add sub-issues", description: "Split an issue into smaller ones", dependsOn: ["issues.create"] },
    ],
  },
  {
    id: "comments",
    label: "Comments",
    permissions: [
      { id: "comments.read", label: "Read comments", description: "Threads on issues, docs and decisions", dependsOn: ["issues.read"] },
      { id: "comments.write", label: "Write comments", description: "Reply and start new threads", dependsOn: ["comments.read"] },
      { id: "comments.edit-own", label: "Edit own comments", description: "Fix what you wrote, with an edited mark", dependsOn: ["comments.write"] },
      { id: "comments.delete-own", label: "Delete own comments", description: "Remove your own replies", dependsOn: ["comments.write"] },
      { id: "comments.moderate", label: "Moderate comments", description: "Hide or delete anyone's comment", dependsOn: ["comments.delete-own"] },
    ],
  },
  {
    id: "files",
    label: "Files",
    permissions: [
      { id: "files.read", label: "View files", description: "Open attachments and uploads" },
      { id: "files.upload", label: "Upload files", description: "Attach files to issues and docs", dependsOn: ["files.read"] },
      { id: "files.delete", label: "Delete any file", description: "Remove files anyone uploaded", dependsOn: ["files.upload"] },
    ],
  },
  {
    id: "docs",
    label: "Docs",
    permissions: [
      { id: "docs.read", label: "Read docs", description: "Specs, notes and decisions" },
      { id: "docs.write", label: "Write docs", description: "Create and edit docs", dependsOn: ["docs.read"] },
      { id: "docs.publish", label: "Publish docs", description: "Share a doc outside the workspace", dependsOn: ["docs.write"] },
      { id: "docs.archive", label: "Archive docs", description: "Move a doc out of the way", dependsOn: ["docs.write"] },
      { id: "docs.templates", label: "Manage templates", description: "The starting points for new docs", dependsOn: ["docs.write"] },
    ],
  },
  {
    id: "project",
    label: "Project",
    permissions: [
      { id: "project.members", label: "Manage members", description: "Add people to a project" },
      { id: "project.settings", label: "Project settings", description: "Name, workflow and integrations" },
      { id: "project.archive", label: "Archive project", description: "Close a project for good", dependsOn: ["project.settings"] },
    ],
  },
  {
    id: "workspace",
    label: "Workspace",
    permissions: [
      { id: "ws.invite", label: "Invite people", description: "Send invites to the workspace" },
      { id: "ws.roles", label: "Manage roles", description: "Create roles and change who has them", dependsOn: ["ws.invite"] },
      { id: "ws.billing", label: "Billing", description: "Plan, seats and invoices" },
      { id: "ws.sso", label: "Single sign-on", description: "SSO and the allowed domains" },
    ],
  },
];

const ALL = CATALOG.flatMap((g) => g.permissions.map((p) => p.id));

export const QA_LEAD = ["issues.read", "issues.edit-own", "issues.status", "comments.read", "comments.write", "comments.edit-own", "comments.delete-own", "files.read", "files.upload", "docs.read"];

export const ROLES: Role[] = [
  { id: "admin", name: "Admin", builtIn: true, memberCount: 2, permissions: ALL.filter((id) => id !== "ws.sso") },
  {
    id: "member",
    name: "Member",
    builtIn: true,
    memberCount: 21,
    permissions: ["issues.read", "issues.create", "issues.edit-own", "issues.delete-own", "issues.status", "issues.complete", "issues.assign-self", "issues.assign-others", "issues.priority", "issues.labels", "issues.sub", "comments.read", "comments.write", "comments.edit-own", "comments.delete-own", "files.read", "files.upload", "docs.read", "docs.write", "docs.archive"],
  },
  { id: "viewer", name: "Viewer", builtIn: true, memberCount: 9, permissions: ["issues.read", "comments.read", "files.read", "docs.read"] },
  {
    id: "tester",
    name: "Tester",
    memberCount: 3,
    permissions: ["issues.read", "issues.create", "issues.edit-own", "issues.status", "issues.complete", "issues.assign-self", "issues.criteria", "comments.read", "comments.write", "comments.edit-own", "files.read", "files.upload"],
  },
];
