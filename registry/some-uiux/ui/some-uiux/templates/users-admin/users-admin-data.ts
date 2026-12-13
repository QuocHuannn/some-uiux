/** @registry part-of="template-users-admin" */
/**
 * Demo data for UsersAdminTemplate: a fictional workspace of 24 people, its roles and their permissions, and the
 * audit events behind them. Replace it with your own. Times count back from NOW so the page reads the same anywhere.
 *
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/users @89c1565.
 */
import type { AuditActor, AuditEvent } from "@/components/ui/some-uiux/audit-log/audit-log";
import type { PermissionResource, Role } from "@/components/ui/some-uiux/roles-permissions/roles-permissions";

/** Friday, December 4, 2026, 15:20 UTC. */
export const NOW = Date.UTC(2026, 11, 4, 15, 20);
const DAY = 86_400_000;
export const ago = (days: number, hours = 0, minutes = 0) => NOW - days * DAY - hours * 3_600_000 - minutes * 60_000;

export type MemberStatus = "active" | "invited" | "suspended";

export interface Member {
  id: string;
  name: string;
  email: string;
  /** A role id from ROLES. */
  role: string;
  status: MemberStatus;
  team: string;
  twoStep: boolean;
  joinedAt: number;
  /** null: has not signed in yet. */
  lastActiveAt: number | null;
  /** Shown in the detail sheet. */
  title?: string;
}

export const TEAMS = ["Design", "Engineering", "Operations", "Sales", "Support"] as const;

export const SEAT_LIMIT = 25;

export const ME = { id: "u-mara", name: "Mara Lindqvist", email: "mara@halden.example" };

const m = (id: string, name: string, role: string, status: MemberStatus, team: string, joinedDays: number, lastActive: number | null, twoStep = true, title?: string): Member => ({
  id: `u-${id}`,
  name,
  email: `${id}@halden.example`,
  role,
  status,
  team,
  twoStep: status === "invited" ? false : twoStep,
  joinedAt: ago(joinedDays),
  lastActiveAt: lastActive,
  title,
});

export const MEMBERS: Member[] = [
  m("mara", "Mara Lindqvist", "owner", "active", "Operations", 412, ago(0, 0, 4), true, "Head of operations"),
  m("jonas", "Jonas Berg", "admin", "active", "Engineering", 380, ago(0, 0, 38), true, "Engineering lead"),
  m("priya", "Priya Raman", "admin", "active", "Operations", 301, ago(0, 2), true, "Workspace admin"),
  m("tomas", "Tomás Ruiz", "editor", "active", "Design", 277, ago(0, 5), true, "Product designer"),
  m("ines", "Ines Duarte", "editor", "active", "Engineering", 250, ago(1, 3), true, "Backend engineer"),
  m("kofi", "Kofi Mensah", "editor", "active", "Engineering", 233, ago(0, 1), false, "Frontend engineer"),
  m("lena", "Lena Vogel", "billing", "active", "Operations", 220, ago(3), true, "Finance"),
  m("arjun", "Arjun Mehta", "editor", "active", "Sales", 205, ago(0, 6), true, "Account executive"),
  m("sofia", "Sofia Marchetti", "viewer", "active", "Sales", 190, ago(6), false, "Sales intern"),
  m("noah", "Noah Fischer", "editor", "active", "Support", 172, ago(0, 3), true, "Support lead"),
  m("amara", "Amara Okoye", "editor", "active", "Design", 160, ago(2), true, "Brand designer"),
  m("yuki", "Yuki Tanaka", "viewer", "active", "Support", 151, ago(9), false, "Support agent"),
  m("elias", "Elias Novak", "editor", "suspended", "Engineering", 140, ago(31), true, "Contractor, mobile"),
  m("hana", "Hana Kim", "editor", "active", "Engineering", 128, ago(0, 9), true, "Data engineer"),
  m("mateo", "Mateo Alvarez", "viewer", "active", "Sales", 117, ago(4), true, "Partner manager"),
  m("freya", "Freya Holm", "editor", "active", "Support", 96, ago(1), true, "Support agent"),
  m("omar", "Omar Haddad", "editor", "active", "Engineering", 81, ago(0, 4), true, "Platform engineer"),
  m("clara", "Clara Dubois", "viewer", "active", "Design", 64, ago(12), false, "Design researcher"),
  m("ravi", "Ravi Shankar", "editor", "active", "Operations", 47, ago(2, 6), true, "Operations analyst"),
  m("zoe", "Zoë Lambert", "viewer", "suspended", "Sales", 40, ago(22), false, "Former contractor"),
  m("ben", "Ben Adeyemi", "editor", "active", "Engineering", 25, ago(0, 7), true, "Engineer"),
  m("dana", "Dana Okafor", "viewer", "invited", "Support", 0, null),
  m("liam", "Liam O'Connor", "editor", "invited", "Engineering", 2, null),
  m("maya", "Maya Rosen", "admin", "invited", "Operations", 5, null),
];

