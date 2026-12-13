/** @registry part-of="roles-permissions" */
/**
 * Pure helpers for RolesPermissions: no React. A role's grants are one plain object, resource id to the action ids it
 * allows, so a draft can be compared, counted and saved as JSON.
 */

export interface PermissionAction {
  id: string;
  label: string;
}

export interface PermissionResource {
  id: string;
  label: string;
  description?: string;
  /** Rows with the same group sit under one heading that can be ticked as a whole. */
  group: string;
  /** The actions this resource offers, a subset of the table's action ids. */
  actions: string[];
  /** Reads "Sensitive" next to the name: billing, keys, roles. */
  sensitive?: boolean;
}

/** Resource id to the action ids the role allows. */
export type Grants = Record<string, string[]>;

export interface Role {
  id: string;
  name: string;
  description?: string;
  /** People who hold the role. */
  members: number;
  /** System roles ship with the product and cannot be renamed or deleted; custom roles can. */
  kind: "system" | "custom";
  /** Read-only: every box is shown as it is and cannot change (the Owner role). */
  locked?: boolean;
  grants: Grants;
}

export type TriState = "all" | "some" | "none";

export const DEFAULT_ACTIONS: PermissionAction[] = [
  { id: "view", label: "View" },
  { id: "create", label: "Create" },
  { id: "edit", label: "Edit" },
  { id: "delete", label: "Delete" },
];

export const has = (grants: Grants, resource: string, action: string) => grants[resource]?.includes(action) ?? false;

/**
 * Turns one box on or off. Any action implies `view` (you cannot edit what you cannot see), so turning one on turns
 * view on too, and turning view off clears the rest of the row. Actions the resource does not offer are ignored.
 */
export function setGrant(grants: Grants, resource: PermissionResource, action: string, on: boolean, viewAction = "view"): Grants {
  if (!resource.actions.includes(action)) return grants;
  const current = new Set(grants[resource.id] ?? []);
  if (on) {
    current.add(action);
    if (resource.actions.includes(viewAction)) current.add(viewAction);
  } else if (action === viewAction) {
    current.clear();
  } else {
    current.delete(action);
  }
  return { ...grants, [resource.id]: resource.actions.filter((a) => current.has(a)) };
}

/** The boxes a group (or one action column of it) covers: [resource, action] pairs the resources offer. */
function cells(resources: PermissionResource[], action?: string): [PermissionResource, string][] {
  return resources.flatMap((r) => (action ? (r.actions.includes(action) ? [[r, action] as [PermissionResource, string]] : []) : r.actions.map((a) => [r, a] as [PermissionResource, string])));
}

/** All, some or none of the boxes in these resources are on; `action` narrows to one column. No boxes reads "none". */
export function triState(grants: Grants, resources: PermissionResource[], action?: string): TriState {
  const all = cells(resources, action);
  const on = all.filter(([r, a]) => has(grants, r.id, a)).length;
  return on === 0 ? "none" : on === all.length ? "all" : "some";
}

/** Whether a column offers any box in these resources (a column with none shows a dash in the group row). */
export const offers = (resources: PermissionResource[], action: string) => resources.some((r) => r.actions.includes(action));

/** Turns every box of these resources on or off, or only one action column of them. */
export function setMany(grants: Grants, resources: PermissionResource[], on: boolean, action?: string, viewAction = "view"): Grants {
  let next = grants;
  for (const r of resources) {
    if (action) next = setGrant(next, r, action, on, viewAction);
    else next = { ...next, [r.id]: on ? [...r.actions] : [] };
  }
  return next;
}

/** How many boxes are on, and how many there are, over these resources. */
export function countGrants(grants: Grants, resources: PermissionResource[]): { on: number; total: number } {
  const all = cells(resources);
  return { on: all.filter(([r, a]) => has(grants, r.id, a)).length, total: all.length };
}

/** Boxes that differ between two grant sets. */
export function diffCount(a: Grants, b: Grants, resources: PermissionResource[]): number {
  return cells(resources).filter(([r, act]) => has(a, r.id, act) !== has(b, r.id, act)).length;
}

/** Resources in their group order, the order groups first appear. */
export function groupResources(resources: PermissionResource[]): { group: string; resources: PermissionResource[] }[] {
  const out: { group: string; resources: PermissionResource[] }[] = [];
  for (const r of resources) {
    const g = out.find((x) => x.group === r.group);
    if (g) g.resources.push(r);
    else out.push({ group: r.group, resources: [r] });
  }
  return out;
}

/** Why a role name cannot be used, or null. Names are unique without regard to case. */
export function roleNameError(raw: string, roles: Pick<Role, "id" | "name">[], exceptId?: string): string | null {
  const name = raw.trim();
  if (!name) return "Give the role a name.";
  if (name.length > 32) return "Keep the name to 32 characters or fewer.";
  if (roles.some((r) => r.id !== exceptId && r.name.trim().toLowerCase() === name.toLowerCase())) return `A role called ${name} already exists.`;
  return null;
}

/** A role id from its name that no other role has: "Support lead" gives "support-lead", then "support-lead-2". */
export function roleId(name: string, roles: Pick<Role, "id">[]): string {
  const base = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "role";
  let id = base;
  for (let i = 2; roles.some((r) => r.id === id); i++) id = `${base}-${i}`;
  return id;
}

/** "Admin", "Admin and Viewer", "Admin, Editor and Viewer". */
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
