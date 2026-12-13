import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dropdown",
  title: "Dropdown",
  description: "Ready-made menus on top of Menu: account, row actions and pickers, with avatar, toggle, link and badge rows.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Account menu",
    "Row actions",
    "Model picker",
    "Workspace switcher",
    "Share options"
  ],
  examples: [
    {
      title: "Dropdown",
      controls: [],
      registry: [
        "dropdown"
      ],
    }
  ],
  registry: [
    "dropdown"
  ],
  props: [
    {
      rows: [
        {
          name: "trigger",
          type: "ReactElement",
          description: "Usually DropdownButton, DropdownIconButton or DropdownAvatarButton. Any element that takes a ref and onClick works."
        },
        {
          name: "items",
          type: "DropdownItem[] | DropdownSection[]",
          description: "Menu rows plus the extra kinds below. Sections get an optional label and a hairline between them."
        },
        {
          name: "onSelect",
          type: "(item, event) => void",
          description: "Gets the original row. For links, call event.preventDefault() to stop the navigation."
        },
        {
          name: "header / footer",
          type: "ReactNode",
          description: "Fixed content around the rows. DropdownHeader is a ready-made user card."
        },
        {
          name: "align / side / width",
          type: "\"start\" | \"end\" / \"top\" | \"bottom\" | \"auto\" / number | \"trigger\"",
          default: "\"start\" / \"auto\" / content",
          description: "Passed straight to Menu."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Optional control."
        },
        {
          name: "kind: \"link\"",
          type: "{ href, external? }",
          description: "Navigates in the same tab, or opens a new tab with ↗ when external."
        },
        {
          name: "kind: \"toggle\"",
          type: "{ checked }",
          description: "A switch on the right. The row is a menuitemcheckbox, so the menu stays open."
        },
        {
          name: "avatar",
          type: "{ label, src?, icon? }",
          description: "Leading avatar instead of an icon."
        },
        {
          name: "badge",
          type: "ReactNode",
          description: "Right-aligned extra. A string or number becomes a small Badge."
        }
      ]
    }
  ],
  handles: [
    "Maps its own row kinds (item, radio, checkbox, link and toggle) onto Menu rows, so Menu keeps the keyboard, focus and typeahead.",
    "Renders a link row as a real anchor, adds an arrow glyph when external is set, and lets onSelect call preventDefault to cancel the navigation.",
    "Draws a toggle row as a switch inside a menuitemcheckbox and keeps the menu open while you flip it.",
    "Accepts a leading avatar and a trailing badge on any row, and turns a string or number badge into a small accent Badge.",
    "Ships four triggers: DropdownButton with a chevron that rotates while open, DropdownIconButton with a tooltip, DropdownAvatarButton for accounts, and a DropdownHeader card for the header slot.",
    "Opens a submenu from any row that has an items array, and hands onSelect the original row object instead of the mapped one."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The menu stays closed until the trigger is used",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The panel fades in next to the trigger",
      timing: "120ms, opacity only"
    },
    {
      state: "Chevron",
      moves: "The chevron on DropdownButton and DropdownAvatarButton turns 180 degrees while the menu is open",
      timing: "120ms, ease out"
    },
    {
      state: "Trigger hover",
      moves: "The avatar trigger takes a soft muted background",
      timing: "120ms, ease out"
    },
    {
      state: "Toggle row",
      moves: "The switch thumb slides and the track recolours while the menu stays open",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The panel and the chevron change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "menu",
      title: "Menu",
      note: "Installed with it. Dropdown is a mapping layer over Menu and passes every other prop straight through."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "Installed with it. Row avatars and the account trigger are Avatar at its xs, sm and md sizes."
    },
    {
      slug: "badge",
      title: "Badge",
      note: "Installed with it. Count and plan badges on rows and in the header are Badge."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. DropdownIconButton wraps the more button in a Tooltip."
    }
  ],
  notes: [],
  whenToUse: [
    "Ready-made menus: account menu, row actions, pickers with avatars, toggles and badges."
  ],
  whenNotToUse: [
    "Building your own menu from scratch: use [Menu](/docs/menu).",
    "Choosing a value in a form: use [Select](/docs/select)."
  ]
};

export default meta;