export const RESOURCES: PermissionResource[] = [
  { id: "members", group: "People", label: "Members", description: "Invite people, change their role, remove them.", actions: ["view", "create", "edit", "delete"] },
  { id: "teams", group: "People", label: "Teams", actions: ["view", "create", "edit", "delete"] },
  { id: "roles", group: "People", label: "Roles", description: "What each role may do.", actions: ["view", "create", "edit", "delete"], sensitive: true },
  { id: "projects", group: "Work", label: "Projects", actions: ["view", "create", "edit", "delete"] },
  { id: "documents", group: "Work", label: "Documents", actions: ["view", "create", "edit", "delete"] },
  { id: "plan", group: "Billing", label: "Plan and seats", actions: ["view", "edit"], sensitive: true },
  { id: "invoices", group: "Billing", label: "Invoices", actions: ["view"] },
  { id: "api-keys", group: "Developers", label: "API keys", actions: ["view", "create", "delete"], sensitive: true },
  { id: "audit", group: "Developers", label: "Audit log", actions: ["view"] },
];

const ALL = Object.fromEntries(RESOURCES.map((r) => [r.id, [...r.actions]]));

/** members is filled from MEMBERS when the Roles view opens. */
export const ROLES: Role[] = [
  { id: "owner", name: "Owner", kind: "system", locked: true, members: 0, description: "Holds the workspace. Can do everything.", grants: ALL },
  { id: "admin", name: "Admin", kind: "system", members: 0, description: "Runs people, roles and settings.", grants: { ...ALL, plan: ["view"], "api-keys": ["view"] } },
  { id: "editor", name: "Editor", kind: "system", members: 0, description: "Creates and edits work.", grants: { members: ["view"], teams: ["view"], projects: ["view", "create", "edit"], documents: ["view", "create", "edit", "delete"] } },
  { id: "viewer", name: "Viewer", kind: "system", members: 0, description: "Reads what it is shared on.", grants: { projects: ["view"], documents: ["view"] } },
  { id: "billing", name: "Billing manager", kind: "custom", members: 0, description: "Pays the bills and keeps seats right.", grants: { members: ["view"], plan: ["view", "edit"], invoices: ["view"], audit: ["view"] } },
];

export const actorOf = (who: { id: string; name: string; email?: string }): AuditActor => ({ id: who.id, name: who.name, email: who.email, kind: "person" });

const PERSON = { ip: "203.0.113.24", location: "Lisbon, PT", userAgent: "Browser on macOS" };
let seq = 0;
const ev = (at: number, actor: AuditActor, action: string, verb: string, target: AuditEvent["target"], category: string, more: Partial<AuditEvent> = {}): AuditEvent => ({
  id: `seed-${++seq}`,
  at,
  actor,
  action,
  verb,
  target,
  category,
  ...(actor.kind === "person" ? PERSON : {}),
  requestId: `req_${(7_310_221 + seq * 6_007).toString(36)}`,
  ...more,
});

const MARA = actorOf(ME);
const JONAS = actorOf({ id: "u-jonas", name: "Jonas Berg", email: "jonas@halden.example" });
const PRIYA = actorOf({ id: "u-priya", name: "Priya Raman", email: "priya@halden.example" });

export const EVENTS: AuditEvent[] = [
  ev(ago(0, 1, 12), PRIYA, "member.invited", "invited", { type: "member", name: "dana@halden.example" }, "Members", { changes: [{ field: "Role", before: null, after: "Viewer" }] }),
  ev(ago(0, 4, 2), JONAS, "member.role_changed", "changed the role of", { type: "member", name: "Ben Adeyemi" }, "Members", { changes: [{ field: "Role", before: "Viewer", after: "Editor" }] }),
  ev(ago(1, 2, 30), { id: "u-tomas", name: "Tomás Ruiz", kind: "person", email: "tomas@halden.example" }, "session.sign_in_failed", "could not sign in to", { name: "the workspace" }, "Security", { outcome: "failure", ip: "192.0.2.80", location: "Unknown location", changes: [{ field: "Reason", before: null, after: "Wrong password" }] }),
  ev(ago(2, 3, 5), MARA, "member.invited", "invited", { type: "member", name: "liam@halden.example" }, "Members", { changes: [{ field: "Role", before: null, after: "Editor" }] }),
  ev(ago(5, 1, 0), MARA, "member.invited", "invited", { type: "member", name: "maya@halden.example" }, "Members", { changes: [{ field: "Role", before: null, after: "Admin" }] }),
  ev(ago(9, 6, 20), PRIYA, "role.updated", "changed permissions of", { type: "role", name: "Billing manager" }, "Roles", { changes: [{ field: "Audit log", before: null, after: "View" }] }),
  ev(ago(22, 2, 0), JONAS, "member.suspended", "suspended", { type: "member", name: "Zoë Lambert" }, "Members", { changes: [{ field: "Status", before: "Active", after: "Suspended" }] }),
  ev(ago(31, 4, 40), MARA, "member.suspended", "suspended", { type: "member", name: "Elias Novak" }, "Members", { changes: [{ field: "Status", before: "Active", after: "Suspended" }] }),
];
