import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "segmented-control",
  title: "Segmented Control",
  description: "Mutually exclusive options in one row, with a thumb that slides to the choice. Arrow keys move and select.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Switch list or board",
    "Pick a time range",
    "Choose light or dark",
    "Filter runs by status"
  ],
  examples: [
    {
      title: "Segmented Control",
      controls: [],
      registry: [
        "segmented-control"
      ],
    },
    {
      title: "Icon only",
      controls: [],
      registry: [
        "segmented-control"
      ],
    }
  ],
  registry: [
    "segmented-control"
  ],
  props: [
    {
      rows: [
        {
          name: "options",
          type: "{ value, label, icon?, title?, ariaLabel? }[]",
          description: "The choices. For an icon-only segment pass `label: null` with an icon, an `ariaLabel` that names it and a `title` for the hover tooltip."
        },
        {
          name: "value / defaultValue",
          type: "string",
          default: "first option",
          description: "Controlled or uncontrolled."
        },
        {
          name: "onValueChange",
          type: "(value: string) => void",
          description: ""
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: ""
        },
        {
          name: "aria-label",
          type: "string",
          description: "Required: names the radiogroup."
        }
      ]
    }
  ],
  handles: [
    "Lays the options in an equal-width grid with one thumb that sits under the chosen option and moves to the next one.",
    "Works as a radiogroup by default, or as a tablist when you set role and give each option an id and a controls value for its panel.",
    "Moves by keyboard with all four arrows, wrapping at the ends, and Home and End jump to the first and last option and select them.",
    "Keeps one tab stop on the selected option, so Tab enters and leaves the control once instead of walking every segment.",
    "Is controlled with value and onValueChange, or uncontrolled with defaultValue, and falls back to the first option when none is set.",
    "Takes tone accent to fill the thumb from --su-accent, an sm or md size, and a disabled flag that shows the current value but ignores input.",
    "Shows icon-only segments: each option can carry its own accessible name (`ariaLabel`) and a native hover tooltip (`title`)."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The thumb sits under the selected option",
      timing: "none"
    },
    {
      state: "Selection change",
      moves: "The thumb slides to the new option",
      timing: "120ms, ease in-out"
    },
    {
      state: "Label colour",
      moves: "The chosen label turns to full ink and the others stay muted",
      timing: "120ms, ease out"
    },
    {
      state: "Hover",
      moves: "An unselected label brightens",
      timing: "120ms, ease out"
    },
    {
      state: "Disabled",
      moves: "The whole control dims and takes no input",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The thumb jumps to the new option",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "toggle-group",
      title: "Toggle group",
      note: "Pairs with it: use the group when each item is its own pressed state, this when exactly one is chosen."
    },
    {
      slug: "tabs",
      title: "Tabs",
      note: "Covers the same job for page sections; this control with role tablist is the compact version."
    },
    {
      slug: "theme-toggle",
      title: "Theme toggle",
      note: "Pairs with it: a Light, Dark and System choice reads well as three segments."
    }
  ],
  notes: [],
  whenToUse: [
    "Switching between two to five views or modes, one at a time."
  ],
  whenNotToUse: [
    "Content panels with their own focus order: use [Tabs](/docs/tabs).",
    "Several options on at once: use [Toggle Group](/docs/toggle-group)."
  ]
};

export default meta;
