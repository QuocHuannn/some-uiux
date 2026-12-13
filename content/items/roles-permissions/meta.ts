import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "roles-permissions",
  title: "Roles & Permissions",
  description: "The roles of a workspace and what each may do: a role list and, for the selected role, a permission matrix of resources by actions with tri-state group rows. Edits stay a draft per role until Save, counted in a save bar.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Workspace roles page", "Custom roles in an admin console", "Permission review before an audit", "Role-based access settings"],
  examples: [
    {
      title: "Roles & Permissions",
      controls: ["Save", "Succeeds Fails"],
      registry: ["roles-permissions"],
    },
  ],
  registry: ["roles-permissions"],
  props: [
    {
      rows: [
        {
          name: "defaultRoles",
          type: "Role[]",
          description: "id, name, description?, members, kind (\"system\" | \"custom\"), locked?, grants. grants maps a resource id to the action ids it allows. The block keeps the roles after the first render.",
        },
        {
          name: "resources",
          type: "PermissionResource[]",
          description: "id, label, description?, group, actions (the action ids it offers), sensitive?. Rows with the same group share a heading that ticks the whole group.",
        },
        {
          name: "actions",
          type: "PermissionAction[]",
          default: "View, Create, Edit, Delete",
          description: "The matrix columns, { id, label }. A resource that does not offer an action shows a dash in that column.",
        },
        {
          name: "viewAction",
          type: "string",
          default: "\"view\"",
          description: "The action every other one needs: ticking Edit ticks View, unticking View clears the row.",
        },
        {
          name: "onSave",
          type: "(changed: Role[]) => Promise<{ ok: true; message? } | { ok: false; error } | void>",
          description: "Save pressed with the roles whose grants changed. Return { ok: false, error } or reject to keep the drafts and show the error in the bar.",
        },
        {
          name: "onRolesChange",
          type: "(roles: Role[]) => void",
          description: "The saved roles after a create, rename, duplicate, delete or a successful save.",
        },
        {
          name: "fallbackRoleId",
          type: "string",
          description: "Where members of a deleted role go. Default the editable system role with the fewest permissions; the confirm dialog names it.",
        },
        {
          name: "defaultRoleId / title / description",
          type: "string / ReactNode",
          description: "The role selected first, and the card heading and text.",
        },
        {
          name: "Helpers",
          type: "functions",
          description: "setGrant, setMany, triState, countGrants, diffCount, roleNameError and groupResources are exported for your server code and tests.",
        },
      ],
    },
  ],
  handles: [
    "Lists the roles with their member count and kind; on a phone the list becomes a row of chips that scrolls sideways.",
    "Shows the selected role as a matrix of resources by actions, grouped under headings you can fold one by one or all at once.",
    "Gives every group a tri-state box for all its permissions and one per action column, so you grant Edit on all of Billing in one tick.",
    "Keeps View implied: ticking Create, Edit or Delete ticks View, and unticking View clears the row.",
    "Keeps edits as a draft per role: changed boxes are outlined, the role list marks roles with changes, and the save bar counts them across roles.",
    "Creates a role from scratch or from another role's permissions, renames, duplicates and deletes custom roles with a confirmation that says where the members go.",
    "Locks the Owner role: its boxes stay ticked and a note says to duplicate it instead.",
  ],
  states: [
    { state: "Draft", moves: "The changed box gets an outline, the role a dot, and the save bar rises 4px into place", timing: "180ms ease out" },
    { state: "Saving", moves: "Save spins and the boxes wait; the bar reads the result when it settles", timing: "none" },
    { state: "Save failed", moves: "The error replaces the count in the bar; the drafts stay", timing: "none" },
    { state: "Reduced motion", moves: "The bar and the group chevrons change without moving", timing: "none" },
  ],
  worksWith: [
    { slug: "template-users-admin", title: "Users Admin", note: "The members table where each person gets one of these roles." },
    { slug: "audit-log", title: "Audit Log", note: "Records every permission change with a before and after." },
    { slug: "settings-layout", title: "Settings layout", note: "Put the block in a settings section of its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The matrix is a real table with a caption, column headers for actions and row headers for resources. Group rows use a rowgroup header with a disclosure button (aria-expanded) and native checkboxes that report mixed when part of the group is on.",
        "Every box is named \"Resource: Action\", and a changed box adds \"(changed)\", so the draft is not shown by colour alone. The role list is a set of buttons with aria-current; arrow keys, Home and End move between them. The save bar is a polite live region.",
      ],
    },
  ],
  whenToUse: [
    "An admin page where people define what each role may see and change, with a few system roles and some custom ones.",
    "Reviewing many permissions at once and saving them together, with a clear count of what will change.",
  ],
  whenNotToUse: [
    "One request for one capability from an agent: use [Permission Grant](/docs/permission-grant).",
    "Notification preferences by channel: use [Settings layout](/docs/settings-layout).",
  ],
};

export default meta;
