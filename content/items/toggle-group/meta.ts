import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "toggle-group",
  title: "Toggle Group",
  description: "Buttons that stay pressed: one on its own, or a toolbar group where one or several can be on at a time.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Text formatting",
    "Alignment buttons",
    "View mode switch",
    "Filter by tag"
  ],
  examples: [
    {
      title: "Toggle Group",
      controls: [],
      registry: [
        "toggle-group"
      ],
    }
  ],
  registry: [
    "toggle-group"
  ],
  props: [
    {
      rows: [
        {
          name: "type",
          type: "\"single\" | \"multiple\"",
          description: "single: value is string | null (at most one pressed). multiple: value is string[]."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string | null  ·  string[]",
          default: "null / []",
          description: "Pressed items, controlled or not."
        },
        {
          name: "required",
          type: "boolean",
          default: "false",
          description: "Single only: pressing the pressed item keeps it pressed."
        },
        {
          name: "aria-label",
          type: "string",
          description: "Required name of the toolbar (role=\"toolbar\", aria-orientation)."
        },
        {
          name: "options",
          type: "{ value, label?, icon?, disabled?, tooltip?, aria-label? }[]",
          description: "Items as data. Icon-only items use tooltip as their name when there's no aria-label."
        },
        {
          name: "children",
          type: "<ToggleGroupItem value icon? tooltip? disabled?>",
          description: "Or items as direct children."
        },
        {
          name: "variant",
          type: "\"outline\" | \"ghost\"",
          default: "\"outline\"",
          description: "Outline: card segments with hairlines. Ghost: quiet toggles (in a light tray when attached)."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "28 or 32px high (taller on touch screens)."
        },
        {
          name: "attached",
          type: "boolean",
          default: "true",
          description: "Joined segments, or separate toggles with a small gap."
        },
        {
          name: "orientation",
          type: "\"horizontal\" | \"vertical\"",
          default: "\"horizontal\"",
          description: "Also picks the arrow keys: ← → or ↑ ↓."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Disables every item."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "One tab stop. Arrows / Home / End move focus (skipping disabled, wrapping); Space or Enter presses. Arrows never change the value."
        },
        {
          name: "Toggle.pressed / defaultPressed / onPressedChange",
          type: "boolean",
          default: "false",
          description: "aria-pressed state, controlled or not."
        },
        {
          name: "Toggle.icon / variant / size / tooltip",
          type: "ReactNode / variant / size / ReactNode",
          default: "- / \"ghost\" / \"md\"",
          description: "Without children it's square; give it an aria-label."
        }
      ]
    }
  ],
  handles: [
    "Renders independent aria-pressed buttons inside a role toolbar, from an options array or from ToggleGroupItem children.",
    "Runs in single mode, which swaps the pressed item and clears it on a second press unless required, or in multiple mode, which toggles each item.",
    "Gives the group one tab stop, moves focus with the arrows that match the orientation plus Home and End, and skips disabled items.",
    "Joins items into one segmented outline with shared hairlines by default, or spaces them with attached set to false, horizontally or vertically.",
    "Uses an item tooltip as the accessible name of an icon-only item when no aria-label is given.",
    "Exports a standalone Toggle for a single pin or mute button, plus the helpers nextPressed and rovingTarget for tests."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Pressed items paint in their pressed look",
      timing: "none"
    },
    {
      state: "Press",
      moves: "The item gains a soft tint, a firmer ring and full ink; the previous item in single mode returns to muted",
      timing: "120ms, ease out"
    },
    {
      state: "Hover",
      moves: "An unpressed item takes a faint background and full ink",
      timing: "120ms, ease out"
    },
    {
      state: "Roving focus",
      moves: "Focus moves to the next enabled item and the ring follows it",
      timing: "none, at once"
    },
    {
      state: "Disabled",
      moves: "The item dims and ignores the pointer",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "Colour changes land at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. An item's tooltip prop wraps the button in a Tooltip."
    },
    {
      slug: "segmented-control",
      title: "Segmented control",
      note: "Pairs with it: that control is for one exclusive choice with a sliding thumb, this group is for pressed states."
    },
    {
      slug: "button",
      title: "Button",
      note: "Sits beside it in a toolbar; Toggle uses the same 32 and 28px heights as Button."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
