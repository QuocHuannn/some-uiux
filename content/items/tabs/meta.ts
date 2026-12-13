import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tabs",
  title: "Tabs",
  description: "Switch between views in place: underline, pill and button styles, a sidebar-style vertical list, icons and counts, and a sliding indicator. Arrow keys move.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "Run logs and output",
    "Settings sections",
    "Ticket views",
    "Agent trace modes"
  ],
  examples: [
    {
      title: "Tabs",
      controls: [
        "Variant",
        "Underline Pill Button",
        "Size",
        "Small Medium",
        "Activation",
        "Automatic Manual"
      ],
      registry: [
        "tabs"
      ],
    },
    {
      title: "Links",
      controls: [],
      registry: [
        "tabs"
      ],
    }
  ],
  registry: [
    "tabs"
  ],
  props: [
    {
      rows: [
        {
          name: "Tabs.value / defaultValue",
          type: "string",
          description: "Controlled or uncontrolled selected tab."
        },
        {
          name: "Tabs.onValueChange",
          type: "(value: string) => void",
          description: "Called when a different tab is selected."
        },
        {
          name: "Tabs.variant",
          type: "\"underline\" | \"pill\" | \"button\"",
          default: "\"underline\"",
          description: "A line under the active tab, a raised pill on a muted track, or joined bordered segments. The indicator slides between tabs (transform, ease-out; off with reduced motion)."
        },
        {
          name: "Tabs.size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "Underline 32 / 36px, pill 24 / 28px (+ track), button 28 / 32px."
        },
        {
          name: "Tabs.orientation",
          type: "\"horizontal\" | \"vertical\"",
          default: "\"horizontal\"",
          description: "Vertical puts the list beside the panels like a sidebar; ↑ ↓ move, aria-orientation is set."
        },
        {
          name: "Tabs.activationMode",
          type: "\"automatic\" | \"manual\"",
          default: "\"automatic\"",
          description: "Automatic: arrows move focus and select. Manual: arrows move focus; Enter or Space selects."
        },
        {
          name: "Tabs.fullWidth",
          type: "boolean",
          default: "false",
          description: "Horizontal tabs share the full width equally."
        },
        {
          name: "Tabs.links",
          type: "boolean",
          default: "false",
          description: "Link mode for tabs that are routes. Triggers with an href render as links (Ctrl or Cmd click opens a new tab), the list is a nav landmark named by TabsList's aria-label, the current link has aria-current=\"page\", and there is no tablist, tab role or arrow roving."
        },
        {
          name: "TabsList",
          type: "{ aria-label | aria-labelledby, variant?, size?, fullWidth?, flush?, className? }",
          description: "Names the tablist; can override Tabs' look. Scrolls sideways when tabs don't fit, fading the clipped edges; the selected tab is kept in view."
        },
        {
          name: "TabsTrigger",
          type: "{ value, children, icon?, badge?, disabled?, href?, onClick?, className? }",
          description: "One tab. badge shows a count or short text after the label and is read as part of its name. Disabled tabs are skipped by the arrows."
        },
        {
          name: "TabsContent",
          type: "{ value, children, keepMounted?, className? }",
          description: "The panel for that value, linked to its tab. keepMounted keeps it in the DOM (hidden) so its state survives."
        },
        {
          name: "Keys",
          type: "← → (↑ ↓ vertical), Home, End",
          description: "Wrap around and skip disabled tabs. Only the selected tab is in the Tab order."
        }
      ]
    }
  ],
  handles: [
    "Builds Tabs, TabsList, TabsTrigger and TabsPanel parts in three looks through variant: underline, pill and button.",
    "Moves with the arrow keys for the orientation (Left and Right, or Up and Down when vertical, mirrored in right-to-left text), plus Home and End, skipping disabled tabs.",
    "Selects as focus moves in automatic activation, or only on Enter and Space in manual, set by activationMode.",
    "Slides one indicator between tabs, measured from the real tab boxes, and re-measures when a tab resizes.",
    "Scrolls a long horizontal list, fades the clipped ends with a mask, and brings the selected tab back into view.",
    "Adds an icon and a badge count to a trigger, and keepMounted holds a hidden panel in the DOM so its state survives."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The indicator sits on the selected tab with no slide",
      timing: "none"
    },
    {
      state: "Selection changes",
      moves: "The indicator slides and resizes to the new tab",
      timing: "180ms, ease out"
    },
    {
      state: "Tab hover",
      moves: "The tab text colour changes",
      timing: "120ms, ease out"
    },
    {
      state: "Panel switch",
      moves: "The old panel is hidden and the new one shows at once",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The indicator jumps to the new tab",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "badge",
      title: "Badge",
      note: "Pairs with it: the badge prop on a trigger takes a count, or a Badge for a status."
    },
    {
      slug: "sheet",
      title: "Sheet",
      note: "Pairs with it: put Tabs inside a Sheet to split a detail panel into sections."
    },
    {
      slug: "data-table",
      title: "Data table",
      note: "Pairs with it: tabs above a table switch the filter view of the same rows."
    }
  ],
  notes: [],
  whenToUse: [
    "Switching between panels of related content on one page."
  ],
  whenNotToUse: [
    "A view or mode switch without panels: use [Segmented Control](/docs/segmented-control).",
    "Steps that must happen in order: use [Stepper](/docs/stepper)."
  ]
};

export default meta;
