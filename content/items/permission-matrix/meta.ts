import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "permission-matrix",
  title: "Permission Matrix",
  description: "Edit what a role can do. Permissions sit in groups with a header checkbox and a count, dependencies grant and revoke what they need with a note, and a diff under the table feeds your save bar. Compare mode puts other roles beside it.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Custom roles", "Role settings", "Comparing roles", "Access reviews", "Admin consoles"],
  examples: [
    { title: "Permission Matrix", controls: ["Mode", "Edit, Compare, Read-only", "Cells you cannot grant", "Reset"], registry: ["permission-matrix"] },
    { title: "Compare roles", controls: [], registry: ["permission-matrix"] },
    { title: "A built-in role, read-only", controls: [], registry: ["permission-matrix"] },
    { title: "Cells you cannot grant", controls: [], registry: ["permission-matrix"] },
  ],
  registry: ["permission-matrix", "permissions"],
  props: [
    {
      rows: [
        { name: "catalog", type: "PermissionGroup[]", default: "required", description: "Groups of { id, label, description?, dependsOn? }. dependsOn lists ids a permission needs; unknown ids are skipped and cycles are safe." },
        { name: "value", type: "PermissionId[]", default: "required", description: "The edited role's set. Controlled." },
        { name: "onValueChange", type: "(next, change) => void", description: "next is the new set. change is { toggled, granted, alsoGranted, alsoRevoked }: toggled is the permission id, the group id for a group checkbox, or the role id for Start from." },
        { name: "baseline", type: "PermissionId[]", default: "first value that is not empty", description: "The saved set, for the row tints, the diff and dirty. Pass [] for a new role that your page can prefill." },
        { name: "onDirtyChange", type: "(dirty) => void", description: "Called when the set starts or stops differing from baseline." },
        { name: "readOnly / readOnlyReason", type: "boolean / string", default: "false", description: "Marks instead of checkboxes, a lock in the header and the reason above the table. Start from is hidden." },
        { name: "isDisabled", type: "(id) => string | false", description: "The reason a cell cannot change, shown in its tooltip." },
        { name: "compare", type: "Role[]", description: "Other roles as read-only columns after the edited one, with sticky names and header. Set --pm-max-h for the scroll height (70vh)." },
        { name: "editingLabel", type: "string", default: "\"This role\"", description: "The edited column's header, also used in every cell label: \"Read issues for QA Lead\"." },
        { name: "startFrom", type: "Role[]", description: "Roles to copy from. Empty or omitted hides the menu." },
        { name: "search / onSearchChange", type: "string / (q) => void", description: "Control the filter from outside; uncontrolled by default." },
        { name: "defaultOpenGroups", type: "string[]", default: "all", description: "Groups open at first. Searching opens every group with a match." },
        { name: "showDiff", type: "boolean", default: "true", description: "The +N, -M summary with the changed permissions under the table." },
        { name: "className", type: "string", description: "On the outer element." },
      ],
    },
  ],
  handles: [
    "Lists permissions in groups that fold, each with a header checkbox that is mixed when part of the group is on and a count such as 3/14.",
    "Follows dependsOn both ways: granting Edit any issue grants Edit own issues, revoking Read issues revokes everything that needs it, and a note under the row says what else changed.",
    "Tints changed rows green or red against the saved set and sums them up under the table (+3 permissions, -1) for the save bar.",
    "Copies another role's set with Start from, searches labels and descriptions, and shows built-in roles read-only with a lock and the reason.",
    "Turns a cell off with its reason in a tooltip, and refuses a toggle whose dependencies would change a cell that is off.",
    "Compares roles side by side: the edited role first, the others as read-only columns, with the first column and the header sticky while you scroll.",
  ],
  states: [
    { state: "Toggle", moves: "The checkbox and the row tint change colour", timing: "120ms, colour only" },
    { state: "Dependency note", moves: "The note under the row folds open, and folds shut on the next toggle without one", timing: "180ms open, 120ms close" },
    { state: "Diff summary", moves: "Folds open on the first change, shut when the set matches the saved one again", timing: "180ms open, 120ms close" },
    { state: "Fold a group", moves: "Rows appear or go at once", timing: "none" },
    { state: "Reduced motion", moves: "Notes and summary appear at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "role-picker", title: "Role Picker", note: "Gives a person one of the roles you edit here." },
    { slug: "member-roles-table", title: "Member Roles Table", note: "Everyone in the workspace with their roles." },
    { slug: "settings-layout", title: "Settings layout", note: "A settings section and save bar around the matrix." },
  ],
  notes: [
    {
      title: "Helpers",
      paragraphs: [
        "The pure helpers ship with it: applyToggle(catalog, value, id, granted) returns the next set with alsoGranted and alsoRevoked, and diffPermissions(before, after) returns { added, removed }. Use them on the server to check a saved set the same way.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "One table with role=\"grid\" and one tab stop. Arrows move between cells, Home and End go to the ends of a row, Ctrl or Cmd with them to the first and last row, PageUp and PageDown jump ten rows.",
        "Space toggles the checkbox under focus, or the role's checkbox when the permission name has focus. Enter or Space on a group name folds it.",
        "Every cell has a label: \"Edit any issue for QA Lead\", and in compare mode \"Edit any issue for Viewer: not granted\".",
        "What a toggle also changed is read out once by a polite live region; changed rows say \"added, not saved\" or \"removed, not saved\".",
        "A cell that cannot change keeps focus with aria-disabled, so its reason can be read.",
      ],
    },
  ],
  whenToUse: [
    "Editing a custom role's permissions with dependencies, a diff and a save bar.",
    "Comparing what several roles can do side by side, or showing a built-in role read-only.",
  ],
  whenNotToUse: [
    "Giving a person a role: use [Role Picker](/docs/role-picker).",
    "A handful of on and off settings: use [Settings layout](/docs/settings-layout).",
  ],
};

export default meta;
