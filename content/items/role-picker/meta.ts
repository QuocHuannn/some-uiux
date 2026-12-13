import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "role-picker",
  title: "Role Picker",
  description: "Choose a single role. Built-in roles are listed before custom ones, and each one carries a short line about what it allows and how many people have it. Roles you are not allowed to hand out stay visible, greyed out, with the reason.",
  section: "Components",
  category: "Forms",
  usedFor: ["Member rows", "Invite forms", "Project access", "Share dialogs", "Admin tables"],
  examples: [
    {
      title: "Role Picker",
      controls: ["Size", "Sm Md", "Can give Admin None entry"],
      registry: ["role-picker"],
    },
    {
      title: "In a table row",
      controls: [],
      registry: ["role-picker"],
    },
    {
      title: "In an invite form",
      controls: [],
      registry: ["role-picker"],
    }
  ],
  registry: ["role-picker"],
  props: [
    {
      rows: [
        { name: "roles", type: "Role[]", description: "Required. { id, name, description?, builtIn?, memberCount?, permissions?, disabled?, disabledReason? }." },
        { name: "value / onValueChange", type: "string | null / (id | null) => void", description: "Required. The chosen role id; null means the none entry, or no choice yet." },
        { name: "noneOption", type: "{ label, description? }", description: "Adds a first entry that sets null, such as No project role." },
        { name: "catalog", type: "PermissionGroup[]", description: "Lets each role's second line be written from its permissions, like \"Edit any issue, Manage labels +3\"." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "sm is 28px tall and 160px wide for table rows; md is 32px and fills its container for forms." },
        { name: "disabled", type: "boolean", default: "false", description: "Turns off the whole field." },
        { name: "placeholder", type: "string", default: "\"Pick a role\"", description: "Shown while nothing is chosen." },
        { name: "aria-label", type: "string", description: "Name it for what it sets, for example \"Project role for Rui Matos\". Also titles the phone sheet." },
        { name: "className", type: "string", description: "Applied to the field." }
      ]
    }
  ],
  handles: [
    "Puts built-in roles first and custom roles after, with small group headers when both are present.",
    "Gives every role a second line: its strongest permissions from the catalog, or its description, plus its member count.",
    "Keeps roles you cannot assign in the list, disabled, with the reason read out as part of the option.",
    "Offers an optional first entry that sets null, and turns on search once there are seven or more entries."
  ],
  states: [
    { state: "Open", moves: "The list fades in below the field", timing: "120ms ease out" },
    { state: "Pick", moves: "The field shows the role straight away", timing: "none" },
    { state: "Reduced motion", moves: "The list appears at once", timing: "0ms" }
  ],
  worksWith: [
    { slug: "combobox", title: "Combobox", note: "The field and list underneath it." },
    { slug: "roles-permissions", title: "Roles & Permissions", note: "Where roles get their permissions." }
  ],
  notes: [],
  whenToUse: [
    "Assigning one role to a person in a member row, an invite form or a share dialog.",
    "A project-level role that can fall back to the workspace role through a none entry."
  ],
  whenNotToUse: [
    "Changing what a role is allowed to do: use [Roles & Permissions](/docs/roles-permissions).",
    "Picking several values or plain options: use [Combobox](/docs/combobox)."
  ]
};

export default meta;
