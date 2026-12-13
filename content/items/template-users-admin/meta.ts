import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-users-admin",
  title: "Users Admin",
  description: "The people side of an admin console on the App Shell: a members table with saved views, filter chips, inline role edit, bulk actions with Undo, an invite dialog, a member sheet and CSV export, plus Roles & Permissions and an Audit Log that records every change.",
  section: "Templates",
  category: "Admin apps",
  usedFor: ["Workspace members page", "User management in an admin console", "Seats and invitations", "Access review with an audit trail"],
  examples: [
    {
      title: "Users Admin",
      controls: [],
      registry: ["template-users-admin"],
    },
  ],
  registry: ["template-users-admin"],
  props: [
    {
      rows: [
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls.",
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "For a page shown inside another page: no second main or aside landmark.",
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the shell's landmark names so several previews on one page stay unique.",
        },
        {
          name: "Data",
          type: "users-admin-data.ts",
          description: "MEMBERS, ROLES, RESOURCES, EVENTS, TEAMS and SEAT_LIMIT for a fictional workspace, timed against a fixed NOW. Replace them, and the handlers in users-admin.tsx (setRole, setStatus, remove, invite, exportCsv), with calls to your API.",
        },
      ],
    },
  ],
  handles: [
    "Lists members with their role, status, team, two-step sign-in and last activity, sorted by any column, ten to a page, with a Columns menu and density switch; on a phone the less useful columns start hidden.",
    "Keeps saved views as tabs with live counts: All, Admins, Invited, Suspended, and any search plus filters you save as your own view, which you can delete again.",
    "Filters by role, status and team with filter chips, and searches name, email and team.",
    "Changes a role right in the row; the owner and you are locked with a reason, and every change says what happened in a toast with Undo.",
    "Acts on a selection: change role, suspend, export or remove, with Undo for removal, and keeps the seat count honest (reactivating past the seat limit is refused).",
    "Invites several people at once with a role, a team and a note, checks every address and says how many seats are free.",
    "Opens a member in a sheet: role and team you can change, two-step status with a reminder, dates, recent changes, and suspend, remove or resend.",
    "Exports what the table shows, or the selection, as CSV, and records every change in the Audit Log view; Roles holds the Roles & Permissions block with live member counts.",
  ],
  states: [
    { state: "Select rows", moves: "The action bar rises from the bottom of the table and its count rolls", timing: "180ms ease out" },
    { state: "Change with Undo", moves: "A toast rises bottom right with Undo; it stays while hovered", timing: "180ms ease out, 4.5–6s" },
    { state: "Open a member", moves: "The sheet slides in from the right; Escape or the backdrop closes it", timing: "200ms ease out" },
    { state: "Reduced motion", moves: "Bars, toasts and the sheet appear without moving", timing: "none" },
  ],
  worksWith: [
    { slug: "data-table", title: "Data table", note: "The members table: filter bar, selection, bulk bar and paging." },
    { slug: "roles-permissions", title: "Roles & Permissions", note: "The Roles view, fed live member counts." },
    { slug: "audit-log", title: "Audit Log", note: "The Audit log view, with every change made on the page." },
    { slug: "app-shell", title: "App Shell", note: "The frame: sidebar with counts and a seats meter, topbar and breadcrumb." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each member's name is a button that opens the sheet, so the row needs no click handler to be reachable. The role select, the row menu and the checkbox are named after the person.",
        "Saved views are tabs with counts in their names; the table's count and the toasts are polite live regions, and Escape clears the selection, closes the sheet or a dialog.",
      ],
    },
  ],
  whenToUse: [
    "An admin console where someone manages who is in a workspace, what role they hold and what they changed.",
    "A starting point for a B2B product's members, roles and audit pages in one place.",
  ],
  whenNotToUse: [
    "A simple team list inside account settings: use [Settings layout](/docs/settings-layout) and its team section.",
    "A CRM list of contacts and deals: use [CRM](/docs/template-crm).",
  ],
};

export default meta;
