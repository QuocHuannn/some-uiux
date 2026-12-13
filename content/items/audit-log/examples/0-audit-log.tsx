"use client";

import { useState } from "react";
import { AuditLog, type AuditActor, type AuditEvent } from "@/components/ui/some-uiux/audit-log/audit-log";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Audit Log";

/** A fixed clock so the demo reads the same everywhere: Friday, December 4, 2026, 15:20 UTC. */
const NOW = Date.UTC(2026, 11, 4, 15, 20);
const ago = (d: number, h: number, m = 0) => NOW - ((d * 24 + h) * 60 + m) * 60_000;

const MARA: AuditActor = { id: "mara", name: "Mara Lindqvist", kind: "person", email: "mara@halden.example" };
const JONAS: AuditActor = { id: "jonas", name: "Jonas Berg", kind: "person", email: "jonas@halden.example" };
const PRIYA: AuditActor = { id: "priya", name: "Priya Raman", kind: "person", email: "priya@halden.example" };
const TOMAS: AuditActor = { id: "tomas", name: "Tomás Ruiz", kind: "person", email: "tomas@halden.example" };
const INES: AuditActor = { id: "ines", name: "Ines Duarte", kind: "person", email: "ines@halden.example" };
const DEPLOY: AuditActor = { id: "deploy-key", name: "Deploy key", kind: "api-key" };
const SYSTEM: AuditActor = { id: "system", name: "Halden", kind: "system" };

const WEB = "Browser on macOS";
let seq = 0;
const ev = (at: number, actor: AuditActor, action: string, verb: string, target: AuditEvent["target"], category: string, more: Partial<AuditEvent> = {}): AuditEvent => ({
  id: `ev-${++seq}`,
  at,
  actor,
  action,
  verb,
  target,
  category,
  ip: actor.kind === "person" ? "203.0.113.24" : actor.kind === "api-key" ? "198.51.100.7" : undefined,
  location: actor.kind === "person" ? "Lisbon, PT" : undefined,
  userAgent: actor.kind === "person" ? WEB : actor.kind === "api-key" ? "halden-cli/2.4" : undefined,
  requestId: `req_${(9_041_337 + seq * 7_919).toString(36)}`,
  ...more,
});

