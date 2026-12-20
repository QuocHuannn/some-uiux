import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "popover",
  title: "Popover",
  description: "A floating panel opened by a trigger, for small forms and details. Closes on Escape or a click outside and gives focus back.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Filter panel",
    "Model picker",
    "Share settings",
    "Inline edit form"
  ],
  examples: [
    {
      title: "Popover",
      controls: [],
      registry: [
        "popover"
      ],
    }
  ],
  registry: [
    "popover"
  ],
  props: [
    {
      rows: [
        {
          name: "trigger",
          type: "ReactElement",
          description: "One element that opens it; gets aria-expanded and aria-controls."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Optional control."
        },
        {
          name: "side / align",
          type: "\"top\" | \"bottom\" / \"start\" | \"center\" | \"end\"",
          default: "\"bottom\" / \"start\"",
          description: "Placement next to the trigger."
        },
        {
          name: "aria-label",
          type: "string",
          description: "Names the dialog panel."
        }
      ]
    }
  ],
  handles: [
    "Opens a floating panel from one trigger element that takes onClick and a ref, and wires aria-expanded, aria-controls and aria-haspopup onto it.",
    "Renders the panel in a portal with fixed positioning, flips to the other side when there is no room, and follows side and align.",
    "Closes on Escape, which also keeps an enclosing dialog open, and on a pointer press outside, then returns focus to the trigger.",
    "Treats a Menu, popover, list or picker opened from a control inside it as part of it: choosing a menu row closes only the menu, and Escape closes the innermost panel first.",
    "Moves focus to the first control when the panel is placed, or to the panel itself; focusOnOpen false leaves focus alone for a hover-opened panel.",
    "Keeps the Tab order as if the panel sat right after the trigger: tabbing past its last control closes it and lands on the next element on the page.",
    "Works controlled with open and onOpenChange, and names the dialog through aria-label."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The panel is not mounted until it opens",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The panel fades in once it is placed",
      timing: "120ms, opacity only"
    },
    {
      state: "Close",
      moves: "The panel fades out a little quicker, then unmounts",
      timing: "120ms, opacity only"
    },
    {
      state: "Reduced motion",
      moves: "It appears and unmounts at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "date-picker",
      title: "Date picker",
      note: "Used by it: the calendar panel of the picker is a Popover."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Pairs with it: a Tooltip on the trigger hides itself while the Popover is open."
    },
    {
      slug: "hover-card",
      title: "Hover card",
      note: "Pairs with it: use HoverCard for a preview that opens on rest and takes no focus."
    }
  ],
  notes: [],
  whenToUse: [
    "Extra details or a small form anchored to a control, closing on Escape or an outside click."
  ],
  whenNotToUse: [
    "A short label on hover: use [Tooltip](/docs/tooltip).",
    "Anything that blocks the page: use [Dialog](/docs/dialog)."
  ]
};

export default meta;
