import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "menu",
  title: "Menu",
  description: "Actions and choices that drop from a trigger or open on right-click: sections, shortcuts, single choice, multi-select, switch rows, links and submenus - all by keyboard.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Run actions",
    "Context menu on rows",
    "Single-choice picker",
    "Settings toggles",
    "Nested commands"
  ],
  examples: [
    {
      title: "Menu",
      controls: [],
      registry: [
        "menu"
      ],
    }
  ],
  registry: [
    "menu"
  ],
  props: [
    {
      rows: [
        {
          name: "trigger",
          type: "ReactElement",
          description: "One element, usually a Button. Gets onClick, onKeyDown, aria-haspopup, aria-expanded, aria-controls and a ref. Enter, Space or ↓ opens at the checked or first row, ↑ at the last."
        },
        {
          name: "items",
          type: "MenuItem[] | MenuSection[]",
          description: "A flat list, or sections with an optional small label and a hairline between them."
        },
        {
          name: "onSelect",
          type: "(item, event) => void",
          description: "Called for enabled leaf rows (rows with submenus open them instead). Closes the whole menu unless the row keeps it open. For links, event.preventDefault() cancels the navigation."
        },
        {
          name: "role",
          type: "\"menu\" | \"listbox\"",
          default: "\"menu\"",
          description: "Use listbox for single-choice pickers: rows become options with aria-selected. Submenus need menu."
        },
        {
          name: "openOn",
          type: "\"click\" | \"contextmenu\"",
          default: "\"click\"",
          description: "contextmenu: right-click on the trigger, or Shift+F10 when it has focus, opens the menu at the pointer. Give the trigger tabIndex={0}."
        },
        {
          name: "align / side",
          type: "\"start\" | \"end\" / \"top\" | \"bottom\" | \"auto\"",
          default: "\"start\" / \"auto\"",
          description: "Auto opens toward the side with more room. Panels stay 8px inside the viewport and follow scroll and resize. Submenus open to the right and flip left."
        },
        {
          name: "width",
          type: "number | \"trigger\"",
          default: "content",
          description: "Content width between 200 and 320px by default."
        },
        {
          name: "header / footer",
          type: "ReactNode",
          description: "Fixed content above / below the scrolling rows."
        },
        {
          name: "className",
          type: "string",
          description: "Extra classes on every panel, the root and its submenus."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Optional control. Escape, Tab, picking and clicking outside all close it."
        }
      ]
    },
    {
      rows: [
        {
          name: "id / label",
          type: "string / ReactNode",
          description: "label is the row text; give textValue when it is not a string, for typeahead."
        },
        {
          name: "description / icon",
          type: "ReactNode",
          description: "A muted second line; a 16px box on the left."
        },
        {
          name: "shortcut / trailing",
          type: "string / ReactNode",
          description: "Right-aligned: muted shortcut text, then any extra (a Badge, a count, ↗)."
        },
        {
          name: "kind",
          type: "\"item\" | \"radio\" | \"checkbox\" | \"switch\"",
          default: "\"item\"",
          description: "radio / checkbox show a check mark when checked (only those rows reserve its column). switch draws a small switch and is a menuitemcheckbox."
        },
        {
          name: "checked",
          type: "boolean",
          description: "For radio, checkbox and switch rows."
        },
        {
          name: "keepOpen",
          type: "boolean",
          default: "checkbox / switch",
          description: "Keep the menu open after picking this row."
        },
        {
          name: "href / target",
          type: "string",
          description: "Render a real <a role=\"menuitem\">: cmd/ctrl/middle-click and the browser context menu work. target=\"_blank\" adds rel=\"noopener noreferrer\"."
        },
        {
          name: "items",
          type: "MenuItem[] | MenuSection[]",
          description: "A submenu: the row shows ›. → / Enter / Space open it and move into it, ← / Escape close it, hovering opens it after a short delay and a diagonal move toward it keeps it open."
        },
        {
          name: "disabled / danger",
          type: "boolean",
          description: "Skipped by the keyboard / red text for destructive rows."
        },
        {
          name: "data-kind",
          type: "attribute",
          description: "Every row carries data-kind (\"item\", \"link\", \"radio\", \"checkbox\", \"switch\", \"submenu\") for styling."
        }
      ]
    }
  ],
  handles: [
    "Opens from the trigger you pass, cloning it with the click and key handlers, aria-haspopup, aria-expanded and aria-controls it needs.",
    "Moves through rows with the arrow keys, Home, End, PageUp and PageDown, skipping disabled rows, and closes on Escape or Tab.",
    "Jumps to a row as you type: the typed text matches the start of a label, and the query resets after 500ms without a key.",
    "Opens a submenu with ArrowRight or after a 100ms hover, closes it with ArrowLeft, and keeps a grace area so a diagonal move toward it does not close it.",
    "Switches to role listbox for single-choice pickers, and supports radio, checkbox and switch rows, with the last two staying open after a pick.",
    "Opens at the pointer with openOn contextmenu on a right-click or Shift+F10, and flips to the side with more room while staying 8px inside the viewport."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