const EVENTS: AuditEvent[] = [
  ev(ago(0, 0, 12), MARA, "member.role_changed", "changed the role of", { type: "member", name: "Jonas Berg" }, "Members", { changes: [{ field: "Role", before: "Editor", after: "Admin" }] }),
  ev(ago(0, 0, 41), PRIYA, "role.updated", "changed permissions of", { type: "role", name: "Billing manager" }, "Roles", {
    changes: [
      { field: "Payment methods", before: "View", after: "View, Create, Edit, Delete" },
      { field: "Audit log", before: null, after: "View" },
    ],
  }),
  ev(ago(0, 1, 5), DEPLOY, "api_key.used", "deployed with", { type: "environment", name: "production" }, "Developers", { changes: [{ field: "Release", before: "v2.18.3", after: "v2.19.0" }] }),
  ev(ago(0, 2, 30), { ...TOMAS }, "session.sign_in_failed", "could not sign in to", { name: "the workspace" }, "Security", { outcome: "failure", ip: "192.0.2.80", location: "Unknown location", changes: [{ field: "Reason", before: null, after: "Wrong password, 3rd attempt" }] }),
  ev(ago(0, 3, 2), MARA, "member.invited", "invited", { type: "member", name: "dana.okafor@halden.example" }, "Members", { changes: [{ field: "Role", before: null, after: "Viewer" }] }),
  ev(ago(0, 5, 48), INES, "webhook.updated", "edited the webhook", { name: "Order events" }, "Developers", { changes: [{ field: "URL", before: "https://hooks.halden.example/v1/orders", after: "https://hooks.halden.example/v2/orders" }, { field: "Events", before: "order.created", after: "order.created, order.refunded" }] }),
  ev(ago(1, 1, 15), JONAS, "project.deleted", "deleted the project", { name: "Spring launch (draft)" }, "Work", { changes: [{ field: "Project", before: "Spring launch (draft)", after: null }] }),
  ev(ago(1, 3, 40), SYSTEM, "billing.invoice_paid", "collected payment for", { type: "invoice", name: "INV-2026-0112" }, "Billing", { changes: [{ field: "Status", before: "Open", after: "Paid" }, { field: "Amount", before: null, after: "$1,284.00" }] }),
  ev(ago(1, 4, 5), PRIYA, "member.removed", "removed", { type: "member", name: "Leo Hartmann" }, "Members", { changes: [{ field: "Role", before: "Editor", after: null }, { field: "Seats in use", before: "24", after: "23" }] }),
  ev(ago(1, 6, 22), MARA, "settings.updated", "turned on", { name: "two-step sign-in for everyone" }, "Security", { changes: [{ field: "Two-step sign-in", before: "Optional", after: "Required" }] }),
  ev(ago(2, 2, 10), TOMAS, "document.shared", "shared", { type: "document", name: "Q4 hiring plan" }, "Work", { changes: [{ field: "Access", before: "Only invited people", after: "Anyone in Halden" }] }),
  ev(ago(2, 5, 0), INES, "api_key.created", "created the API key", { name: "Analytics export" }, "Developers", { changes: [{ field: "Scopes", before: null, after: "read:orders, read:customers" }, { field: "Expires", before: null, after: "Mar 4, 2027" }] }),
  ev(ago(3, 0, 30), MARA, "billing.plan_changed", "changed the plan to", { name: "Business, yearly" }, "Billing", { changes: [{ field: "Plan", before: "Team, monthly", after: "Business, yearly" }, { field: "Seats", before: "20", after: "25" }] }),
  ev(ago(3, 4, 12), JONAS, "member.role_changed", "changed the role of", { type: "member", name: "Ines Duarte" }, "Members", { changes: [{ field: "Role", before: "Viewer", after: "Editor" }] }),
  ev(ago(4, 1, 45), SYSTEM, "api_key.expired", "expired the API key", { name: "Legacy importer" }, "Developers", { changes: [{ field: "Status", before: "Active", after: "Expired" }] }),
  ev(ago(4, 7, 3), PRIYA, "role.created", "created the role", { name: "Auditor" }, "Roles", { changes: [{ field: "Permissions", before: null, after: "View on every resource" }] }),
  ev(ago(5, 2, 20), TOMAS, "session.sign_in", "signed in from", { name: "a new device" }, "Security", { userAgent: "Phone app on iOS" }),
  ev(ago(6, 3, 50), MARA, "domain.verified", "verified the domain", { name: "halden.example" }, "Security", { changes: [{ field: "Status", before: "Pending", after: "Verified" }] }),
  ev(ago(8, 1, 5), DEPLOY, "api_key.used", "deployed with", { type: "environment", name: "staging" }, "Developers", { changes: [{ field: "Release", before: "v2.18.2", after: "v2.18.3" }] }),
  ev(ago(9, 5, 0), INES, "member.invited", "invited", { type: "member", name: "kofi.mensah@halden.example" }, "Members", { changes: [{ field: "Role", before: null, after: "Editor" }] }),
  ev(ago(11, 2, 0), JONAS, "payment_method.updated", "updated the card on file for", { name: "the workspace" }, "Billing", { changes: [{ field: "Card", before: "Card ending 4242, expires 01/27", after: "Card ending 4444, expires 09/29" }] }),
  ev(ago(14, 6, 30), PRIYA, "team.created", "created the team", { name: "Field research" }, "Members"),
  ev(ago(18, 3, 15), MARA, "settings.updated", "renamed the workspace to", { name: "Halden" }, "Workspace", { changes: [{ field: "Name", before: "Halden Studio", after: "Halden" }] }),
  ev(ago(23, 4, 0), SYSTEM, "billing.invoice_paid", "collected payment for", { type: "invoice", name: "INV-2026-0101" }, "Billing", { changes: [{ field: "Status", before: "Open", after: "Paid" }, { field: "Amount", before: null, after: "$1,180.00" }] }),
  ev(ago(27, 2, 45), TOMAS, "session.sign_in_failed", "could not sign in to", { name: "the workspace" }, "Security", { outcome: "failure", ip: "192.0.2.80", location: "Unknown location", changes: [{ field: "Reason", before: null, after: "Two-step code expired" }] }),
  ev(ago(41, 1, 0), MARA, "workspace.created", "created the workspace", { name: "Halden Studio" }, "Workspace"),
];

type Data = "events" | "empty" | "loading";

export default function AuditLogExample() {
  const [data, setData] = useState<Data>("events");
  return (
    <>
      <div className="w-full px-1 py-6 sm:px-0">
        <AuditLog key={data} events={data === "events" ? EVENTS : []} loading={data === "loading"} now={NOW} pageSize={12} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              size="sm"
              aria-label="Data"
              value={data}
              onValueChange={(v) => setData(v as Data)}
              options={[
                { value: "events", label: "Events" },
                { value: "empty", label: "Empty" },
                { value: "loading", label: "Loading" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
