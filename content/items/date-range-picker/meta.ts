import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "date-range-picker",
  title: "Date Range Picker",
  description: "Pick a range or a single date in a popover: one or two months, presets, keyboard navigation, min/max and disabled days. No date library.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Filter run history",
    "Report date window",
    "Usage period",
    "Compare two weeks"
  ],
  examples: [
    {
      title: "Date Range Picker",
      controls: [],
      registry: [
        "date-range-picker"
      ],
    }
  ],
  registry: [
    "date-range-picker"
  ],
  props: [
    {
      rows: [
        {
          name: "mode",
          type: "\"range\" | \"single\"",
          default: "\"range\"",
          description: "Single keeps one day in value.from."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "{ from, to? } | null",
          default: "null",
          description: "onValueChange gets a complete range (or a day), or null on Clear."
        },
        {
          name: "min / max / isDateDisabled",
          type: "Date / Date / (d) => boolean",
          description: "Days outside can't be picked or reached with the keyboard (min / max)."
        },
        {
          name: "presets",
          type: "boolean | { id, label, range }[]",
          default: "true in range mode",
          description: "Today, Yesterday, Last 7 / 30 days, This / Last month, This year."
        },
        {
          name: "today / timeZone",
          type: "Date / string",
          default: "the clock / the visitor's zone",
          description: "Which day counts as today for the mark and the default presets: the clock in an IANA zone (\"Asia/Tokyo\"), or a day you pass. Dates stay plain calendar days."
        },
        {
          name: "months",
          type: "1 | 2",
          default: "2 from 640px, else 1",
          description: "Months side by side."
        },
        {
          name: "weekStartsOn / locale",
          type: "number / string",
          default: "1 / browser",
          description: "Names and formats come from Intl.DateTimeFormat; no date library."
        },
        {
          name: "size / invalid / disabled / clearable",
          type: "…",
          default: "\"md\" / false / false / true",
          description: "Same field look and sizes as Input; works inside Field."
        }
      ]
    }
  ],
  handles: [
    "Opens one or two months in a popover and picks a range, or a single day when mode is single.",
    "Shows two months side by side from 640px wide and one below, unless you force months to 1 or 2.",
    "Offers presets beside the grid (Today, Yesterday, Last 7 days, Last 30 days, This month, Last month, This year), and highlights the one that matches the draft.",
    "Keeps a draft while the panel is open and only calls onValueChange for a complete range, so a start with no end is discarded on close.",
    "Writes the range with Intl formatRange, and the footer reads \"pick an end date\" until the second click lands.",
    "Clamps a preset to min and max, disables ones fully outside them, and greys days that isDateDisabled rejects."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The trigger paints with its range or placeholder",
      timing: "none"
    },
    {
      state: "Panel opens",
      moves: "The panel fades in under the trigger",
      timing: "120ms, opacity only"
    },
    {
      state: "Start picked",
      moves: "The footer asks for an end date; the range is not committed yet",
      timing: "none, at once"
    },
    {
      state: "Preset hover",
      moves: "The preset row background changes",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The panel appears and leaves at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "calendar",
      title: "Calendar",
      note: "Installed with it. The grid is Calendar in range mode with the months prop."
    },
    {
      slug: "popover",
      title: "Popover",
      note: "Installed with it. The panel is a Popover that closes on Escape and returns focus to the trigger."
    },
    {
      slug: "date-picker",
      title: "Date picker",
      note: "Pairs with it: use it for a single date that can also carry a time."
    }
  ],
  notes: [],
  whenToUse: [
    "Choosing a date or a range with presets, min and max dates and disabled days."
  ],
  whenNotToUse: [
    "A date the user knows by heart, such as a birthday: typed fields are faster: use [Input](/docs/input)."
  ]
};

export default meta;
