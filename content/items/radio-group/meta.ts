import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "radio-group",
  title: "Radio Group",
  description: "One choice from a few visible options. Arrow keys move and select; a card variant for richer choices.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Choose a plan",
    "Pick a run mode",
    "Select an environment",
    "Set an approval policy"
  ],
  examples: [
    {
      title: "Radio Group",
      controls: [],
      registry: [
        "radio-group"
      ],
    }
  ],
  registry: [
    "radio-group"
  ],
  props: [
    {
      rows: [
        {
          name: "options",
          type: "{ value, label, description?, disabled? }[]",
          description: "The choices, in order."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string / string / (v) => void",
          description: "The chosen value, controlled or not."
        },
        {
          name: "legend / aria-label",
          type: "ReactNode / string",
          description: "Name of the group: a visible legend, or aria-label without one."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "Muted line under the legend."
        },
        {
          name: "orientation",
          type: "\"vertical\" | \"horizontal\"",
          default: "\"vertical\"",
          description: "Layout. The arrow keys work both ways in either."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "14 or 16px circle, with matching text."
        },
        {
          name: "variant",
          type: "\"default\" | \"card\"",
          default: "\"default\"",
          description: "Card: each option is a bordered row that lights up when selected."
        },
        {
          name: "name",
          type: "string",
          description: "Adds a hidden input so the value is submitted with a form."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Disables every option."
        }
      ]
    }
  ],
  handles: [
    "Renders each option as a button with role radio inside a role radiogroup, so one choice from a short list is announced as one set.",
    "Gives Tab a single stop on the selected option, or on the first enabled one when nothing is selected.",
    "Moves and selects with the arrow keys, wrapping around and skipping disabled options, and Home and End jump to the ends; Space selects the focused option.",
    "Shows a muted description under each label, and a legend and a description for the whole group, wired through aria-labelledby and aria-describedby.",
    "Turns options into bordered card rows with variant card, which light up with a primary ring when selected and stretch across a horizontal row.",
    "Submits the selected value through a hidden input when name is set, and a disabled prop on the group disables every option."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The selected dot paints as it is",
      timing: "none"
    },
    {
      state: "Select",
      moves: "The circle fills with the primary colour and the inner dot scales in from 90% while it fades in",
      timing: "180ms, ease out"
    },
    {
      state: "Deselect",
      moves: "The circle returns to an empty ring and the dot fades out",
      timing: "120ms, ease out"
    },
    {
      state: "Card selected",
      moves: "The row takes a primary ring and a faint tint",
      timing: "120ms, ease out"
    },
    {
      state: "Card hover",
      moves: "An unselected card gains a muted background",
      timing: "120ms, ease out"
    },
    {
      state: "Disabled option",
      moves: "The option dims and ignores the pointer and the arrow keys",
      timing: "none, at once"
    }
  ],
  worksWith: [
    {
      slug: "segmented-control",
      title: "Segmented control",
      note: "Pairs with it: use segments for two or three short options on one line, radios when options need descriptions."
    },
    {
      slug: "checkbox",
      title: "Checkbox",
      note: "Pairs with it: a CheckboxGroup covers the case where more than one option can be on."
    }
  ],
  notes: [],
  whenToUse: [
    "Exactly one choice from a few visible options; the card variant suits plans or modes."
  ],
  whenNotToUse: [
    "Many options: use [Select](/docs/select).",
    "Switching views: use [Segmented Control](/docs/segmented-control)."
  ]
};

export default meta;
