"use client";

import { useState } from "react";
import { RolesPermissions, type PermissionResource, type Role } from "@/components/ui/some-uiux/roles-permissions/roles-permissions";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Roles & Permissions";

const RESOURCES: PermissionResource[] = [
  { id: "members", group: "People", label: "Members", description: "Invite people, change their role, remove them.", actions: ["view", "create", "edit", "delete"] },
  { id: "teams", group: "People", label: "Teams", description: "Groups of members that share projects.", actions: ["view", "create", "edit", "delete"] },
  { id: "roles", group: "People", label: "Roles", description: "This page: what each role may do.", actions: ["view", "create", "edit", "delete"], sensitive: true },
  { id: "projects", group: "Work", label: "Projects", actions: ["view", "create", "edit", "delete"] },
  { id: "documents", group: "Work", label: "Documents", description: "Files and pages inside projects.", actions: ["view", "create", "edit", "delete"] },
  { id: "comments", group: "Work", label: "Comments", actions: ["view", "create", "edit", "delete"] },
  { id: "plan", group: "Billing", label: "Plan and seats", description: "Change plan, add or remove seats.", actions: ["view", "edit"], sensitive: true },
  { id: "invoices", group: "Billing", label: "Invoices", actions: ["view"] },
  { id: "payment", group: "Billing", label: "Payment methods", actions: ["view", "create", "edit", "delete"], sensitive: true },
  { id: "api-keys", group: "Developers", label: "API keys", description: "Keys that act for the workspace.", actions: ["view", "create", "delete"], sensitive: true },
  { id: "webhooks", group: "Developers", label: "Webhooks", actions: ["view", "create", "edit", "delete"] },
  { id: "audit", group: "Developers", label: "Audit log", description: "Who did what, and when.", actions: ["view"] },
];

const ALL = Object.fromEntries(RESOURCES.map((r) => [r.id, [...r.actions]]));
const VIEW_ALL = Object.fromEntries(RESOURCES.map((r) => [r.id, ["view"]]));

const ROLES: Role[] = [
  { id: "owner", name: "Owner", kind: "system", locked: true, members: 1, description: "Holds the workspace. Can do everything, including deleting it.", grants: ALL },
  {
    id: "admin",
    name: "Admin",
    kind: "system",
    members: 3,
    description: "Runs the workspace day to day.",
    grants: { ...ALL, roles: ["view", "edit"], plan: ["view"], payment: ["view"] },
  },
  {
    id: "editor",
    name: "Editor",
    kind: "system",
    members: 14,
    description: "Creates and edits work, but not people or billing.",
    grants: { members: ["view"], teams: ["view"], projects: ["view", "create", "edit"], documents: ["view", "create", "edit", "delete"], comments: ["view", "create", "edit", "delete"] },
  },
  { id: "viewer", name: "Viewer", kind: "system", members: 22, description: "Reads everything it is shared on.", grants: { projects: ["view"], documents: ["view"], comments: ["view", "create"] } },
  {
    id: "billing",
    name: "Billing manager",
    kind: "custom",
    members: 2,
    description: "Pays the bills and keeps the seats right.",
    grants: { members: ["view"], plan: ["view", "edit"], invoices: ["view"], payment: ["view", "create", "edit", "delete"], audit: ["view"] },
  },
  { id: "auditor", name: "Auditor", kind: "custom", members: 1, description: "Read-only access for a yearly review.", grants: { ...VIEW_ALL } },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function RolesPermissionsExample() {
  const [result, setResult] = useState<"ok" | "error">("ok");
  return (
    <>
      <div className="w-full px-1 py-6 sm:px-0">
        <RolesPermissions
          defaultRoles={ROLES}
          resources={RESOURCES}
          defaultRoleId="editor"
          onSave={async () => {
            await wait(700);
            return result === "ok" ? { ok: true } : { ok: false, error: "Could not save: the server did not answer. Your changes are still here." };
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Save">
            <SegmentedControl
              size="sm"
              aria-label="Save result"
              value={result}
              onValueChange={(v) => setResult(v as "ok" | "error")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
